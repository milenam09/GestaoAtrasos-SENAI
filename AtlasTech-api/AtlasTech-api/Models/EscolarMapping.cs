using AtlasTech_api.Domain;
using Microsoft.EntityFrameworkCore;

namespace AtlasTech_api.Models;
public partial class Turma
{
    public int ModeloEnsinoId { get; set; }
    [System.ComponentModel.DataAnnotations.MaxLength(80)] public string? Sala { get; set; }
    public int? Capacidade { get; set; }
}

public partial class GestaoAtrasoContext
{
    public DbSet<ModeloEnsino> ModelosEnsino => Set<ModeloEnsino>();
    public DbSet<Matricula> Matriculas => Set<Matricula>();
    public DbSet<ProfessorTurma> ProfessoresTurmas => Set<ProfessorTurma>();
    public DbSet<Aula> Aulas => Set<Aula>();
    public DbSet<SessaoQrCode> SessoesQrCode => Set<SessaoQrCode>();
    public DbSet<Presenca> Presencas => Set<Presenca>();
    public DbSet<OrdemServico> OrdensServico => Set<OrdemServico>();
    public DbSet<HistoricoTratativa> HistoricoTratativas => Set<HistoricoTratativa>();
    public DbSet<NotaSigilosa> NotasSigilosas => Set<NotaSigilosa>();
    public DbSet<Documento> Documentos => Set<Documento>();

    partial void OnModelCreatingPartial(ModelBuilder b)
    {
        b.Entity<Usuario>().HasIndex(x => x.Email).IsUnique().HasFilter("[email] IS NOT NULL");
        b.Entity<Usuario>().HasOne<Turma>().WithMany().HasForeignKey(x => x.TurmaId).OnDelete(DeleteBehavior.NoAction);
        b.Entity<TipoUsuario>().HasIndex(x => x.NomeTipo).IsUnique();
        b.Entity<Turma>().HasOne<ModeloEnsino>().WithMany().HasForeignKey(x => x.ModeloEnsinoId).OnDelete(DeleteBehavior.NoAction);
        b.Entity<ModeloEnsino>().HasIndex(x => x.Nome).IsUnique();
        b.Entity<ModeloEnsino>().Property(x => x.Versao).IsRowVersion();
        b.Entity<ModeloEnsino>().ToTable("ModelosEnsino", t => t.HasCheckConstraint("CK_Modelo_Regra", "[LimiteOcorrencias] = 3 AND [ToleranciaMinutos] = 0"));
        b.Entity<Matricula>().ToTable("Matricula", t => t.HasCheckConstraint("CK_Matricula_Datas", "[Fim] IS NULL OR [Fim] >= [Inicio]"));
        b.Entity<Matricula>().HasIndex(x => new { x.AlunoId, x.TurmaId }).IsUnique().HasFilter("[Fim] IS NULL");
        b.Entity<Matricula>().Property(x => x.Versao).IsRowVersion();
        b.Entity<Matricula>().HasOne<Usuario>().WithMany().HasForeignKey(x => x.AlunoId).OnDelete(DeleteBehavior.NoAction);
        b.Entity<Matricula>().HasOne<Turma>().WithMany().HasForeignKey(x => x.TurmaId).OnDelete(DeleteBehavior.NoAction);
        b.Entity<ProfessorTurma>().HasIndex(x => new { x.ProfessorId, x.TurmaId }).IsUnique();
        b.Entity<ProfessorTurma>().HasOne<Usuario>().WithMany().HasForeignKey(x => x.ProfessorId).OnDelete(DeleteBehavior.NoAction);
        b.Entity<ProfessorTurma>().HasOne<Turma>().WithMany().HasForeignKey(x => x.TurmaId).OnDelete(DeleteBehavior.NoAction);
        b.Entity<Aula>().HasIndex(x => new { x.TurmaId, x.Data, x.Inicio }).IsUnique();
        b.Entity<Aula>().ToTable("Aulas", t => t.HasCheckConstraint("CK_Aula_Horario", "[Fim] > [Inicio]"));
        b.Entity<Aula>().Property(x => x.Versao).IsRowVersion();
        b.Entity<Aula>().HasOne<Turma>().WithMany().HasForeignKey(x => x.TurmaId).OnDelete(DeleteBehavior.NoAction);
        b.Entity<SessaoQrCode>().ToTable("SessoesQrCode");
        b.Entity<SessaoQrCode>().HasIndex(x => x.TokenHash).IsUnique();
        b.Entity<SessaoQrCode>().HasOne<Aula>().WithMany().HasForeignKey(x => x.AulaId).OnDelete(DeleteBehavior.NoAction);
        b.Entity<Presenca>().HasIndex(x => new { x.MatriculaId, x.AulaId }).IsUnique();
        b.Entity<Presenca>().Property(x => x.Versao).IsRowVersion();
        b.Entity<Presenca>().ToTable("Presencas", t =>
        {
            t.HasCheckConstraint("CK_Presenca_Tipo", "[Tipo] IN ('Pontual','Atraso','Falta')");
            t.HasCheckConstraint("CK_Presenca_Liberacao", "[Liberacao] IN ('Pendente','Liberado','Retido')");
        });
        b.Entity<Presenca>().HasOne<Matricula>().WithMany().HasForeignKey(x => x.MatriculaId).OnDelete(DeleteBehavior.NoAction);
        b.Entity<Presenca>().HasOne<Aula>().WithMany().HasForeignKey(x => x.AulaId).OnDelete(DeleteBehavior.NoAction);
        b.Entity<Presenca>().HasOne<SessaoQrCode>().WithMany().HasForeignKey(x => x.SessaoQrCodeId).OnDelete(DeleteBehavior.NoAction);
        b.Entity<Presenca>().HasOne<Usuario>().WithMany().HasForeignKey(x => x.LiberadoPorId).OnDelete(DeleteBehavior.NoAction);
        b.Entity<Presenca>().HasOne<OrdemServico>().WithMany().HasForeignKey(x => x.OrdemServicoId).OnDelete(DeleteBehavior.NoAction);
        b.Entity<OrdemServico>().HasOne<Usuario>().WithMany().HasForeignKey(x => x.AlunoId).OnDelete(DeleteBehavior.NoAction);
        b.Entity<OrdemServico>().HasIndex(x => x.AlunoId).IsUnique().HasFilter("[Status] <> N'Concluída'");
        b.Entity<OrdemServico>().Property(x => x.Versao).IsRowVersion();
        b.Entity<OrdemServico>().HasOne<Usuario>().WithMany().HasForeignKey(x=>x.ProfessorResponsavelId).OnDelete(DeleteBehavior.NoAction);
        b.Entity<OrdemServico>().ToTable("OrdensServico", t => t.HasCheckConstraint("CK_OS_Status", "[Status] IN (N'Aberta',N'Em atendimento',N'Aguardando família',N'Concluída')"));
        b.Entity<OrdemServico>().HasOne<Matricula>().WithMany().HasForeignKey(x => x.MatriculaId).OnDelete(DeleteBehavior.NoAction);
        b.Entity<OrdemServico>().HasOne<Usuario>().WithMany().HasForeignKey(x => x.AbertaPorId).OnDelete(DeleteBehavior.NoAction);
        b.Entity<OrdemServico>().HasOne<Usuario>().WithMany().HasForeignKey(x => x.CienciaProfessorId).OnDelete(DeleteBehavior.NoAction);
        b.Entity<HistoricoTratativa>().ToTable("HistoricoTratativas");
        b.Entity<HistoricoTratativa>().HasOne<OrdemServico>().WithMany().HasForeignKey(x => x.OrdemServicoId).OnDelete(DeleteBehavior.NoAction);
        b.Entity<HistoricoTratativa>().HasOne<Usuario>().WithMany().HasForeignKey(x => x.AutorId).OnDelete(DeleteBehavior.NoAction);
        b.Entity<NotaSigilosa>().HasOne<HistoricoTratativa>().WithMany().HasForeignKey(x => x.HistoricoTratativaId).OnDelete(DeleteBehavior.NoAction);
        b.Entity<Documento>().HasOne<Presenca>().WithMany().HasForeignKey(x => x.PresencaId).OnDelete(DeleteBehavior.NoAction);
        b.Entity<Documento>().HasOne<Usuario>().WithMany().HasForeignKey(x => x.EnviadoPorId).OnDelete(DeleteBehavior.NoAction);
        b.Entity<Documento>().HasOne<Usuario>().WithMany().HasForeignKey(x => x.AnalisadoPorId).OnDelete(DeleteBehavior.NoAction);
        b.Entity<Documento>().HasOne<HistoricoTratativa>().WithMany().HasForeignKey(x => x.HistoricoTratativaId).OnDelete(DeleteBehavior.NoAction);
        b.Entity<Documento>().Property(x => x.Versao).IsRowVersion();
    }
}
