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
