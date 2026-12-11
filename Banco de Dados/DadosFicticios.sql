-- Dados de exemplo persistentes, usando o login e as regras normais da API.
-- sqlcmd -b -f 65001 -d GestaoAtraso -i DadosFicticios.sql -v SenhaHash="PBKDF2"
-- Reexecução preserva contas, senhas e registros existentes.
SET NOCOUNT ON;
SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
SET ANSI_WARNINGS ON;
SET ANSI_PADDING ON;
SET CONCAT_NULL_YIELDS_NULL ON;
SET ARITHABORT ON;
SET NUMERIC_ROUNDABORT OFF;
SET XACT_ABORT ON;
BEGIN TRANSACTION;
DECLARE @Hash nvarchar(255)=N'$(SenhaHash)';
IF CHARINDEX(':',@Hash)=0 THROW 50001,'Informe um hash PBKDF2 válido.',1;
DECLARE @Hoje date=CONVERT(date,SYSDATETIMEOFFSET() AT TIME ZONE 'E. South America Standard Time');
DECLARE @Inicio date=DATEADD(day,-30,@Hoje);
INSERT TipoUsuario(nomeTipo) SELECT v.Nome FROM (VALUES(N'Aluno'),(N'Professor'),(N'Coordenação')) v(Nome) WHERE NOT EXISTS(SELECT 1 FROM TipoUsuario t WHERE t.nomeTipo=v.Nome);
IF NOT EXISTS(SELECT 1 FROM ModelosEnsino WHERE Nome=N'Comunidade') INSERT ModelosEnsino(Nome,LimiteOcorrencias,ToleranciaMinutos) VALUES(N'Comunidade',3,0);
DECLARE @Modelo int=(SELECT Id FROM ModelosEnsino WHERE Nome=N'Comunidade');
DECLARE @Turmas TABLE(Sigla nvarchar(20),Curso nvarchar(100));
INSERT @Turmas VALUES(N'DS-EX01',N'Desenvolvimento de Sistemas'),(N'MEC-EX02',N'Mecatrônica'),(N'ADM-EX03',N'Administração');
INSERT Turma(ModeloEnsinoId,Sala,Capacidade,curso,periodo,turno,sigla,horario_entrada,limite_atrasos_consecutivos)
SELECT @Modelo,N'Laboratório de práticas',30,v.Curso,CONVERT(nvarchar(4),YEAR(@Hoje))+N'/2',N'Integral',v.Sigla,'07:30',3 FROM @Turmas v WHERE NOT EXISTS(SELECT 1 FROM Turma t WHERE t.sigla=v.Sigla);
DECLARE @Contas TABLE(Numero int,Nome nvarchar(100),Email nvarchar(100),Perfil nvarchar(50),Sigla nvarchar(20));
INSERT @Contas VALUES
(1,N'Lucas Ferreira',N'aluno@exemplo.test',N'Aluno',N'DS-EX01'),
(2,N'Ana Beatriz Lima',N'ana@exemplo.test',N'Aluno',N'DS-EX01'),
(3,N'Pedro Santos',N'pedro@exemplo.test',N'Aluno',N'DS-EX01'),
(4,N'Julia Oliveira',N'julia@exemplo.test',N'Aluno',N'DS-EX01'),
(5,N'Gabriel Souza',N'gabriel@exemplo.test',N'Aluno',N'MEC-EX02'),
(6,N'Isabela Martins',N'isabela@exemplo.test',N'Aluno',N'MEC-EX02'),
(7,N'Rafael Costa',N'rafael@exemplo.test',N'Aluno',N'MEC-EX02'),
(8,N'Laura Ribeiro',N'laura@exemplo.test',N'Aluno',N'MEC-EX02'),
(9,N'Matheus Almeida',N'matheus@exemplo.test',N'Aluno',N'ADM-EX03'),
(10,N'Sofia Carvalho',N'sofia@exemplo.test',N'Aluno',N'ADM-EX03'),
(11,N'Bruno Rocha',N'bruno@exemplo.test',N'Aluno',N'ADM-EX03'),
(12,N'Camila Nunes',N'camila@exemplo.test',N'Aluno',N'ADM-EX03'),
(13,N'Mariana Costa',N'professor@exemplo.test',N'Professor',NULL),
(14,N'Renata Almeida',N'gestor@exemplo.test',N'Coordenação',NULL);
IF EXISTS(SELECT 1 FROM @Contas c JOIN Usuario u ON u.email=c.Email JOIN TipoUsuario p ON p.id_TipoUsuario=u.tipoUsuario WHERE p.nomeTipo<>c.Perfil) THROW 50002,'Uma conta de exemplo existente tem outro perfil. Nenhum dado foi alterado.',1;
INSERT Usuario(nome,email,senha,TokenVersion,tipoUsuario,turma_id,data_nascimento)
SELECT c.Nome,c.Email,@Hash,0,p.id_TipoUsuario,t.id_turma,CASE WHEN c.Perfil=N'Aluno' THEN '20080514' ELSE '19850412' END FROM @Contas c JOIN TipoUsuario p ON p.nomeTipo=c.Perfil LEFT JOIN Turma t ON t.sigla=c.Sigla WHERE NOT EXISTS(SELECT 1 FROM Usuario u WHERE u.email=c.Email);
DECLARE @Professor int=(SELECT id_usuario FROM Usuario WHERE email=N'professor@exemplo.test');
DECLARE @Gestor int=(SELECT id_usuario FROM Usuario WHERE email=N'gestor@exemplo.test');
INSERT ProfessoresTurmas(ProfessorId,TurmaId) SELECT @Professor,t.id_turma FROM Turma t JOIN @Turmas v ON v.Sigla=t.sigla WHERE NOT EXISTS(SELECT 1 FROM ProfessoresTurmas p WHERE p.ProfessorId=@Professor AND p.TurmaId=t.id_turma);
INSERT Matricula(AlunoId,TurmaId,Inicio,Fim) SELECT u.id_usuario,t.id_turma,@Inicio,NULL FROM @Contas c JOIN Usuario u ON u.email=c.Email JOIN Turma t ON t.sigla=c.Sigla WHERE c.Perfil=N'Aluno' AND NOT EXISTS(SELECT 1 FROM Matricula m WHERE m.AlunoId=u.id_usuario AND m.TurmaId=t.id_turma AND m.Fim IS NULL);
-- Agenda de exemplo: histórico e próximos 14 dias. Hoje fica livre para a leitura real do QR.
DECLARE @Dia int=-14;
WHILE @Dia<=14
BEGIN
 INSERT Aulas(TurmaId,Data,Inicio,Fim,Cancelada,FrequenciaFechada)
 SELECT t.id_turma,DATEADD(day,@Dia,@Hoje),'07:30','23:59',0,CASE WHEN @Dia<0 THEN 1 ELSE 0 END FROM Turma t JOIN @Turmas v ON v.Sigla=t.sigla WHERE NOT EXISTS(SELECT 1 FROM Aulas a WHERE a.TurmaId=t.id_turma AND a.Data=DATEADD(day,@Dia,@Hoje) AND a.Inicio='07:30');
 SET @Dia+=1;
END;
INSERT Presencas(MatriculaId,AulaId,ChegadaEm,HorarioPrevisto,MinutosAtraso,Tipo,Liberacao,LiberadoPorId,LiberadoEm,Motivo,Justificada)
SELECT m.Id,a.Id,TODATETIMEOFFSET(DATEADD(minute,CASE WHEN (DATEDIFF(day,a.Data,@Hoje)+c.Numero)%4=0 THEN 15 ELSE 0 END,DATEADD(minute,450,CONVERT(datetime2,a.Data))),'-03:00'),a.Inicio,
CASE WHEN (DATEDIFF(day,a.Data,@Hoje)+c.Numero)%4=0 THEN 15 ELSE 0 END,
CASE WHEN (DATEDIFF(day,a.Data,@Hoje)+c.Numero)%4=0 THEN N'Atraso' ELSE N'Pontual' END,N'Liberado',@Professor,TODATETIMEOFFSET(CONVERT(datetime2,a.Data),'-03:00'),
CASE WHEN (DATEDIFF(day,a.Data,@Hoje)+c.Numero)%4=0 THEN N'Transporte público — registro de exemplo' ELSE N'' END,0
FROM @Contas c JOIN Usuario u ON u.email=c.Email JOIN Matricula m ON m.AlunoId=u.id_usuario AND m.Fim IS NULL JOIN Turma t ON t.id_turma=m.TurmaId AND t.sigla=c.Sigla JOIN Aulas a ON a.TurmaId=t.id_turma
WHERE a.Data>=DATEADD(day,-14,@Hoje) AND a.Data<@Hoje AND NOT EXISTS(SELECT 1 FROM Presencas p WHERE p.MatriculaId=m.Id AND p.AulaId=a.Id);
INSERT OrdensServico(AlunoId,MatriculaId,AbertaPorId,AbertaEm,ConcluidaEm,Status,Motivo,RetornoProfessor,Prioridade,TipoOcorrencia,DataOcorrencia,ProfessorResponsavelId,Automatica)
SELECT u.id_usuario,m.Id,@Gestor,TODATETIMEOFFSET(CONVERT(datetime2,DATEADD(day,-3,@Hoje)),'-03:00'),CASE WHEN c.Numero%4=0 THEN SYSDATETIMEOFFSET() ELSE NULL END,
CASE c.Numero%4 WHEN 0 THEN N'Concluída' WHEN 1 THEN N'Em atendimento' WHEN 2 THEN N'Aberta' ELSE N'Aguardando família' END,
N'Acompanhamento de atrasos — registro de exemplo',N'Aluno orientado. Acompanhar frequência nas próximas aulas.',CASE WHEN c.Numero%3=0 THEN N'Alta' ELSE N'Média' END,N'Atrasos recorrentes',DATEADD(day,-3,@Hoje),@Professor,0
FROM @Contas c JOIN Usuario u ON u.email=c.Email JOIN Matricula m ON m.AlunoId=u.id_usuario AND m.Fim IS NULL JOIN Turma t ON t.id_turma=m.TurmaId AND t.sigla=c.Sigla
WHERE c.Perfil=N'Aluno' AND NOT EXISTS(SELECT 1 FROM OrdensServico o WHERE o.AlunoId=u.id_usuario AND (o.Status<>N'Concluída' OR o.Motivo=N'Acompanhamento de atrasos — registro de exemplo'));
INSERT HistoricoTratativas(OrdemServicoId,AutorId,CriadoEm,StatusAnterior,StatusNovo,RetornoCompartilhado)
SELECT o.Id,@Gestor,o.AbertaEm,N'Aberta',o.Status,o.RetornoProfessor FROM OrdensServico o WHERE o.Motivo=N'Acompanhamento de atrasos — registro de exemplo' AND NOT EXISTS(SELECT 1 FROM HistoricoTratativas h WHERE h.OrdemServicoId=o.Id);
UPDATE p SET OrdemServicoId=o.Id FROM Presencas p JOIN Matricula m ON m.Id=p.MatriculaId JOIN Usuario u ON u.id_usuario=m.AlunoId JOIN @Contas c ON c.Email=u.email JOIN OrdensServico o ON o.MatriculaId=m.Id AND o.Motivo=N'Acompanhamento de atrasos — registro de exemplo' WHERE p.Tipo=N'Atraso' AND p.OrdemServicoId IS NULL;
COMMIT;
SELECT N'Dados fictícios inseridos sem substituir os cadastros existentes.' Resultado;
