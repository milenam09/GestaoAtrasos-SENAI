using System.Security.Claims;
using AtlasTech_api.Domain;
using AtlasTech_api.Models;
using Microsoft.EntityFrameworkCore;

namespace AtlasTech_api.Services;
public class DocumentoService(GestaoAtrasoContext db, AcessoService acesso, TimeProvider tempo, IConfiguration config, IWebHostEnvironment env)
{
    private string Caminho(Guid id) => Path.Combine(config["Documentos:Diretorio"] ?? Path.Combine(env.ContentRootPath, "App_Data", "documentos"), id.ToString("N"));
    private static bool Assinatura(byte[] bytes, string ext) => ext switch
    {
        ".pdf" => bytes.AsSpan().StartsWith("%PDF-"u8),
        ".png" => bytes.AsSpan().StartsWith(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 }),
        ".jpg" or ".jpeg" => bytes.Length > 3 && bytes[0] == 255 && bytes[1] == 216 && bytes[2] == 255,
        _ => false
    };
    public async Task<Documento> Enviar(ClaimsPrincipal u, int presencaId, IFormFile arquivo, int? historicoId)
    {
        var p = await acesso.Presencas(u).SingleOrDefaultAsync(p => p.Id == presencaId) ?? throw new RegraException(404, "Presença não encontrada.");
        if (historicoId.HasValue)
        {
            if (!AcessoService.Sigilo(u))
                throw new RegraException(403, "Anexo de atendimento restrito à AQV/Coordenação.");
            var h = await db.HistoricoTratativas.FindAsync(historicoId.Value) ?? throw new RegraException(404, "Atendimento não encontrado.");
            if (p.OrdemServicoId != h.OrdemServicoId)
                throw new RegraException(400, "Anexo e atendimento devem pertencer à mesma OS.");
        }

        if (arquivo.Length <= 0 || arquivo.Length > 5 * 1024 * 1024)
            throw new RegraException(400, "Envie arquivo de até 5 MB.");
        var nome = Path.GetFileName(arquivo.FileName);
        var ext = Path.GetExtension(nome).ToLowerInvariant();
        using var memoria = new MemoryStream();
        await arquivo.CopyToAsync(memoria);
        var bytes = memoria.ToArray();
        if (nome.Length > 255 || !Assinatura(bytes, ext))
            throw new RegraException(400, "Arquivo inválido. Use PDF, PNG ou JPEG.");
        var doc = new Documento
        {
            Id = Guid.NewGuid(),
            PresencaId = p.Id,
            EnviadoPorId = AcessoService.Id(u),
            HistoricoTratativaId = historicoId,
            Sigiloso = historicoId.HasValue,
            NomeOriginal = nome,
            ContentType = ext == ".pdf" ? "application/pdf" : ext == ".png" ? "image/png" : "image/jpeg",
            Tamanho = bytes.Length,
            EnviadoEm = tempo.GetUtcNow()
        };
        Directory.CreateDirectory(Path.GetDirectoryName(Caminho(doc.Id))!);
        await File.WriteAllBytesAsync(Caminho(doc.Id), bytes);
        try
        {
            db.Documentos.Add(doc);
            await db.SaveChangesAsync();
        }
        catch
        {
            File.Delete(Caminho(doc.Id));
            throw;
        }

        return doc;
    }

    public async Task<(Documento documento, byte[] bytes)> Baixar(ClaimsPrincipal u, Guid id)
    {
        var permitidas = acesso.Presencas(u).Select(p => p.Id);
        var d = await db.Documentos.SingleOrDefaultAsync(d => d.Id == id && permitidas.Contains(d.PresencaId)) ?? throw new RegraException(404, "Documento não encontrado.");
        if (d.Sigiloso ? !AcessoService.Sigilo(u) : !(AcessoService.Sigilo(u) || d.EnviadoPorId == AcessoService.Id(u)))
            throw new RegraException(403, "Documento restrito.");
        if (!File.Exists(Caminho(id)))
            throw new RegraException(404, "Arquivo indisponível.");
        return (d, await File.ReadAllBytesAsync(Caminho(id)));
    }

    public async Task Analisar(ClaimsPrincipal u, Guid id, bool aprovar, byte[] versao)
    {
        var d = await db.Documentos.FindAsync(id) ?? throw new RegraException(404, "Documento não encontrado.");
        if (d.Sigiloso)
            throw new RegraException(409, "Anexo sigiloso não é justificativa de frequência.");
        var p = await db.Presencas.FindAsync(d.PresencaId) ?? throw new RegraException(404, "Presença não encontrada.");
        var m = await db.Matriculas.FindAsync(p.MatriculaId);
        await using var tx = await db.Database.BeginTransactionAsync();
        await TravaBanco.Aluno(db, m!.AlunoId);
        await db.Entry(d).ReloadAsync();
        await db.Entry(p).ReloadAsync();
        if (!d.Versao.SequenceEqual(versao))
            throw new RegraException(409, "Documento alterado. Atualize a tela.");
        if (d.Status != "Em análise")
            throw new RegraException(409, "Documento já analisado.");
        d.Status = aprovar ? "Aprovado" : "Recusado";
        d.AnalisadoPorId = AcessoService.Id(u);
        d.AnalisadoEm = tempo.GetUtcNow();
        if (aprovar)
            p.Justificada = true;
        if (p.OrdemServicoId.HasValue)
            db.HistoricoTratativas.Add(new HistoricoTratativa { OrdemServicoId = p.OrdemServicoId.Value, AutorId = AcessoService.Id(u), CriadoEm = tempo.GetUtcNow(), RetornoCompartilhado = aprovar ? "Justificativa aprovada; ocorrência descontada da contagem ativa." : "Justificativa recusada." });
        await db.SaveChangesAsync();
        await tx.CommitAsync();
    }
}
