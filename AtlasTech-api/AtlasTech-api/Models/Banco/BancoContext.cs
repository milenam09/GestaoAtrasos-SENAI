using System;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore;

namespace AtlasTech_api.Models.Banco;

public partial class BancoContext : DbContext
{
    public BancoContext(DbContextOptions<BancoContext> options)
        : base(options)
    {
    }

    public virtual DbSet<AqvTratativa> AqvTratativas { get; set; }

    public virtual DbSet<Atestado> Atestados { get; set; }

    public virtual DbSet<Atraso> Atrasos { get; set; }

    public virtual DbSet<Aula> Aulas { get; set; }

    public virtual DbSet<Documento> Documentos { get; set; }

    public virtual DbSet<HistoricoTratativa> HistoricoTratativas { get; set; }

    public virtual DbSet<Justificativa> Justificativas { get; set; }

    public virtual DbSet<Matricula> Matriculas { get; set; }

    public virtual DbSet<ModelosEnsino> ModelosEnsinos { get; set; }

    public virtual DbSet<NotasSigilosa> NotasSigilosas { get; set; }

    public virtual DbSet<OrdensServico> OrdensServicos { get; set; }

    public virtual DbSet<Presenca> Presencas { get; set; }

    public virtual DbSet<ProfessoresTurma> ProfessoresTurmas { get; set; }

    public virtual DbSet<SessoesQrCode> SessoesQrCodes { get; set; }

    public virtual DbSet<TipoUsuario> TipoUsuarios { get; set; }

    public virtual DbSet<Turma> Turmas { get; set; }

    public virtual DbSet<Usuario> Usuarios { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<AqvTratativa>(entity =>
        {
            entity.HasKey(e => e.IdTratativa);

            entity.ToTable("AQV_TRATATIVAS");

            entity.HasIndex(e => e.AtrasoId, "IX_AQV_TRATATIVAS_Atraso");

            entity.HasIndex(e => e.UsuarioId, "IX_AQV_TRATATIVAS_usuario_id");

            entity.Property(e => e.IdTratativa).HasColumnName("id_tratativa");
            entity.Property(e => e.AtrasoId).HasColumnName("atraso_id");
            entity.Property(e => e.DataTratativa)
                .HasDefaultValueSql("(getdate())", "DF_AQV_TRATATIVAS_Data")
                .HasColumnType("datetime")
                .HasColumnName("data_tratativa");
            entity.Property(e => e.Descricao)
                .HasMaxLength(500)
                .HasColumnName("descricao");
            entity.Property(e => e.Observacao)
                .HasMaxLength(500)
                .HasColumnName("observacao");
            entity.Property(e => e.StatusTratativa)
                .HasMaxLength(30)
                .HasDefaultValue("Em andamento", "DF_AQV_TRATATIVAS_Status")
                .HasColumnName("status_tratativa");
            entity.Property(e => e.UsuarioId).HasColumnName("usuario_id");

            entity.HasOne(d => d.Atraso).WithMany(p => p.AqvTratativas)
                .HasForeignKey(d => d.AtrasoId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_AQV_TRATATIVAS_Atrasos");

            entity.HasOne(d => d.Usuario).WithMany(p => p.AqvTratativas)
                .HasForeignKey(d => d.UsuarioId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_AQV_TRATATIVAS_Usuario");
        });

        modelBuilder.Entity<Atestado>(entity =>
        {
            entity.HasKey(e => e.IdAtestados);

            entity.HasIndex(e => e.JustificativasId, "IX_Atestados_justificativas_id");

            entity.Property(e => e.IdAtestados).HasColumnName("id_atestados");
            entity.Property(e => e.ArquivoUrl)
                .HasMaxLength(255)
                .HasColumnName("arquivo_url");
            entity.Property(e => e.DataEmissao).HasColumnName("data_emissao");
            entity.Property(e => e.JustificativasId).HasColumnName("justificativas_id");
            entity.Property(e => e.TipoAtestado)
                .HasMaxLength(100)
                .HasColumnName("tipo_atestado");

            entity.HasOne(d => d.Justificativas).WithMany(p => p.Atestados)
                .HasForeignKey(d => d.JustificativasId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_Atestados_Justificativas");
        });

        modelBuilder.Entity<Atraso>(entity =>
        {
            entity.HasKey(e => e.IdAtraso);

            entity.HasIndex(e => new { e.AlunoId, e.DataAtraso }, "IX_Atrasos_Aluno_Data");

            entity.HasIndex(e => e.Atestado, "IX_Atrasos_atestado");

            entity.HasIndex(e => e.JustificativaId, "IX_Atrasos_justificativa_id");

            entity.HasIndex(e => e.ProfessorId, "IX_Atrasos_professor_id");

            entity.Property(e => e.IdAtraso).HasColumnName("id_atraso");
            entity.Property(e => e.AlunoId).HasColumnName("aluno_id");
            entity.Property(e => e.Atestado).HasColumnName("atestado");
            entity.Property(e => e.DataAtraso).HasColumnName("data_atraso");
            entity.Property(e => e.Hora).HasColumnName("hora");
            entity.Property(e => e.JustificativaId).HasColumnName("justificativa_id");
            entity.Property(e => e.Motivo)
                .HasMaxLength(500)
                .HasColumnName("motivo");
            entity.Property(e => e.ProfessorId).HasColumnName("professor_id");
            entity.Property(e => e.Status)
                .HasMaxLength(30)
                .HasDefaultValue("Pendente", "DF_Atrasos_Status")
                .HasColumnName("status");
            entity.Property(e => e.TipoAtraso)
                .HasMaxLength(50)
                .HasColumnName("tipo_atraso");

            entity.HasOne(d => d.Aluno).WithMany(p => p.AtrasoAlunos)
                .HasForeignKey(d => d.AlunoId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_Atrasos_Aluno");

            entity.HasOne(d => d.AtestadoNavigation).WithMany(p => p.Atrasos)
                .HasForeignKey(d => d.Atestado)
                .HasConstraintName("FK_Atrasos_Atestados");

            entity.HasOne(d => d.Justificativa).WithMany(p => p.Atrasos)
                .HasForeignKey(d => d.JustificativaId)
                .HasConstraintName("FK_Atrasos_Justificativas");

            entity.HasOne(d => d.Professor).WithMany(p => p.AtrasoProfessors)
                .HasForeignKey(d => d.ProfessorId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_Atrasos_Professor");
        });

        modelBuilder.Entity<Aula>(entity =>
        {
            entity.HasIndex(e => new { e.TurmaId, e.Data, e.Inicio }, "IX_Aulas_TurmaId_Data_Inicio").IsUnique();

            entity.Property(e => e.Versao)
                .IsRowVersion()
                .IsConcurrencyToken();

            entity.HasOne(d => d.Turma).WithMany(p => p.Aulas)
                .HasForeignKey(d => d.TurmaId)
                .OnDelete(DeleteBehavior.ClientSetNull);
        });

        modelBuilder.Entity<Documento>(entity =>
        {
            entity.HasIndex(e => e.AnalisadoPorId, "IX_Documentos_AnalisadoPorId");

            entity.HasIndex(e => e.EnviadoPorId, "IX_Documentos_EnviadoPorId");

            entity.HasIndex(e => e.HistoricoTratativaId, "IX_Documentos_HistoricoTratativaId");

            entity.HasIndex(e => e.PresencaId, "IX_Documentos_PresencaId");

            entity.Property(e => e.Id).ValueGeneratedNever();
            entity.Property(e => e.ContentType).HasMaxLength(80);
            entity.Property(e => e.NomeOriginal).HasMaxLength(255);
            entity.Property(e => e.Status).HasMaxLength(30);
            entity.Property(e => e.Versao)
                .IsRowVersion()
                .IsConcurrencyToken();

            entity.HasOne(d => d.AnalisadoPor).WithMany(p => p.DocumentoAnalisadoPors).HasForeignKey(d => d.AnalisadoPorId);

            entity.HasOne(d => d.EnviadoPor).WithMany(p => p.DocumentoEnviadoPors)
                .HasForeignKey(d => d.EnviadoPorId)
                .OnDelete(DeleteBehavior.ClientSetNull);

            entity.HasOne(d => d.HistoricoTratativa).WithMany(p => p.Documentos).HasForeignKey(d => d.HistoricoTratativaId);

            entity.HasOne(d => d.Presenca).WithMany(p => p.Documentos)
                .HasForeignKey(d => d.PresencaId)
                .OnDelete(DeleteBehavior.ClientSetNull);
        });

        modelBuilder.Entity<HistoricoTratativa>(entity =>
        {
            entity.HasIndex(e => e.AutorId, "IX_HistoricoTratativas_AutorId");

            entity.HasIndex(e => e.OrdemServicoId, "IX_HistoricoTratativas_OrdemServicoId");

            entity.Property(e => e.RetornoCompartilhado).HasMaxLength(2000);
            entity.Property(e => e.StatusAnterior).HasMaxLength(30);
            entity.Property(e => e.StatusNovo).HasMaxLength(30);

            entity.HasOne(d => d.Autor).WithMany(p => p.HistoricoTratativas)
                .HasForeignKey(d => d.AutorId)
                .OnDelete(DeleteBehavior.ClientSetNull);

            entity.HasOne(d => d.OrdemServico).WithMany(p => p.HistoricoTratativas)
                .HasForeignKey(d => d.OrdemServicoId)
                .OnDelete(DeleteBehavior.ClientSetNull);
        });

        modelBuilder.Entity<Justificativa>(entity =>
        {
            entity.HasKey(e => e.IdJustificativas);

            entity.Property(e => e.IdJustificativas).HasColumnName("id_justificativas");
            entity.Property(e => e.ArquivoUrl)
                .HasMaxLength(255)
                .HasColumnName("arquivo_url");
            entity.Property(e => e.DataEnvio)
                .HasDefaultValueSql("(getdate())", "DF_Justificativas_DataEnvio")
                .HasColumnType("datetime")
                .HasColumnName("data_envio");
            entity.Property(e => e.Descricao)
                .HasMaxLength(500)
                .HasColumnName("descricao");
            entity.Property(e => e.Tipo)
                .HasMaxLength(50)
                .HasColumnName("tipo");
        });

        modelBuilder.Entity<Matricula>(entity =>
        {
            entity.ToTable("Matricula");

            entity.HasIndex(e => new { e.AlunoId, e.TurmaId }, "IX_Matricula_AlunoId_TurmaId")
                .IsUnique()
                .HasFilter("([Fim] IS NULL)");

            entity.HasIndex(e => e.TurmaId, "IX_Matricula_TurmaId");

            entity.Property(e => e.Versao)
                .IsRowVersion()
                .IsConcurrencyToken();

            entity.HasOne(d => d.Aluno).WithMany(p => p.Matriculas)
                .HasForeignKey(d => d.AlunoId)
                .OnDelete(DeleteBehavior.ClientSetNull);

            entity.HasOne(d => d.Turma).WithMany(p => p.Matriculas)
                .HasForeignKey(d => d.TurmaId)
                .OnDelete(DeleteBehavior.ClientSetNull);
        });

        modelBuilder.Entity<ModelosEnsino>(entity =>
        {
            entity.ToTable("ModelosEnsino");

            entity.HasIndex(e => e.Nome, "IX_ModelosEnsino_Nome").IsUnique();

            entity.Property(e => e.Nome).HasMaxLength(40);
            entity.Property(e => e.Versao)
                .IsRowVersion()
                .IsConcurrencyToken();
        });

        modelBuilder.Entity<NotasSigilosa>(entity =>
        {
            entity.HasIndex(e => e.HistoricoTratativaId, "IX_NotasSigilosas_HistoricoTratativaId");

            entity.Property(e => e.Conteudo).HasMaxLength(4000);

            entity.HasOne(d => d.HistoricoTratativa).WithMany(p => p.NotasSigilosas)
                .HasForeignKey(d => d.HistoricoTratativaId)
                .OnDelete(DeleteBehavior.ClientSetNull);
        });

        modelBuilder.Entity<OrdensServico>(entity =>
        {
            entity.ToTable("OrdensServico");

            entity.HasIndex(e => e.AbertaPorId, "IX_OrdensServico_AbertaPorId");

            entity.HasIndex(e => e.AlunoId, "IX_OrdensServico_AlunoId")
                .IsUnique()
                .HasFilter("([Status]<>N'Concluída')");

            entity.HasIndex(e => e.CienciaProfessorId, "IX_OrdensServico_CienciaProfessorId");

            entity.HasIndex(e => e.MatriculaId, "IX_OrdensServico_MatriculaId");

            entity.HasIndex(e => e.ProfessorResponsavelId, "IX_OrdensServico_ProfessorResponsavelId");

            entity.Property(e => e.Motivo).HasMaxLength(500);
            entity.Property(e => e.Observacoes).HasMaxLength(500);
            entity.Property(e => e.Prioridade).HasMaxLength(10);
            entity.Property(e => e.RetornoProfessor).HasMaxLength(2000);
            entity.Property(e => e.Status).HasMaxLength(30);
            entity.Property(e => e.TipoOcorrencia).HasMaxLength(80);
            entity.Property(e => e.Versao)
                .IsRowVersion()
                .IsConcurrencyToken();

            entity.HasOne(d => d.AbertaPor).WithMany(p => p.OrdensServicoAbertaPors)
                .HasForeignKey(d => d.AbertaPorId)
                .OnDelete(DeleteBehavior.ClientSetNull);

            entity.HasOne(d => d.Aluno).WithOne(p => p.OrdensServicoAluno)
                .HasForeignKey<OrdensServico>(d => d.AlunoId)
                .OnDelete(DeleteBehavior.ClientSetNull);

            entity.HasOne(d => d.CienciaProfessor).WithMany(p => p.OrdensServicoCienciaProfessors).HasForeignKey(d => d.CienciaProfessorId);

            entity.HasOne(d => d.Matricula).WithMany(p => p.OrdensServicos)
                .HasForeignKey(d => d.MatriculaId)
                .OnDelete(DeleteBehavior.ClientSetNull);

            entity.HasOne(d => d.ProfessorResponsavel).WithMany(p => p.OrdensServicoProfessorResponsavels).HasForeignKey(d => d.ProfessorResponsavelId);
        });

        modelBuilder.Entity<Presenca>(entity =>
        {
            entity.HasIndex(e => e.AulaId, "IX_Presencas_AulaId");

            entity.HasIndex(e => e.LiberadoPorId, "IX_Presencas_LiberadoPorId");

            entity.HasIndex(e => new { e.MatriculaId, e.AulaId }, "IX_Presencas_MatriculaId_AulaId").IsUnique();

            entity.HasIndex(e => e.OrdemServicoId, "IX_Presencas_OrdemServicoId");

            entity.HasIndex(e => e.SessaoQrCodeId, "IX_Presencas_SessaoQrCodeId");

            entity.Property(e => e.Liberacao).HasMaxLength(30);
            entity.Property(e => e.Motivo).HasMaxLength(500);
            entity.Property(e => e.Tipo).HasMaxLength(20);
            entity.Property(e => e.Versao)
                .IsRowVersion()
                .IsConcurrencyToken();

            entity.HasOne(d => d.Aula).WithMany(p => p.Presencas)
                .HasForeignKey(d => d.AulaId)
                .OnDelete(DeleteBehavior.ClientSetNull);

            entity.HasOne(d => d.LiberadoPor).WithMany(p => p.Presencas).HasForeignKey(d => d.LiberadoPorId);

            entity.HasOne(d => d.Matricula).WithMany(p => p.Presencas)
                .HasForeignKey(d => d.MatriculaId)
                .OnDelete(DeleteBehavior.ClientSetNull);

            entity.HasOne(d => d.OrdemServico).WithMany(p => p.Presencas).HasForeignKey(d => d.OrdemServicoId);

            entity.HasOne(d => d.SessaoQrCode).WithMany(p => p.Presencas).HasForeignKey(d => d.SessaoQrCodeId);
        });

        modelBuilder.Entity<ProfessoresTurma>(entity =>
        {
            entity.HasIndex(e => new { e.ProfessorId, e.TurmaId }, "IX_ProfessoresTurmas_ProfessorId_TurmaId").IsUnique();

            entity.HasIndex(e => e.TurmaId, "IX_ProfessoresTurmas_TurmaId");

            entity.HasOne(d => d.Professor).WithMany(p => p.ProfessoresTurmas)
                .HasForeignKey(d => d.ProfessorId)
                .OnDelete(DeleteBehavior.ClientSetNull);

            entity.HasOne(d => d.Turma).WithMany(p => p.ProfessoresTurmas)
                .HasForeignKey(d => d.TurmaId)
                .OnDelete(DeleteBehavior.ClientSetNull);
        });

        modelBuilder.Entity<SessoesQrCode>(entity =>
        {
            entity.ToTable("SessoesQrCode");

            entity.HasIndex(e => e.AulaId, "IX_SessoesQrCode_AulaId");

            entity.HasIndex(e => e.TokenHash, "IX_SessoesQrCode_TokenHash").IsUnique();

            entity.Property(e => e.Id).ValueGeneratedNever();
            entity.Property(e => e.TokenHash).HasMaxLength(64);
            entity.Property(e => e.Totem).HasMaxLength(80);
            entity.Property(e => e.Unidade).HasMaxLength(30);

            entity.HasOne(d => d.Aula).WithMany(p => p.SessoesQrCodes).HasForeignKey(d => d.AulaId);
        });

        modelBuilder.Entity<TipoUsuario>(entity =>
        {
            entity.HasKey(e => e.IdTipoUsuario);

            entity.ToTable("TipoUsuario");

            entity.HasIndex(e => e.NomeTipo, "IX_TipoUsuario_nomeTipo").IsUnique();

            entity.Property(e => e.IdTipoUsuario).HasColumnName("id_TipoUsuario");
            entity.Property(e => e.Descricao)
                .HasMaxLength(100)
                .HasColumnName("descricao");
            entity.Property(e => e.NomeTipo)
                .HasMaxLength(50)
                .HasColumnName("nomeTipo");
        });

        modelBuilder.Entity<Turma>(entity =>
        {
            entity.HasKey(e => e.IdTurma);

            entity.ToTable("Turma");

            entity.HasIndex(e => e.ModeloEnsinoId, "IX_Turma_ModeloEnsinoId");

            entity.Property(e => e.IdTurma).HasColumnName("id_turma");
            entity.Property(e => e.Curso)
                .HasMaxLength(100)
                .HasColumnName("curso");
            entity.Property(e => e.HorarioEntrada)
                .HasDefaultValue(new TimeOnly(7, 30, 0), "DF_Turma_HorarioEntrada")
                .HasColumnName("horario_entrada");
            entity.Property(e => e.LimiteAtrasosConsecutivos)
                .HasDefaultValue(2, "DF_Turma_LimiteAtrasos")
                .HasColumnName("limite_atrasos_consecutivos");
            entity.Property(e => e.Periodo)
                .HasMaxLength(30)
                .HasColumnName("periodo");
            entity.Property(e => e.Sala).HasMaxLength(80);
            entity.Property(e => e.Sigla)
                .HasMaxLength(20)
                .HasColumnName("sigla");
            entity.Property(e => e.Turno)
                .HasMaxLength(20)
                .HasColumnName("turno");

            entity.HasOne(d => d.ModeloEnsino).WithMany(p => p.Turmas)
                .HasForeignKey(d => d.ModeloEnsinoId)
                .OnDelete(DeleteBehavior.ClientSetNull);
        });

        modelBuilder.Entity<Usuario>(entity =>
        {
            entity.HasKey(e => e.IdUsuario);

            entity.ToTable("Usuario");

            entity.HasIndex(e => e.TurmaId, "IX_Usuario_Turma");

            entity.HasIndex(e => e.Email, "IX_Usuario_email")
                .IsUnique()
                .HasFilter("([email] IS NOT NULL)");

            entity.HasIndex(e => e.TipoUsuario, "IX_Usuario_tipoUsuario");

            entity.Property(e => e.IdUsuario).HasColumnName("id_usuario");
            entity.Property(e => e.Cpf)
                .HasMaxLength(11)
                .HasColumnName("cpf");
            entity.Property(e => e.DataNascimento).HasColumnName("data_nascimento");
            entity.Property(e => e.Email)
                .HasMaxLength(100)
                .HasColumnName("email");
            entity.Property(e => e.Nome)
                .HasMaxLength(100)
                .HasColumnName("nome");
            entity.Property(e => e.Senha)
                .HasMaxLength(255)
                .HasColumnName("senha");
            entity.Property(e => e.TipoUsuario).HasColumnName("tipoUsuario");
            entity.Property(e => e.TurmaId).HasColumnName("turma_id");

            entity.HasOne(d => d.TipoUsuarioNavigation).WithMany(p => p.Usuarios)
                .HasForeignKey(d => d.TipoUsuario)
                .HasConstraintName("FK_Usuario_TipoUsuario");

            entity.HasOne(d => d.Turma).WithMany(p => p.Usuarios).HasForeignKey(d => d.TurmaId);
        });

        OnModelCreatingPartial(modelBuilder);
    }

    partial void OnModelCreatingPartial(ModelBuilder modelBuilder);
}
