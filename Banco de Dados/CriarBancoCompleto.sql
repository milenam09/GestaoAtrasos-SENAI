/*
  SENAI - Gestão de Atrasos e Acolhimentos
  Banco completo para SQL Server / LocalDB.
  Contém as 17 tabelas, chaves, índices, restrições e dados de referência.
  Execute em SSMS ou sqlcmd, em uma instância onde GestaoAtraso ainda não exista.
  Para outro nome, substitua GestaoAtraso neste arquivo antes de executar.
  Banco existente: utilize AtualizarLegado.sql; este arquivo não apaga registros.
  Administrador inicial: utilize scripts/Inicializar-Banco.ps1 ou Seed.sql com
  e-mail e hash PBKDF2 fornecidos pelo responsável. Não há senha padrão.
  QR geral: SessoesQrCode.AulaId aceita NULL; a leitura resolve a aula do aluno.
*/
USE [master];
GO
-- Criação e execução do schema ficam no mesmo lote: o bloqueio de banco existente
-- também funciona no SSMS sem modo SQLCMD e não depende de interromper os GO.
IF DB_ID(N'GestaoAtraso') IS NOT NULL
    THROW 50010, N'O banco GestaoAtraso já existe. Use AtualizarLegado.sql para preservá-lo ou escolha outro nome para um banco novo.', 1;
CREATE DATABASE [GestaoAtraso];
DECLARE @SchemaCompleto nvarchar(max) = N'USE [GestaoAtraso];
SET XACT_ABORT ON;
SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
SET ANSI_WARNINGS ON;
SET ANSI_PADDING ON;
SET CONCAT_NULL_YIELDS_NULL ON;
SET ARITHABORT ON;
SET NUMERIC_ROUNDABORT OFF;
BEGIN TRY
BEGIN TRANSACTION;

CREATE TABLE [Justificativas] (
    [id_justificativas] int NOT NULL IDENTITY,
    [tipo] nvarchar(50) NOT NULL,
    [descricao] nvarchar(500) NOT NULL,
    [arquivo_url] nvarchar(255) NULL,
    [data_envio] datetime NULL CONSTRAINT [DF_Justificativas_DataEnvio] DEFAULT ((getdate())),
    CONSTRAINT [PK_Justificativas] PRIMARY KEY ([id_justificativas])
);

CREATE TABLE [ModelosEnsino] (
    [Id] int NOT NULL IDENTITY,
    [Nome] nvarchar(40) NOT NULL,
    [LimiteOcorrencias] int NOT NULL,
    [ToleranciaMinutos] int NOT NULL,
    [Versao] rowversion NOT NULL,
    CONSTRAINT [PK_ModelosEnsino] PRIMARY KEY ([Id]),
    CONSTRAINT [CK_Modelo_Regra] CHECK ([LimiteOcorrencias] = 3 AND [ToleranciaMinutos] = 0)
);

CREATE TABLE [TipoUsuario] (
    [id_TipoUsuario] int NOT NULL IDENTITY,
    [nomeTipo] nvarchar(50) NOT NULL,
    [descricao] nvarchar(100) NULL,
    CONSTRAINT [PK_TipoUsuario] PRIMARY KEY ([id_TipoUsuario])
);

CREATE TABLE [Atestados] (
    [id_atestados] int NOT NULL IDENTITY,
    [justificativas_id] int NOT NULL,
    [arquivo_url] nvarchar(255) NOT NULL,
    [data_emissao] date NULL,
    [tipo_atestado] nvarchar(100) NOT NULL,
    CONSTRAINT [PK_Atestados] PRIMARY KEY ([id_atestados]),
    CONSTRAINT [FK_Atestados_Justificativas] FOREIGN KEY ([justificativas_id]) REFERENCES [Justificativas] ([id_justificativas])
);

CREATE TABLE [Turma] (
    [id_turma] int NOT NULL IDENTITY,
    [ModeloEnsinoId] int NOT NULL,
    [Sala] nvarchar(80) NULL,
    [Capacidade] int NULL,
    [curso] nvarchar(100) NOT NULL,
    [periodo] nvarchar(30) NOT NULL,
    [turno] nvarchar(20) NOT NULL,
    [sigla] nvarchar(20) NULL,
    [horario_entrada] time NOT NULL CONSTRAINT [DF_Turma_HorarioEntrada] DEFAULT ''07:30:00'',
    [limite_atrasos_consecutivos] int NOT NULL CONSTRAINT [DF_Turma_LimiteAtrasos] DEFAULT 2,
    CONSTRAINT [PK_Turma] PRIMARY KEY ([id_turma]),
    CONSTRAINT [FK_Turma_ModelosEnsino_ModeloEnsinoId] FOREIGN KEY ([ModeloEnsinoId]) REFERENCES [ModelosEnsino] ([Id])
);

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

CREATE TABLE [Usuario] (
    [id_usuario] int NOT NULL IDENTITY,
    [nome] nvarchar(100) NOT NULL,
    [email] nvarchar(100) NULL,
    [senha] nvarchar(255) NOT NULL,
    [TokenVersion] int NOT NULL,
    [cpf] nvarchar(11) NULL,
    [data_nascimento] date NULL,
    [tipoUsuario] int NULL,
    [turma_id] int NULL,
    CONSTRAINT [PK_Usuario] PRIMARY KEY ([id_usuario]),
    CONSTRAINT [FK_Usuario_TipoUsuario] FOREIGN KEY ([tipoUsuario]) REFERENCES [TipoUsuario] ([id_TipoUsuario]),
    CONSTRAINT [FK_Usuario_Turma_turma_id] FOREIGN KEY ([turma_id]) REFERENCES [Turma] ([id_turma])
);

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

CREATE TABLE [Atrasos] (
    [id_atraso] int NOT NULL IDENTITY,
    [aluno_id] int NOT NULL,
    [professor_id] int NOT NULL,
    [data_atraso] date NOT NULL,
    [hora] time NOT NULL,
    [motivo] nvarchar(500) NOT NULL,
    [status] nvarchar(30) NULL CONSTRAINT [DF_Atrasos_Status] DEFAULT N''Pendente'',
    [justificativa_id] int NULL,
    [tipo_atraso] nvarchar(50) NOT NULL,
    [atestado] int NULL,
    CONSTRAINT [PK_Atrasos] PRIMARY KEY ([id_atraso]),
    CONSTRAINT [FK_Atrasos_Aluno] FOREIGN KEY ([aluno_id]) REFERENCES [Usuario] ([id_usuario]),
    CONSTRAINT [FK_Atrasos_Atestados] FOREIGN KEY ([atestado]) REFERENCES [Atestados] ([id_atestados]),
    CONSTRAINT [FK_Atrasos_Justificativas] FOREIGN KEY ([justificativa_id]) REFERENCES [Justificativas] ([id_justificativas]),
    CONSTRAINT [FK_Atrasos_Professor] FOREIGN KEY ([professor_id]) REFERENCES [Usuario] ([id_usuario])
);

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

CREATE TABLE [ProfessoresTurmas] (
    [Id] int NOT NULL IDENTITY,
    [ProfessorId] int NOT NULL,
    [TurmaId] int NOT NULL,
    CONSTRAINT [PK_ProfessoresTurmas] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_ProfessoresTurmas_Turma_TurmaId] FOREIGN KEY ([TurmaId]) REFERENCES [Turma] ([id_turma]),
    CONSTRAINT [FK_ProfessoresTurmas_Usuario_ProfessorId] FOREIGN KEY ([ProfessorId]) REFERENCES [Usuario] ([id_usuario])
);

CREATE TABLE [AQV_TRATATIVAS] (
    [id_tratativa] int NOT NULL IDENTITY,
    [atraso_id] int NOT NULL,
    [usuario_id] int NOT NULL,
    [data_tratativa] datetime NULL CONSTRAINT [DF_AQV_TRATATIVAS_Data] DEFAULT ((getdate())),
    [descricao] nvarchar(500) NOT NULL,
    [status_tratativa] nvarchar(30) NULL CONSTRAINT [DF_AQV_TRATATIVAS_Status] DEFAULT N''Em andamento'',
    [observacao] nvarchar(500) NULL,
    CONSTRAINT [PK_AQV_TRATATIVAS] PRIMARY KEY ([id_tratativa]),
    CONSTRAINT [FK_AQV_TRATATIVAS_Atrasos] FOREIGN KEY ([atraso_id]) REFERENCES [Atrasos] ([id_atraso]),
    CONSTRAINT [FK_AQV_TRATATIVAS_Usuario] FOREIGN KEY ([usuario_id]) REFERENCES [Usuario] ([id_usuario])
);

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
    [Prioridade] nvarchar(10) NULL,
    [TipoOcorrencia] nvarchar(80) NULL,
    [DataOcorrencia] date NULL,
    [Observacoes] nvarchar(500) NULL,
    [ProfessorResponsavelId] int NULL,
    [Automatica] bit NOT NULL,
    [Versao] rowversion NOT NULL,
    CONSTRAINT [PK_OrdensServico] PRIMARY KEY ([Id]),
    CONSTRAINT [CK_OS_Status] CHECK ([Status] IN (N''Aberta'',N''Em atendimento'',N''Aguardando família'',N''Concluída'')),
    CONSTRAINT [FK_OrdensServico_Matricula_MatriculaId] FOREIGN KEY ([MatriculaId]) REFERENCES [Matricula] ([Id]),
    CONSTRAINT [FK_OrdensServico_Usuario_AbertaPorId] FOREIGN KEY ([AbertaPorId]) REFERENCES [Usuario] ([id_usuario]),
    CONSTRAINT [FK_OrdensServico_Usuario_AlunoId] FOREIGN KEY ([AlunoId]) REFERENCES [Usuario] ([id_usuario]),
    CONSTRAINT [FK_OrdensServico_Usuario_CienciaProfessorId] FOREIGN KEY ([CienciaProfessorId]) REFERENCES [Usuario] ([id_usuario]),
    CONSTRAINT [FK_OrdensServico_Usuario_ProfessorResponsavelId] FOREIGN KEY ([ProfessorResponsavelId]) REFERENCES [Usuario] ([id_usuario])
);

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
    CONSTRAINT [CK_Presenca_Liberacao] CHECK ([Liberacao] IN (''Pendente'',''Liberado'',''Retido'')),
    CONSTRAINT [CK_Presenca_Tipo] CHECK ([Tipo] IN (''Pontual'',''Atraso'',''Falta'')),
    CONSTRAINT [FK_Presencas_Aulas_AulaId] FOREIGN KEY ([AulaId]) REFERENCES [Aulas] ([Id]),
    CONSTRAINT [FK_Presencas_Matricula_MatriculaId] FOREIGN KEY ([MatriculaId]) REFERENCES [Matricula] ([Id]),
    CONSTRAINT [FK_Presencas_OrdensServico_OrdemServicoId] FOREIGN KEY ([OrdemServicoId]) REFERENCES [OrdensServico] ([Id]),
    CONSTRAINT [FK_Presencas_SessoesQrCode_SessaoQrCodeId] FOREIGN KEY ([SessaoQrCodeId]) REFERENCES [SessoesQrCode] ([Id]),
    CONSTRAINT [FK_Presencas_Usuario_LiberadoPorId] FOREIGN KEY ([LiberadoPorId]) REFERENCES [Usuario] ([id_usuario])
);

CREATE TABLE [NotasSigilosas] (
    [Id] int NOT NULL IDENTITY,
    [HistoricoTratativaId] int NOT NULL,
    [Conteudo] nvarchar(4000) NOT NULL,
    CONSTRAINT [PK_NotasSigilosas] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_NotasSigilosas_HistoricoTratativas_HistoricoTratativaId] FOREIGN KEY ([HistoricoTratativaId]) REFERENCES [HistoricoTratativas] ([Id])
);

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

CREATE INDEX [IX_AQV_TRATATIVAS_Atraso] ON [AQV_TRATATIVAS] ([atraso_id]);

CREATE INDEX [IX_AQV_TRATATIVAS_usuario_id] ON [AQV_TRATATIVAS] ([usuario_id]);

CREATE INDEX [IX_Atestados_justificativas_id] ON [Atestados] ([justificativas_id]);

CREATE INDEX [IX_Atrasos_Aluno_Data] ON [Atrasos] ([aluno_id], [data_atraso]);

CREATE INDEX [IX_Atrasos_atestado] ON [Atrasos] ([atestado]);

CREATE INDEX [IX_Atrasos_justificativa_id] ON [Atrasos] ([justificativa_id]);

CREATE INDEX [IX_Atrasos_professor_id] ON [Atrasos] ([professor_id]);

CREATE UNIQUE INDEX [IX_Aulas_TurmaId_Data_Inicio] ON [Aulas] ([TurmaId], [Data], [Inicio]);

CREATE INDEX [IX_Documentos_AnalisadoPorId] ON [Documentos] ([AnalisadoPorId]);

CREATE INDEX [IX_Documentos_EnviadoPorId] ON [Documentos] ([EnviadoPorId]);

CREATE INDEX [IX_Documentos_HistoricoTratativaId] ON [Documentos] ([HistoricoTratativaId]);

CREATE INDEX [IX_Documentos_PresencaId] ON [Documentos] ([PresencaId]);

CREATE INDEX [IX_HistoricoTratativas_AutorId] ON [HistoricoTratativas] ([AutorId]);

CREATE INDEX [IX_HistoricoTratativas_OrdemServicoId] ON [HistoricoTratativas] ([OrdemServicoId]);

CREATE UNIQUE INDEX [IX_Matricula_AlunoId_TurmaId] ON [Matricula] ([AlunoId], [TurmaId]) WHERE [Fim] IS NULL;

CREATE INDEX [IX_Matricula_TurmaId] ON [Matricula] ([TurmaId]);

CREATE UNIQUE INDEX [IX_ModelosEnsino_Nome] ON [ModelosEnsino] ([Nome]);

CREATE INDEX [IX_NotasSigilosas_HistoricoTratativaId] ON [NotasSigilosas] ([HistoricoTratativaId]);

CREATE INDEX [IX_OrdensServico_AbertaPorId] ON [OrdensServico] ([AbertaPorId]);

CREATE UNIQUE INDEX [IX_OrdensServico_AlunoId] ON [OrdensServico] ([AlunoId]) WHERE [Status] <> N''Concluída'';

CREATE INDEX [IX_OrdensServico_CienciaProfessorId] ON [OrdensServico] ([CienciaProfessorId]);

CREATE INDEX [IX_OrdensServico_MatriculaId] ON [OrdensServico] ([MatriculaId]);

CREATE INDEX [IX_OrdensServico_ProfessorResponsavelId] ON [OrdensServico] ([ProfessorResponsavelId]);

CREATE INDEX [IX_Presencas_AulaId] ON [Presencas] ([AulaId]);

CREATE INDEX [IX_Presencas_LiberadoPorId] ON [Presencas] ([LiberadoPorId]);

CREATE UNIQUE INDEX [IX_Presencas_MatriculaId_AulaId] ON [Presencas] ([MatriculaId], [AulaId]);

CREATE INDEX [IX_Presencas_OrdemServicoId] ON [Presencas] ([OrdemServicoId]);

CREATE INDEX [IX_Presencas_SessaoQrCodeId] ON [Presencas] ([SessaoQrCodeId]);

CREATE UNIQUE INDEX [IX_ProfessoresTurmas_ProfessorId_TurmaId] ON [ProfessoresTurmas] ([ProfessorId], [TurmaId]);

CREATE INDEX [IX_ProfessoresTurmas_TurmaId] ON [ProfessoresTurmas] ([TurmaId]);

CREATE INDEX [IX_SessoesQrCode_AulaId] ON [SessoesQrCode] ([AulaId]);

CREATE UNIQUE INDEX [IX_SessoesQrCode_TokenHash] ON [SessoesQrCode] ([TokenHash]);

CREATE UNIQUE INDEX [IX_TipoUsuario_nomeTipo] ON [TipoUsuario] ([nomeTipo]);

CREATE INDEX [IX_Turma_ModeloEnsinoId] ON [Turma] ([ModeloEnsinoId]);

CREATE UNIQUE INDEX [IX_Usuario_email] ON [Usuario] ([email]) WHERE [email] IS NOT NULL;

CREATE INDEX [IX_Usuario_tipoUsuario] ON [Usuario] ([tipoUsuario]);

CREATE INDEX [IX_Usuario_Turma] ON [Usuario] ([turma_id]);

-- Dados de referência do sistema. Não cria contas nem senhas padrão.
INSERT INTO dbo.TipoUsuario(nomeTipo,descricao) VALUES
(N''Aluno'',N''Acesso aos próprios registros escolares.''),
(N''Professor'',N''Acompanhamento dos alunos das turmas vinculadas.''),
(N''AQV'',N''Acolhimentos e acompanhamento da vida escolar.''),
(N''Coordenação'',N''Gestão e acompanhamento pedagógico.''),
(N''Administrador'',N''Administração de contas e cadastros.'');
INSERT INTO dbo.ModelosEnsino(Nome,LimiteOcorrencias,ToleranciaMinutos) VALUES
(N''Comunidade'',3,0),(N''SEDUC'',3,0);
COMMIT;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK;
    THROW;
END CATCH;
';
EXEC sys.sp_executesql @SchemaCompleto;
GO
-- Estrutura concluída. Configure a conta administrativa sem publicar credenciais.
