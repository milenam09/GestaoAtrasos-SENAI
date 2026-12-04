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
