using System.Security.Claims;
using AtlasTech_api.Domain;
using AtlasTech_api.Models;
using Microsoft.EntityFrameworkCore;

namespace AtlasTech_api.Services;
public class OrdemServicoService(GestaoAtrasoContext db, AcessoService acesso, TimeProvider tempo)
{
    public async Task<OrdemServico> Abrir(ClaimsPrincipal u, int matriculaId, string motivo, DetalhesAberturaOS? detalhes = null)
    {
        var m = await acesso.ExigirMatricula(u, matriculaId);
        if(detalhes?.ProfessorResponsavelId is int professor && !await db.ProfessoresTurmas.AnyAsync(p=>p.TurmaId==m.TurmaId&&p.ProfessorId==professor)) throw new RegraException(400,"O professor deve estar vinculado à turma selecionada.");
        await using var tx = await db.Database.BeginTransactionAsync();
        await TravaBanco.Aluno(db, m.AlunoId);
        var aberta = await db.OrdensServico.SingleOrDefaultAsync(o => o.AlunoId == m.AlunoId && o.Status != "Concluída");
        if (aberta != null)
        {
            if (!await acesso.Ordens(u).AnyAsync(o => o.Id == aberta.Id))
                throw new RegraException(409, "O aluno já possui encaminhamento em atendimento pela equipe responsável.");
            if (detalhes != null) throw new RegraException(409, "O aluno já possui uma OS aberta. Consulte o acolhimento existente.");
            return aberta;
        }
        var os = new OrdemServico
        {
            AlunoId = m.AlunoId,
            MatriculaId = m.Id,
            AbertaPorId = AcessoService.Id(u),
            AbertaEm = tempo.GetUtcNow(),
            Prioridade=detalhes?.Prioridade, TipoOcorrencia=detalhes?.TipoOcorrencia, DataOcorrencia=detalhes?.DataOcorrencia, Observacoes=detalhes?.Observacoes, ProfessorResponsavelId=detalhes?.ProfessorResponsavelId,
            Motivo = motivo
        };
        db.OrdensServico.Add(os);
        await db.SaveChangesAsync();
        db.HistoricoTratativas.Add(new HistoricoTratativa { OrdemServicoId = os.Id, AutorId = AcessoService.Id(u), CriadoEm = tempo.GetUtcNow(), StatusNovo = os.Status, RetornoCompartilhado = "Encaminhamento manual à AQV." });
        await db.SaveChangesAsync();
        await tx.CommitAsync();
        return os;
    }
}

public class AtendimentoService(GestaoAtrasoContext db, AcessoService acesso, TimeProvider tempo)
{
    public async Task Atender(ClaimsPrincipal u, int id, string status, string retorno, string? nota, byte[] versao)
    {
        var os = await acesso.ExigirOrdem(u, id);
        await using var tx = await db.Database.BeginTransactionAsync();
        await TravaBanco.Aluno(db, os.AlunoId);
        await db.Entry(os).ReloadAsync();
        if (!os.Versao.SequenceEqual(versao))
            throw new RegraException(409, "A OS foi alterada. Atualize a tela.");
        var permitidos = os.Status switch
        {
            "Aberta" => new[]
            {
                "Em atendimento"
            },
            "Em atendimento" => new[]
            {
                "Em atendimento",
                "Aguardando família",
                "Concluída"
            },
            "Aguardando família" => new[]
            {
                "Aguardando família",
                "Em atendimento",
                "Concluída"
            },
            _ => Array.Empty<string>()};
        if (!permitidos.Contains(status))
            throw new RegraException(409, "Transição de status não permitida.");
        if (status == "Concluída" && string.IsNullOrWhiteSpace(retorno))
            throw new RegraException(400, "O parecer ao professor é obrigatório para concluir.");
        if (!string.IsNullOrWhiteSpace(nota) && !AcessoService.Sigilo(u))
            throw new RegraException(403, "Notas sigilosas são exclusivas de AQV e Coordenação.");
        var h = new HistoricoTratativa
        {
            OrdemServicoId = id,
            AutorId = AcessoService.Id(u),
            CriadoEm = tempo.GetUtcNow(),
            StatusAnterior = os.Status,
            StatusNovo = status,
            RetornoCompartilhado = retorno
        };
        db.HistoricoTratativas.Add(h);
        os.Status = status;
        os.RetornoProfessor = retorno;
        if (status == "Concluída")
        {
            os.ConcluidaEm = tempo.GetUtcNow();
            os.CienciaProfessorEm = null;
            os.CienciaProfessorId = null;
        }

        await db.SaveChangesAsync();
        if (!string.IsNullOrWhiteSpace(nota))
        {
            db.NotasSigilosas.Add(new NotaSigilosa { HistoricoTratativaId = h.Id, Conteudo = nota });
            await db.SaveChangesAsync();
        }

        await tx.CommitAsync();
    }
}
