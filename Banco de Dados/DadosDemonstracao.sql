-- Dados fictícios para o banco local. As três contas de demonstração devem existir.
SET XACT_ABORT ON;
BEGIN TRANSACTION;

DECLARE @aluno int = (SELECT id_usuario FROM dbo.Usuario WHERE email = N'aluno@gmail.com');
DECLARE @professor int = (SELECT id_usuario FROM dbo.Usuario WHERE email = N'professor@gmail.com');
DECLARE @gestor int = (SELECT id_usuario FROM dbo.Usuario WHERE email = N'gestor@gmail.com');
IF @aluno IS NULL OR @professor IS NULL OR @gestor IS NULL
    THROW 50001, 'Cadastre as três contas de demonstração antes de executar.', 1;

DECLARE @agora datetimeoffset = SYSDATETIMEOFFSET() AT TIME ZONE 'E. South America Standard Time';
DECLARE @hoje date = CAST(@agora AS date);
DECLARE @inicio date = DATEADD(day, -30, @hoje);
DECLARE @turmas table (Sigla nvarchar(20), Curso nvarchar(100), Turno nvarchar(20), Sala nvarchar(80), Modelo nvarchar(40), Inicio time, Fim time);
INSERT @turmas VALUES
    (N'DEMO-DS', N'Desenvolvimento de Sistemas', N'Manhã', N'Laboratório 01', N'SEDUC', '08:00', '12:00'),
    (N'DEMO-RED', N'Redes de Computadores', N'Tarde', N'Laboratório 02', N'Comunidade', '13:30', '17:30'),
    (N'DEMO-MEC', N'Mecatrônica', N'Noite', N'Oficina 03', N'Comunidade', '18:30', '22:30');

INSERT dbo.Turma (ModeloEnsinoId, Sala, Capacidade, curso, periodo, turno, sigla, horario_entrada)
SELECT m.Id, t.Sala, 30, t.Curso, N'2º semestre', t.Turno, t.Sigla, t.Inicio
FROM @turmas t JOIN dbo.ModelosEnsino m ON m.Nome = t.Modelo
WHERE NOT EXISTS (SELECT 1 FROM dbo.Turma x WHERE x.sigla = t.Sigla);

INSERT dbo.ProfessoresTurmas (ProfessorId, TurmaId)
SELECT @professor, t.id_turma FROM dbo.Turma t JOIN @turmas d ON d.Sigla = t.sigla
WHERE NOT EXISTS (SELECT 1 FROM dbo.ProfessoresTurmas pt WHERE pt.ProfessorId = @professor AND pt.TurmaId = t.id_turma);

DECLARE @pessoas table (Nome nvarchar(100), Email nvarchar(100), Sigla nvarchar(20));
INSERT @pessoas VALUES
    (N'Aluno', N'aluno@gmail.com', N'DEMO-DS'),
    (N'Ana Ribeiro (demo)', N'ana.ribeiro@example.test', N'DEMO-DS'),
    (N'Bruno Costa (demo)', N'bruno.costa@example.test', N'DEMO-DS'),
    (N'Camila Lima (demo)', N'camila.lima@example.test', N'DEMO-RED'),
    (N'Diego Alves (demo)', N'diego.alves@example.test', N'DEMO-RED'),
    (N'Elisa Martins (demo)', N'elisa.martins@example.test', N'DEMO-MEC'),
    (N'Felipe Santos (demo)', N'felipe.santos@example.test', N'DEMO-MEC');

INSERT dbo.Usuario (nome, email, senha, TokenVersion, tipoUsuario)
SELECT p.Nome, p.Email, N'Login desabilitado', 0, tipo.id_TipoUsuario
FROM @pessoas p CROSS JOIN dbo.TipoUsuario tipo
WHERE tipo.nomeTipo = N'Aluno' AND NOT EXISTS (SELECT 1 FROM dbo.Usuario u WHERE u.email = p.Email);

INSERT dbo.Matricula (AlunoId, TurmaId, Inicio)
SELECT u.id_usuario, t.id_turma, @inicio
FROM @pessoas p JOIN dbo.Usuario u ON u.email = p.Email JOIN dbo.Turma t ON t.sigla = p.Sigla
WHERE NOT EXISTS (SELECT 1 FROM dbo.Matricula m WHERE m.AlunoId = u.id_usuario AND m.TurmaId = t.id_turma AND m.Fim IS NULL);

DECLARE @dias table (Deslocamento int PRIMARY KEY);
INSERT @dias VALUES (-20), (-15), (-10), (-7), (-3), (-2), (-1), (0), (1), (3), (7);
INSERT dbo.Aulas (TurmaId, Data, Inicio, Fim, Cancelada, FrequenciaFechada)
SELECT t.id_turma, data.Dia, horario.Entrada, horario.Saida, 0, IIF(d.Deslocamento < 0, 1, 0)
FROM dbo.Turma t JOIN @turmas cfg ON cfg.Sigla = t.sigla CROSS JOIN @dias d
CROSS APPLY (VALUES (DATEADD(day, d.Deslocamento, @hoje))) data(Dia)
CROSS APPLY (VALUES (
    CAST(IIF(d.Deslocamento = 0 AND cfg.Sigla = N'DEMO-DS', '00:00', cfg.Inicio) AS time),
    CAST(IIF(d.Deslocamento = 0 AND cfg.Sigla = N'DEMO-DS', '23:59:59', cfg.Fim) AS time)
)) horario(Entrada, Saida)
WHERE NOT EXISTS (SELECT 1 FROM dbo.Aulas a WHERE a.TurmaId = t.id_turma AND a.Data = data.Dia);

INSERT dbo.Presencas (MatriculaId, AulaId, ChegadaEm, HorarioPrevisto, MinutosAtraso, Tipo, Liberacao, Motivo, Justificada)
SELECT m.Id, a.Id,
       CASE WHEN caso.Tipo <> N'Falta' THEN TODATETIMEOFFSET(DATEADD(minute, caso.Minutos, DATEADD(second, DATEDIFF(second, CAST('00:00' AS time), a.Inicio), CAST(a.Data AS datetime2))), '-03:00') END,
       a.Inicio, caso.Minutos, caso.Tipo,
       CASE WHEN caso.Tipo = N'Falta' THEN N'Retido' WHEN a.Data = @hoje THEN N'Pendente' ELSE N'Liberado' END,
       CASE caso.Tipo WHEN N'Atraso' THEN N'[DEMO] Atraso no transporte público.' WHEN N'Falta' THEN N'[DEMO] Ausência na aula.' ELSE N'' END,
       IIF(caso.Tipo = N'Atraso' AND d.Deslocamento = -7, 1, 0)
FROM @pessoas p JOIN dbo.Usuario u ON u.email = p.Email JOIN dbo.Turma t ON t.sigla = p.Sigla
JOIN dbo.Matricula m ON m.AlunoId = u.id_usuario AND m.TurmaId = t.id_turma AND m.Fim IS NULL
JOIN dbo.Aulas a ON a.TurmaId = t.id_turma AND a.Data >= m.Inicio
JOIN @dias d ON a.Data = DATEADD(day, d.Deslocamento, @hoje)
CROSS APPLY (VALUES ((u.id_usuario + ABS(d.Deslocamento)) % 5)) variacao(Valor)
CROSS APPLY (VALUES (
    CASE WHEN d.Deslocamento = 0 THEN N'Atraso' WHEN variacao.Valor = 0 THEN N'Falta' WHEN variacao.Valor IN (1, 2) THEN N'Atraso' ELSE N'Pontual' END,
    CASE WHEN d.Deslocamento = 0 THEN DATEDIFF(minute, a.Inicio, CAST(@agora AS time)) WHEN variacao.Valor IN (1, 2) THEN 5 + variacao.Valor * 3 ELSE 0 END
)) caso(Tipo, Minutos)
WHERE (d.Deslocamento < 0 OR (d.Deslocamento = 0 AND p.Sigla = N'DEMO-DS' AND u.id_usuario <> @aluno))
AND NOT EXISTS (SELECT 1 FROM dbo.Presencas x WHERE x.MatriculaId = m.Id AND x.AulaId = a.Id);

DECLARE @ordens table (Email nvarchar(100), Motivo nvarchar(500), Prioridade nvarchar(10), Status nvarchar(30));
INSERT @ordens VALUES
    (N'aluno@gmail.com', N'[DEMO] Acompanhamento de atrasos no início das aulas', N'Alta', N'Em atendimento'),
    (N'ana.ribeiro@example.test', N'[DEMO] Orientação sobre horário de entrada', N'Média', N'Aberta'),
    (N'camila.lima@example.test', N'[DEMO] Revisão de frequência com a família', N'Média', N'Aguardando família'),
    (N'elisa.martins@example.test', N'[DEMO] Acompanhamento de frequência concluído', N'Baixa', N'Concluída');

INSERT dbo.OrdensServico
    (AlunoId, MatriculaId, AbertaPorId, AbertaEm, ConcluidaEm, Status, Motivo, RetornoProfessor, Prioridade, TipoOcorrencia, DataOcorrencia, Observacoes, ProfessorResponsavelId, Automatica)
SELECT u.id_usuario, m.Id, @gestor, DATEADD(day, -1, @agora),
       CASE WHEN o.Status = N'Concluída' THEN @agora END, o.Status, o.Motivo,
       N'Orientações de frequência compartilhadas com o aluno.', o.Prioridade, N'Frequência',
       DATEADD(day, -1, @hoje), N'Registro fictício para demonstração.', @professor, 0
FROM @ordens o JOIN @pessoas p ON p.Email = o.Email JOIN dbo.Usuario u ON u.email = o.Email
JOIN dbo.Turma t ON t.sigla = p.Sigla JOIN dbo.Matricula m ON m.AlunoId = u.id_usuario AND m.TurmaId = t.id_turma AND m.Fim IS NULL
WHERE NOT EXISTS (SELECT 1 FROM dbo.OrdensServico x WHERE x.MatriculaId = m.Id AND x.Motivo = o.Motivo);

INSERT dbo.HistoricoTratativas (OrdemServicoId, AutorId, CriadoEm, StatusAnterior, StatusNovo, RetornoCompartilhado)
SELECT o.Id, @gestor, o.AbertaEm, N'Aberta', o.Status, N'Aluno orientado sobre os horários e o envio de comprovantes.'
FROM dbo.OrdensServico o JOIN @ordens d ON d.Motivo = o.Motivo
WHERE o.AbertaPorId = @gestor
AND NOT EXISTS (SELECT 1 FROM dbo.HistoricoTratativas h WHERE h.OrdemServicoId = o.Id);

INSERT dbo.NotasSigilosas (HistoricoTratativaId, Conteudo)
SELECT h.Id, N'[DEMO] Acompanhar a frequência na próxima semana.'
FROM dbo.HistoricoTratativas h JOIN dbo.OrdensServico o ON o.Id = h.OrdemServicoId
WHERE o.AlunoId = @aluno AND o.AbertaPorId = @gestor
AND o.Motivo = N'[DEMO] Acompanhamento de atrasos no início das aulas'
AND NOT EXISTS (SELECT 1 FROM dbo.NotasSigilosas n WHERE n.HistoricoTratativaId = h.Id);

COMMIT;
