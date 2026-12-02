-- Executar com sqlcmd -b -v AdminEmail="..." AdminPasswordHash="...".
-- Hash PBKDF2-SHA256 de 210000 iterações gerado por: ATLASTECH_ADMIN_PASSWORD + --hash-password.
SET XACT_ABORT ON;
BEGIN TRANSACTION;
IF NOT EXISTS (SELECT 1 FROM TipoUsuario WHERE nomeTipo=N'Aluno') INSERT TipoUsuario(nomeTipo) VALUES(N'Aluno');
IF NOT EXISTS (SELECT 1 FROM TipoUsuario WHERE nomeTipo=N'Professor') INSERT TipoUsuario(nomeTipo) VALUES(N'Professor');
IF NOT EXISTS (SELECT 1 FROM TipoUsuario WHERE nomeTipo=N'AQV') INSERT TipoUsuario(nomeTipo) VALUES(N'AQV');
IF NOT EXISTS (SELECT 1 FROM TipoUsuario WHERE nomeTipo=N'Coordenação') INSERT TipoUsuario(nomeTipo) VALUES(N'Coordenação');
IF NOT EXISTS (SELECT 1 FROM TipoUsuario WHERE nomeTipo=N'Administrador') INSERT TipoUsuario(nomeTipo) VALUES(N'Administrador');
IF NOT EXISTS (SELECT 1 FROM ModelosEnsino WHERE Nome=N'Comunidade') INSERT ModelosEnsino(Nome,LimiteOcorrencias,ToleranciaMinutos) VALUES(N'Comunidade',3,0);
IF NOT EXISTS (SELECT 1 FROM ModelosEnsino WHERE Nome=N'SEDUC') INSERT ModelosEnsino(Nome,LimiteOcorrencias,ToleranciaMinutos) VALUES(N'SEDUC',3,0);
DECLARE @Email nvarchar(100)=LOWER(N'$(AdminEmail)'), @Hash nvarchar(255)=N'$(AdminPasswordHash)';
IF CHARINDEX('@', @Email)=0 OR CHARINDEX(':',@Hash)=0 THROW 50001, 'Informe email e hash PBKDF2 válidos.', 1;
IF EXISTS (SELECT 1 FROM Usuario u JOIN TipoUsuario t ON t.id_TipoUsuario=u.tipoUsuario WHERE u.email=@Email AND t.nomeTipo<>N'Administrador') THROW 50002, 'O email escolhido pertence a outra conta. Escolha um novo email administrativo.', 1;
IF NOT EXISTS (SELECT 1 FROM Usuario WHERE email=@Email)
INSERT Usuario(nome,email,senha,tipoUsuario,TokenVersion) SELECT N'Administrador inicial',@Email,@Hash,id_TipoUsuario,0 FROM TipoUsuario WHERE nomeTipo=N'Administrador';
COMMIT;
GO