using System.ComponentModel.DataAnnotations;

namespace AtlasTech_api.Dtos;
public record TurmaRequest([Required, MaxLength(100)] string Curso, [Required, MaxLength(20)] string Sigla, [Required, MaxLength(30)] string Periodo, [Required, MaxLength(20)] string Turno, TimeOnly HorarioEntrada, int ModeloEnsinoId);
public record ProfessorRequest(int ProfessorId);
public record MatriculaRequest(int AlunoId, int TurmaId, DateOnly Inicio);
public record EncerrarMatriculaRequest(DateOnly Fim, [Required] byte[] Versao);
public record AulaRequest(int TurmaId, DateOnly Data, TimeOnly Inicio, TimeOnly Fim);
public record QrRequest(int AulaId, [Required, MaxLength(80)] string Totem);
public record ChegadaRequest([Required, MaxLength(400)] string Token, [MaxLength(500)] string Motivo = "");
public record LiberacaoRequest([Required] string Status, [Required] byte[] Versao);
public record OrdemRequest(int MatriculaId, [Required, MaxLength(500)] string Motivo);
public record AtendimentoRequest([Required] string Status, [MaxLength(2000)] string RetornoProfessor, [MaxLength(4000)] string? NotaSigilosa, [Required] byte[] Versao);
public record AnaliseRequest(bool Aprovar, [Required] byte[] Versao);
public record ModeloTurmaRequest(int ModeloEnsinoId);
public record MotivoRequest([Required, MaxLength(500)] string Motivo);
