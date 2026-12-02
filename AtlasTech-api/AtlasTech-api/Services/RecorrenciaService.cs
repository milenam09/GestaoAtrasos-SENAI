using AtlasTech_api.Domain;
using AtlasTech_api.Models;
using Microsoft.EntityFrameworkCore;

namespace AtlasTech_api.Services;
public class RecorrenciaService(GestaoAtrasoContext db, TimeProvider tempo)
{
    public IQueryable<Presenca> Pontos(int alunoId) => db.Presencas.Where(p => !p.Justificada && (p.Tipo == "Atraso" || p.Tipo == "Falta") && db.Matriculas.Any(m => m.Id == p.MatriculaId && m.AlunoId == alunoId));
    // Chamado dentro da transação que mantém a trava por aluno. OS encerrada consome seu ciclo;
    // novos pontos alimentam a OS aberta ou iniciam outro ciclo quando atingirem o limite.
    public async Task Avaliar(int alunoId, int matriculaId, int autorId)
    {
        var pontos = await Pontos(alunoId).Where(p => p.OrdemServicoId == null).OrderBy(p => p.Id).ToListAsync();
        if (pontos.Count == 0)
            return;
        var aberta = await db.OrdensServico.SingleOrDefaultAsync(o => o.AlunoId == alunoId && o.Status != "Concluída");
        var limite = await (
            from m in db.Matriculas
            join t in db.Turmas on m.TurmaId equals t.IdTurma
            join modelo in db.ModelosEnsino on t.ModeloEnsinoId equals modelo.Id
            where m.Id == matriculaId
            select modelo.LimiteOcorrencias).SingleAsync();
        if (aberta == null && pontos.Count < limite)
            return;
        if (aberta == null)
        {
            aberta = new OrdemServico
            {
                AlunoId = alunoId,
                MatriculaId = matriculaId,
                AbertaPorId = autorId,
                AbertaEm = tempo.GetUtcNow(),
                Automatica = true,
                Motivo = $"Acúmulo de {pontos.Count} atrasos/faltas não justificados."};
            db.OrdensServico.Add(aberta);
            await db.SaveChangesAsync();
            db.HistoricoTratativas.Add(new HistoricoTratativa { OrdemServicoId = aberta.Id, AutorId = autorId, CriadoEm = tempo.GetUtcNow(), StatusNovo = "Aberta", RetornoCompartilhado = "Encaminhamento automático à AQV." });
        }

        foreach (var ponto in pontos)
            ponto.OrdemServicoId = aberta.Id;
        await db.SaveChangesAsync();
    }
}
