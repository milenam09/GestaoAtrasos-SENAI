using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using AtlasTech_api.Domain;
using AtlasTech_api.Models;
using Microsoft.EntityFrameworkCore;

namespace AtlasTech_api.Services;
public class ChegadaService(GestaoAtrasoContext db, AcessoService acesso, RecorrenciaService recorrencia, TimeProvider tempo, IConfiguration config)
{
    private static readonly TimeZoneInfo Zona = TimeZoneInfo.FindSystemTimeZoneById("America/Sao_Paulo");
    private DateTime AgoraLocal => TimeZoneInfo.ConvertTime(tempo.GetUtcNow(), Zona).DateTime;

    private static string Hash(string token) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
    public async Task<object> Emitir(ClaimsPrincipal u, int aulaId, string totem)
    {
        var aula = await db.Aulas.FindAsync(aulaId) ?? throw new RegraException(404, "Aula não encontrada.");
        await acesso.ExigirTurma(u, aula.TurmaId);
        var agora = AgoraLocal;
        if (aula.Cancelada || aula.FrequenciaFechada || aula.Data != DateOnly.FromDateTime(agora) || TimeOnly.FromDateTime(agora) > aula.Fim || agora < aula.Data.ToDateTime(aula.Inicio).AddHours(-1))
            throw new RegraException(409, "Fora da janela de entrada da aula.");
        await using var tx = await db.Database.BeginTransactionAsync();
        await TravaBanco.Recurso(db, $"qr:{aulaId}:{totem}");
        await db.SessoesQrCode.Where(x => x.AulaId == aulaId && x.Totem == totem && !x.Revogado).ExecuteUpdateAsync(s => s.SetProperty(x => x.Revogado, true));
        var id = Guid.NewGuid();
        var nonce = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        var payload = $"qr:{id:N}:{nonce}";
        var assinatura = Convert.ToHexString(HMACSHA256.HashData(Encoding.UTF8.GetBytes(config["Jwt:Key"]!), Encoding.UTF8.GetBytes(payload)));
        var token = $"{payload}:{assinatura}";
        var sessao = new SessaoQrCode
        {
            Id = id,
            AulaId = aulaId,
            Totem = totem,
            TokenHash = Hash(token),
            EmitidoEm = tempo.GetUtcNow(),
            ExpiraEm = tempo.GetUtcNow().AddSeconds(30)
        };
        db.SessoesQrCode.Add(sessao);
        await db.SaveChangesAsync();
        await tx.CommitAsync();
        return new
        {
            token,
            sessao.ExpiraEm,
            sessao.Unidade,
            sessao.AulaId
        };
    }

    public async Task<Presenca> Registrar(ClaimsPrincipal u, string token, string motivo)
    {
        var alunoId = AcessoService.Id(u);
        var agora = tempo.GetUtcNow();
        var local = AgoraLocal;
        if (string.IsNullOrWhiteSpace(token) || token.Length > 400)
            throw new RegraException(400, "QR Code inválido.");
        await using var tx = await db.Database.BeginTransactionAsync();
        var hash = Hash(token);
        var sessao = await db.SessoesQrCode.AsNoTracking().SingleOrDefaultAsync(s => s.TokenHash == hash) ?? throw new RegraException(400, "QR Code adulterado ou desconhecido.");
        await TravaBanco.Recurso(db, $"qr:{sessao.AulaId}:{sessao.Totem}");
        sessao = await db.SessoesQrCode.AsNoTracking().SingleAsync(s => s.Id == sessao.Id);
        if (sessao.Revogado || sessao.ExpiraEm <= tempo.GetUtcNow())
            throw new RegraException(410, "QR Code expirado. Leia o código atualizado.");
        await TravaBanco.Recurso(db, $"aula:{sessao.AulaId}");
        var aula = await db.Aulas.SingleAsync(a => a.Id == sessao.AulaId);
        if (aula.Cancelada || aula.FrequenciaFechada || aula.Data != DateOnly.FromDateTime(local) || TimeOnly.FromDateTime(local) > aula.Fim || local < aula.Data.ToDateTime(aula.Inicio).AddHours(-1))
            throw new RegraException(409, "A entrada desta aula não está disponível.");
        await TravaBanco.Aluno(db, alunoId);
        var matricula = await db.Matriculas.SingleOrDefaultAsync(m => m.AlunoId == alunoId && m.TurmaId == aula.TurmaId && m.Inicio <= aula.Data && (m.Fim == null || m.Fim >= aula.Data)) ?? throw new RegraException(403, "Você não possui matrícula vigente nesta turma.");
        var existente = await db.Presencas.SingleOrDefaultAsync(p => p.MatriculaId == matricula.Id && p.AulaId == aula.Id);
        if (existente != null)
            return existente;
        var diferenca = (local - aula.Data.ToDateTime(aula.Inicio)).TotalMinutes;
        var registro = new Presenca
        {
            MatriculaId = matricula.Id,
            AulaId = aula.Id,
            SessaoQrCodeId = sessao.Id,
            ChegadaEm = agora,
            HorarioPrevisto = aula.Inicio,
            MinutosAtraso = Math.Max(0, (int)Math.Ceiling(diferenca)),
            Tipo = diferenca > 0 ? "Atraso" : "Pontual",
            Motivo = motivo,
            Liberacao = diferenca > 0 ? "Pendente" : "Liberado"
        };
        db.Presencas.Add(registro);
        await db.SaveChangesAsync();
        await recorrencia.Avaliar(alunoId, matricula.Id, alunoId);
        await tx.CommitAsync();
        return registro;
    }

    public async Task FecharFrequencia(ClaimsPrincipal u, int aulaId)
    {
        var aula = await db.Aulas.FindAsync(aulaId) ?? throw new RegraException(404, "Aula não encontrada.");
        await acesso.ExigirTurma(u, aula.TurmaId);
        await using var tx = await db.Database.BeginTransactionAsync();
        await TravaBanco.Recurso(db, $"aula:{aulaId}");
        await db.Entry(aula).ReloadAsync();
        if (aula.FrequenciaFechada)
            return;
        if (AgoraLocal < aula.Data.ToDateTime(aula.Fim))
            throw new RegraException(409, "Feche a frequência somente após o término da aula.");
        if (aula.Cancelada)
            throw new RegraException(409, "Aula cancelada.");
        var matriculas = await db.Matriculas.Where(m => m.TurmaId == aula.TurmaId && m.Inicio <= aula.Data && (m.Fim == null || m.Fim >= aula.Data)).OrderBy(m => m.AlunoId).ToListAsync();
        foreach (var m in matriculas)
        {
            await TravaBanco.Aluno(db, m.AlunoId);
            if (await db.Presencas.AnyAsync(p => p.AulaId == aulaId && p.MatriculaId == m.Id))
                continue;
            db.Presencas.Add(new Presenca { MatriculaId = m.Id, AulaId = aulaId, HorarioPrevisto = aula.Inicio, Tipo = "Falta", Liberacao = "Retido", Motivo = "Sem registro de presença até o fechamento da aula." });
            await db.SaveChangesAsync();
            await recorrencia.Avaliar(m.AlunoId, m.Id, AcessoService.Id(u));
        }

        aula.FrequenciaFechada = true;
        await db.SaveChangesAsync();
        await tx.CommitAsync();
    }
}
