-- Atualização aditiva para o schema legado. Execute com sqlcmd -b em uma cópia primeiro.
-- Preserva tabelas e registros legados; não transforma histórico incompleto em presenças inventadas.
SET XACT_ABORT ON;
BEGIN TRANSACTION;
IF OBJECT_ID(N'dbo.Usuario') IS NULL THROW 50010, 'Use o schema completo para banco novo.', 1;
IF EXISTS (SELECT LOWER(LTRIM(RTRIM(email))) FROM Usuario WHERE email IS NOT NULL GROUP BY LOWER(LTRIM(RTRIM(email))) HAVING COUNT(*)>1)
 THROW 50011, 'Resolva emails duplicados antes da atualização.', 1;
IF EXISTS (SELECT 1 FROM Usuario u WHERE turma_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM Turma t WHERE t.id_turma=u.turma_id))
 THROW 50012, 'Resolva os vinculos de turma invalidos antes da atualização.', 1;
IF OBJECT_ID(N'dbo.ModelosEnsino') IS NULL BEGIN
CREATE TABLE [ModelosEnsino] (
    [Id] int NOT NULL IDENTITY,
    [Nome] nvarchar(40) NOT NULL,
    [LimiteOcorrencias] int NOT NULL,
    [ToleranciaMinutos] int NOT NULL,
    [Versao] rowversion NOT NULL,
    CONSTRAINT [PK_ModelosEnsino] PRIMARY KEY ([Id]),
    CONSTRAINT [CK_Modelo_Regra] CHECK ([LimiteOcorrencias] = 3 AND [ToleranciaMinutos] = 0)
);
END;
IF NOT EXISTS(SELECT 1 FROM ModelosEnsino WHERE Nome=N'Comunidade') INSERT ModelosEnsino(Nome,LimiteOcorrencias,ToleranciaMinutos) VALUES(N'Comunidade',3,0);
IF NOT EXISTS(SELECT 1 FROM ModelosEnsino WHERE Nome=N'SEDUC') INSERT ModelosEnsino(Nome,LimiteOcorrencias,ToleranciaMinutos) VALUES(N'SEDUC',3,0);
IF COL_LENGTH('dbo.Usuario','TokenVersion') IS NULL EXEC(N'ALTER TABLE dbo.Usuario ADD TokenVersion int NOT NULL CONSTRAINT DF_Usuario_TokenVersion DEFAULT 0;');
IF COL_LENGTH('dbo.Turma','ModeloEnsinoId') IS NULL
BEGIN
 EXEC(N'ALTER TABLE dbo.Turma ADD ModeloEnsinoId int NULL;');
 EXEC(N'UPDATE dbo.Turma SET ModeloEnsinoId=(SELECT Id FROM ModelosEnsino WHERE Nome=N''Comunidade'');');
 EXEC(N'ALTER TABLE dbo.Turma ALTER COLUMN ModeloEnsinoId int NOT NULL;');
END;
IF NOT EXISTS(SELECT 1 FROM sys.foreign_keys WHERE name='FK_Turma_ModelosEnsino_ModeloEnsinoId')
 EXEC(N'ALTER TABLE dbo.Turma ADD CONSTRAINT FK_Turma_ModelosEnsino_ModeloEnsinoId FOREIGN KEY(ModeloEnsinoId) REFERENCES dbo.ModelosEnsino(Id);');
IF NOT EXISTS(SELECT 1 FROM sys.foreign_keys WHERE name='FK_Usuario_Turma_turma_id')
 ALTER TABLE dbo.Usuario ADD CONSTRAINT FK_Usuario_Turma_turma_id FOREIGN KEY(turma_id) REFERENCES dbo.Turma(id_turma);
DROP TRIGGER IF EXISTS dbo.TR_Usuario_ValidarTurma;
DROP TRIGGER IF EXISTS dbo.TR_Turma_ImpedirExclusaoComUsuarios;
UPDATE Usuario SET email=LOWER(LTRIM(RTRIM(email))) WHERE email IS NOT NULL;
IF OBJECT_ID(N'dbo.Aulas') IS NULL BEGIN
CREATE TABLE [Aulas] (
    [Id] int NOT NULL IDENTITY,
    [TurmaId] int NOT NULL,
    [Data] date NOT NULL,
    [Inicio] time NOT NULL,
    [Fim] time NOT NULL,
    [Cancelada] bit NOT NULL,
    [FrequenciaFechada] bit NOT NULL,
    [Versao] rowversion NOT NULL,
    CONSTRAINT [PK_Aulas] PRIMARY KEY ([Id]),
    CONSTRAINT [CK_Aula_Horario] CHECK ([Fim] > [Inicio]),
    CONSTRAINT [FK_Aulas_Turma_TurmaId] FOREIGN KEY ([TurmaId]) REFERENCES [Turma] ([id_turma])
);
END;

IF OBJECT_ID(N'dbo.SessoesQrCode') IS NULL BEGIN
CREATE TABLE [SessoesQrCode] (
    [Id] uniqueidentifier NOT NULL,
    [AulaId] int NULL,
    [Unidade] nvarchar(30) NOT NULL,
    [Totem] nvarchar(80) NOT NULL,
    [TokenHash] nvarchar(64) NOT NULL,
    [EmitidoEm] datetimeoffset NOT NULL,
    [ExpiraEm] datetimeoffset NOT NULL,
    [Revogado] bit NOT NULL,
    CONSTRAINT [PK_SessoesQrCode] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_SessoesQrCode_Aulas_AulaId] FOREIGN KEY ([AulaId]) REFERENCES [Aulas] ([Id])
);
END;

IF OBJECT_ID(N'dbo.Matricula') IS NULL BEGIN
CREATE TABLE [Matricula] (
    [Id] int NOT NULL IDENTITY,
    [AlunoId] int NOT NULL,
    [TurmaId] int NOT NULL,
    [Inicio] date NOT NULL,
    [Fim] date NULL,
    [Versao] rowversion NOT NULL,
    CONSTRAINT [PK_Matricula] PRIMARY KEY ([Id]),
    CONSTRAINT [CK_Matricula_Datas] CHECK ([Fim] IS NULL OR [Fim] >= [Inicio]),
    CONSTRAINT [FK_Matricula_Turma_TurmaId] FOREIGN KEY ([TurmaId]) REFERENCES [Turma] ([id_turma]),
    CONSTRAINT [FK_Matricula_Usuario_AlunoId] FOREIGN KEY ([AlunoId]) REFERENCES [Usuario] ([id_usuario])
);
END;

IF OBJECT_ID(N'dbo.ProfessoresTurmas') IS NULL BEGIN
CREATE TABLE [ProfessoresTurmas] (
    [Id] int NOT NULL IDENTITY,
    [ProfessorId] int NOT NULL,
    [TurmaId] int NOT NULL,
    CONSTRAINT [PK_ProfessoresTurmas] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_ProfessoresTurmas_Turma_TurmaId] FOREIGN KEY ([TurmaId]) REFERENCES [Turma] ([id_turma]),
    CONSTRAINT [FK_ProfessoresTurmas_Usuario_ProfessorId] FOREIGN KEY ([ProfessorId]) REFERENCES [Usuario] ([id_usuario])
);
END;

IF OBJECT_ID(N'dbo.OrdensServico') IS NULL BEGIN
CREATE TABLE [OrdensServico] (
    [Id] int NOT NULL IDENTITY,
    [AlunoId] int NOT NULL,
    [MatriculaId] int NOT NULL,
    [AbertaPorId] int NOT NULL,
    [AbertaEm] datetimeoffset NOT NULL,
    [ConcluidaEm] datetimeoffset NULL,
    [Status] nvarchar(30) NOT NULL,
    [Motivo] nvarchar(500) NOT NULL,
    [RetornoProfessor] nvarchar(2000) NOT NULL,
    [CienciaProfessorEm] datetimeoffset NULL,
    [CienciaProfessorId] int NULL,
    [Automatica] bit NOT NULL,
    [Versao] rowversion NOT NULL,
    CONSTRAINT [PK_OrdensServico] PRIMARY KEY ([Id]),
    CONSTRAINT [CK_OS_Status] CHECK ([Status] IN (N'Aberta',N'Em atendimento',N'Aguardando família',N'Concluída')),
    CONSTRAINT [FK_OrdensServico_Matricula_MatriculaId] FOREIGN KEY ([MatriculaId]) REFERENCES [Matricula] ([Id]),
    CONSTRAINT [FK_OrdensServico_Usuario_AbertaPorId] FOREIGN KEY ([AbertaPorId]) REFERENCES [Usuario] ([id_usuario]),
    CONSTRAINT [FK_OrdensServico_Usuario_AlunoId] FOREIGN KEY ([AlunoId]) REFERENCES [Usuario] ([id_usuario]),
    CONSTRAINT [FK_OrdensServico_Usuario_CienciaProfessorId] FOREIGN KEY ([CienciaProfessorId]) REFERENCES [Usuario] ([id_usuario])
);
END;

IF OBJECT_ID(N'dbo.HistoricoTratativas') IS NULL BEGIN
CREATE TABLE [HistoricoTratativas] (
    [Id] int NOT NULL IDENTITY,
    [OrdemServicoId] int NOT NULL,
    [AutorId] int NOT NULL,
    [CriadoEm] datetimeoffset NOT NULL,
    [StatusAnterior] nvarchar(30) NOT NULL,
    [StatusNovo] nvarchar(30) NOT NULL,
    [RetornoCompartilhado] nvarchar(2000) NOT NULL,
    CONSTRAINT [PK_HistoricoTratativas] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_HistoricoTratativas_OrdensServico_OrdemServicoId] FOREIGN KEY ([OrdemServicoId]) REFERENCES [OrdensServico] ([Id]),
    CONSTRAINT [FK_HistoricoTratativas_Usuario_AutorId] FOREIGN KEY ([AutorId]) REFERENCES [Usuario] ([id_usuario])
);
END;

IF OBJECT_ID(N'dbo.Presencas') IS NULL BEGIN
CREATE TABLE [Presencas] (
    [Id] int NOT NULL IDENTITY,
    [MatriculaId] int NOT NULL,
    [AulaId] int NOT NULL,
    [SessaoQrCodeId] uniqueidentifier NULL,
    [ChegadaEm] datetimeoffset NULL,
    [HorarioPrevisto] time NOT NULL,
    [MinutosAtraso] int NOT NULL,
    [Tipo] nvarchar(20) NOT NULL,
    [Liberacao] nvarchar(30) NOT NULL,
    [LiberadoPorId] int NULL,
    [LiberadoEm] datetimeoffset NULL,
    [Motivo] nvarchar(500) NOT NULL,
    [Justificada] bit NOT NULL,
    [OrdemServicoId] int NULL,
    [Versao] rowversion NOT NULL,
    CONSTRAINT [PK_Presencas] PRIMARY KEY ([Id]),
    CONSTRAINT [CK_Presenca_Liberacao] CHECK ([Liberacao] IN ('Pendente','Liberado','Retido')),
    CONSTRAINT [CK_Presenca_Tipo] CHECK ([Tipo] IN ('Pontual','Atraso','Falta')),
    CONSTRAINT [FK_Presencas_Aulas_AulaId] FOREIGN KEY ([AulaId]) REFERENCES [Aulas] ([Id]),
    CONSTRAINT [FK_Presencas_Matricula_MatriculaId] FOREIGN KEY ([MatriculaId]) REFERENCES [Matricula] ([Id]),
    CONSTRAINT [FK_Presencas_OrdensServico_OrdemServicoId] FOREIGN KEY ([OrdemServicoId]) REFERENCES [OrdensServico] ([Id]),
    CONSTRAINT [FK_Presencas_SessoesQrCode_SessaoQrCodeId] FOREIGN KEY ([SessaoQrCodeId]) REFERENCES [SessoesQrCode] ([Id]),
    CONSTRAINT [FK_Presencas_Usuario_LiberadoPorId] FOREIGN KEY ([LiberadoPorId]) REFERENCES [Usuario] ([id_usuario])
);
END;

IF OBJECT_ID(N'dbo.NotasSigilosas') IS NULL BEGIN
CREATE TABLE [NotasSigilosas] (
    [Id] int NOT NULL IDENTITY,
    [HistoricoTratativaId] int NOT NULL,
    [Conteudo] nvarchar(4000) NOT NULL,
    CONSTRAINT [PK_NotasSigilosas] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_NotasSigilosas_HistoricoTratativas_HistoricoTratativaId] FOREIGN KEY ([HistoricoTratativaId]) REFERENCES [HistoricoTratativas] ([Id])
);
END;

IF OBJECT_ID(N'dbo.Documentos') IS NULL BEGIN
CREATE TABLE [Documentos] (
    [Id] uniqueidentifier NOT NULL,
    [PresencaId] int NOT NULL,
    [EnviadoPorId] int NOT NULL,
    [HistoricoTratativaId] int NULL,
    [Sigiloso] bit NOT NULL,
    [NomeOriginal] nvarchar(255) NOT NULL,
    [ContentType] nvarchar(80) NOT NULL,
    [Status] nvarchar(30) NOT NULL,
    [Tamanho] bigint NOT NULL,
    [EnviadoEm] datetimeoffset NOT NULL,
    [AnalisadoPorId] int NULL,
    [AnalisadoEm] datetimeoffset NULL,
    [Versao] rowversion NOT NULL,
    CONSTRAINT [PK_Documentos] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_Documentos_HistoricoTratativas_HistoricoTratativaId] FOREIGN KEY ([HistoricoTratativaId]) REFERENCES [HistoricoTratativas] ([Id]),
    CONSTRAINT [FK_Documentos_Presencas_PresencaId] FOREIGN KEY ([PresencaId]) REFERENCES [Presencas] ([Id]),
    CONSTRAINT [FK_Documentos_Usuario_AnalisadoPorId] FOREIGN KEY ([AnalisadoPorId]) REFERENCES [Usuario] ([id_usuario]),
    CONSTRAINT [FK_Documentos_Usuario_EnviadoPorId] FOREIGN KEY ([EnviadoPorId]) REFERENCES [Usuario] ([id_usuario])
);
END;

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_AQV_TRATATIVAS_Atraso' AND object_id=OBJECT_ID(N'dbo.AQV_TRATATIVAS'))
CREATE INDEX [IX_AQV_TRATATIVAS_Atraso] ON [AQV_TRATATIVAS] ([atraso_id]);

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_AQV_TRATATIVAS_usuario_id' AND object_id=OBJECT_ID(N'dbo.AQV_TRATATIVAS'))
CREATE INDEX [IX_AQV_TRATATIVAS_usuario_id] ON [AQV_TRATATIVAS] ([usuario_id]);

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_Atestados_justificativas_id' AND object_id=OBJECT_ID(N'dbo.Atestados'))
CREATE INDEX [IX_Atestados_justificativas_id] ON [Atestados] ([justificativas_id]);

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_Atrasos_Aluno_Data' AND object_id=OBJECT_ID(N'dbo.Atrasos'))
CREATE INDEX [IX_Atrasos_Aluno_Data] ON [Atrasos] ([aluno_id], [data_atraso]);

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_Atrasos_atestado' AND object_id=OBJECT_ID(N'dbo.Atrasos'))
CREATE INDEX [IX_Atrasos_atestado] ON [Atrasos] ([atestado]);

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_Atrasos_justificativa_id' AND object_id=OBJECT_ID(N'dbo.Atrasos'))
CREATE INDEX [IX_Atrasos_justificativa_id] ON [Atrasos] ([justificativa_id]);

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_Atrasos_professor_id' AND object_id=OBJECT_ID(N'dbo.Atrasos'))
CREATE INDEX [IX_Atrasos_professor_id] ON [Atrasos] ([professor_id]);

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_Aulas_TurmaId_Data_Inicio' AND object_id=OBJECT_ID(N'dbo.Aulas'))
CREATE UNIQUE INDEX [IX_Aulas_TurmaId_Data_Inicio] ON [Aulas] ([TurmaId], [Data], [Inicio]);

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_Documentos_AnalisadoPorId' AND object_id=OBJECT_ID(N'dbo.Documentos'))
CREATE INDEX [IX_Documentos_AnalisadoPorId] ON [Documentos] ([AnalisadoPorId]);

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_Documentos_EnviadoPorId' AND object_id=OBJECT_ID(N'dbo.Documentos'))
CREATE INDEX [IX_Documentos_EnviadoPorId] ON [Documentos] ([EnviadoPorId]);

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_Documentos_HistoricoTratativaId' AND object_id=OBJECT_ID(N'dbo.Documentos'))
CREATE INDEX [IX_Documentos_HistoricoTratativaId] ON [Documentos] ([HistoricoTratativaId]);

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_Documentos_PresencaId' AND object_id=OBJECT_ID(N'dbo.Documentos'))
CREATE INDEX [IX_Documentos_PresencaId] ON [Documentos] ([PresencaId]);

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_HistoricoTratativas_AutorId' AND object_id=OBJECT_ID(N'dbo.HistoricoTratativas'))
CREATE INDEX [IX_HistoricoTratativas_AutorId] ON [HistoricoTratativas] ([AutorId]);

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_HistoricoTratativas_OrdemServicoId' AND object_id=OBJECT_ID(N'dbo.HistoricoTratativas'))
CREATE INDEX [IX_HistoricoTratativas_OrdemServicoId] ON [HistoricoTratativas] ([OrdemServicoId]);

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_Matricula_AlunoId_TurmaId' AND object_id=OBJECT_ID(N'dbo.Matricula'))
CREATE UNIQUE INDEX [IX_Matricula_AlunoId_TurmaId] ON [Matricula] ([AlunoId], [TurmaId]) WHERE [Fim] IS NULL;

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_Matricula_TurmaId' AND object_id=OBJECT_ID(N'dbo.Matricula'))
CREATE INDEX [IX_Matricula_TurmaId] ON [Matricula] ([TurmaId]);

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_ModelosEnsino_Nome' AND object_id=OBJECT_ID(N'dbo.ModelosEnsino'))
CREATE UNIQUE INDEX [IX_ModelosEnsino_Nome] ON [ModelosEnsino] ([Nome]);

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_NotasSigilosas_HistoricoTratativaId' AND object_id=OBJECT_ID(N'dbo.NotasSigilosas'))
CREATE INDEX [IX_NotasSigilosas_HistoricoTratativaId] ON [NotasSigilosas] ([HistoricoTratativaId]);

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_OrdensServico_AbertaPorId' AND object_id=OBJECT_ID(N'dbo.OrdensServico'))
CREATE INDEX [IX_OrdensServico_AbertaPorId] ON [OrdensServico] ([AbertaPorId]);

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_OrdensServico_AlunoId' AND object_id=OBJECT_ID(N'dbo.OrdensServico'))
CREATE UNIQUE INDEX [IX_OrdensServico_AlunoId] ON [OrdensServico] ([AlunoId]) WHERE [Status] <> N'Concluída';

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_OrdensServico_CienciaProfessorId' AND object_id=OBJECT_ID(N'dbo.OrdensServico'))
CREATE INDEX [IX_OrdensServico_CienciaProfessorId] ON [OrdensServico] ([CienciaProfessorId]);

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_OrdensServico_MatriculaId' AND object_id=OBJECT_ID(N'dbo.OrdensServico'))
CREATE INDEX [IX_OrdensServico_MatriculaId] ON [OrdensServico] ([MatriculaId]);

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_Presencas_AulaId' AND object_id=OBJECT_ID(N'dbo.Presencas'))
CREATE INDEX [IX_Presencas_AulaId] ON [Presencas] ([AulaId]);

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_Presencas_LiberadoPorId' AND object_id=OBJECT_ID(N'dbo.Presencas'))
CREATE INDEX [IX_Presencas_LiberadoPorId] ON [Presencas] ([LiberadoPorId]);

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_Presencas_MatriculaId_AulaId' AND object_id=OBJECT_ID(N'dbo.Presencas'))
CREATE UNIQUE INDEX [IX_Presencas_MatriculaId_AulaId] ON [Presencas] ([MatriculaId], [AulaId]);

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_Presencas_OrdemServicoId' AND object_id=OBJECT_ID(N'dbo.Presencas'))
CREATE INDEX [IX_Presencas_OrdemServicoId] ON [Presencas] ([OrdemServicoId]);

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_Presencas_SessaoQrCodeId' AND object_id=OBJECT_ID(N'dbo.Presencas'))
CREATE INDEX [IX_Presencas_SessaoQrCodeId] ON [Presencas] ([SessaoQrCodeId]);

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_ProfessoresTurmas_ProfessorId_TurmaId' AND object_id=OBJECT_ID(N'dbo.ProfessoresTurmas'))
CREATE UNIQUE INDEX [IX_ProfessoresTurmas_ProfessorId_TurmaId] ON [ProfessoresTurmas] ([ProfessorId], [TurmaId]);

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_ProfessoresTurmas_TurmaId' AND object_id=OBJECT_ID(N'dbo.ProfessoresTurmas'))
CREATE INDEX [IX_ProfessoresTurmas_TurmaId] ON [ProfessoresTurmas] ([TurmaId]);

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_SessoesQrCode_AulaId' AND object_id=OBJECT_ID(N'dbo.SessoesQrCode'))
CREATE INDEX [IX_SessoesQrCode_AulaId] ON [SessoesQrCode] ([AulaId]);

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_SessoesQrCode_TokenHash' AND object_id=OBJECT_ID(N'dbo.SessoesQrCode'))
CREATE UNIQUE INDEX [IX_SessoesQrCode_TokenHash] ON [SessoesQrCode] ([TokenHash]);

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_TipoUsuario_nomeTipo' AND object_id=OBJECT_ID(N'dbo.TipoUsuario'))
CREATE UNIQUE INDEX [IX_TipoUsuario_nomeTipo] ON [TipoUsuario] ([nomeTipo]);

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_Turma_ModeloEnsinoId' AND object_id=OBJECT_ID(N'dbo.Turma'))
CREATE INDEX [IX_Turma_ModeloEnsinoId] ON [Turma] ([ModeloEnsinoId]);

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_Usuario_email' AND object_id=OBJECT_ID(N'dbo.Usuario'))
CREATE UNIQUE INDEX [IX_Usuario_email] ON [Usuario] ([email]) WHERE [email] IS NOT NULL;

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_Usuario_tipoUsuario' AND object_id=OBJECT_ID(N'dbo.Usuario'))
CREATE INDEX [IX_Usuario_tipoUsuario] ON [Usuario] ([tipoUsuario]);

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name=N'IX_Usuario_Turma' AND object_id=OBJECT_ID(N'dbo.Usuario'))
CREATE INDEX [IX_Usuario_Turma] ON [Usuario] ([turma_id]);

COMMIT;
GO

SET XACT_ABORT ON;
SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
SET ANSI_WARNINGS ON;
SET ANSI_PADDING ON;
SET CONCAT_NULL_YIELDS_NULL ON;
SET ARITHABORT ON;
SET NUMERIC_ROUNDABORT OFF;
BEGIN TRANSACTION;
IF COL_LENGTH(N'dbo.Turma',N'Sala') IS NULL ALTER TABLE dbo.Turma ADD Sala nvarchar(80) NULL;
IF COL_LENGTH(N'dbo.Turma',N'Capacidade') IS NULL ALTER TABLE dbo.Turma ADD Capacidade int NULL;
IF COL_LENGTH(N'dbo.OrdensServico',N'Prioridade') IS NULL ALTER TABLE dbo.OrdensServico ADD Prioridade nvarchar(10) NULL;
IF COL_LENGTH(N'dbo.OrdensServico',N'TipoOcorrencia') IS NULL ALTER TABLE dbo.OrdensServico ADD TipoOcorrencia nvarchar(80) NULL;
IF COL_LENGTH(N'dbo.OrdensServico',N'DataOcorrencia') IS NULL ALTER TABLE dbo.OrdensServico ADD DataOcorrencia date NULL;
IF COL_LENGTH(N'dbo.OrdensServico',N'Observacoes') IS NULL ALTER TABLE dbo.OrdensServico ADD Observacoes nvarchar(500) NULL;
IF COL_LENGTH(N'dbo.OrdensServico',N'ProfessorResponsavelId') IS NULL ALTER TABLE dbo.OrdensServico ADD ProfessorResponsavelId int NULL;
COMMIT;
GO
IF NOT EXISTS(SELECT 1 FROM sys.foreign_keys WHERE name=N'FK_OrdensServico_Usuario_ProfessorResponsavelId')
ALTER TABLE dbo.OrdensServico ADD CONSTRAINT FK_OrdensServico_Usuario_ProfessorResponsavelId FOREIGN KEY(ProfessorResponsavelId) REFERENCES dbo.Usuario(id_usuario);
IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'dbo.OrdensServico') AND name=N'IX_OrdensServico_ProfessorResponsavelId')
CREATE INDEX IX_OrdensServico_ProfessorResponsavelId ON dbo.OrdensServico(ProfessorResponsavelId);
GO

-- QR geral: a aula é resolvida pela matrícula autenticada no momento da leitura.
SET XACT_ABORT ON;
BEGIN TRANSACTION;
IF EXISTS(SELECT 1 FROM sys.columns WHERE object_id=OBJECT_ID(N'dbo.SessoesQrCode') AND name=N'AulaId' AND is_nullable=0)
BEGIN
    IF EXISTS(SELECT 1 FROM sys.foreign_keys WHERE name=N'FK_SessoesQrCode_Aulas_AulaId')
        ALTER TABLE dbo.SessoesQrCode DROP CONSTRAINT FK_SessoesQrCode_Aulas_AulaId;
    IF EXISTS(SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'dbo.SessoesQrCode') AND name=N'IX_SessoesQrCode_AulaId')
        DROP INDEX IX_SessoesQrCode_AulaId ON dbo.SessoesQrCode;
    ALTER TABLE dbo.SessoesQrCode ALTER COLUMN AulaId int NULL;
    ALTER TABLE dbo.SessoesQrCode WITH CHECK ADD CONSTRAINT FK_SessoesQrCode_Aulas_AulaId FOREIGN KEY(AulaId) REFERENCES dbo.Aulas(Id);
    CREATE INDEX IX_SessoesQrCode_AulaId ON dbo.SessoesQrCode(AulaId);
END;
COMMIT;
GO
