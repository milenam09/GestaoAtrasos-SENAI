using System.ComponentModel.DataAnnotations;

namespace AtlasTech_api.Domain;
public static class Perfis
{
    public const string Aluno = "Aluno", Professor = "Professor", Aqv = "AQV", Coordenacao = "Coordenação", Admin = "Administrador";
    public const string Gestao = "AQV,Coordenação,Administrador";
    public const string Equipe = "Professor,AQV,Coordenação,Administrador";
}

public class ModeloEnsino
{
    public int Id { get; set; }

    [MaxLength(40)]
    public string Nome { get; set; } = "";
    public int LimiteOcorrencias { get; set; } = 3;
    public int ToleranciaMinutos { get; set; }
    public byte[] Versao { get; set; } = [];
}

public class Matricula
{
    public int Id { get; set; }
    public int AlunoId { get; set; }
    public int TurmaId { get; set; }
    public DateOnly Inicio { get; set; }
    public DateOnly? Fim { get; set; }
    public byte[] Versao { get; set; } = [];
}

public class ProfessorTurma
{
    public int Id { get; set; }
    public int ProfessorId { get; set; }
    public int TurmaId { get; set; }
}

public class Aula
{
    public int Id { get; set; }
    public int TurmaId { get; set; }
    public DateOnly Data { get; set; }
    public TimeOnly Inicio { get; set; }
    public TimeOnly Fim { get; set; }
    public bool Cancelada { get; set; }
    public bool FrequenciaFechada { get; set; }
    public byte[] Versao { get; set; } = [];
}

public class SessaoQrCode
{
    public Guid Id { get; set; }
    public int? AulaId { get; set; }

    [MaxLength(30)]
    public string Unidade { get; set; } = "1.34";

    [MaxLength(80)]
    public string Totem { get; set; } = "Portaria";

    [MaxLength(64)]
    public string TokenHash { get; set; } = "";
    public DateTimeOffset EmitidoEm { get; set; }
    public DateTimeOffset ExpiraEm { get; set; }
    public bool Revogado { get; set; }
}

public class Presenca
{
    public int Id { get; set; }
    public int MatriculaId { get; set; }
    public int AulaId { get; set; }
    public Guid? SessaoQrCodeId { get; set; }
    public DateTimeOffset? ChegadaEm { get; set; }
    public TimeOnly HorarioPrevisto { get; set; }
    public int MinutosAtraso { get; set; }

    [MaxLength(20)]
    public string Tipo { get; set; } = "Pontual";

    [MaxLength(30)]
    public string Liberacao { get; set; } = "Pendente";
    public int? LiberadoPorId { get; set; }
    public DateTimeOffset? LiberadoEm { get; set; }

    [MaxLength(500)]
    public string Motivo { get; set; } = "";
    public bool Justificada { get; set; }
    public int? OrdemServicoId { get; set; }
    public byte[] Versao { get; set; } = [];
}

public class OrdemServico
{
    public int AlunoId { get; set; }
    public int Id { get; set; }
    public int MatriculaId { get; set; }
    public int AbertaPorId { get; set; }
    public DateTimeOffset AbertaEm { get; set; }
    public DateTimeOffset? ConcluidaEm { get; set; }

    [MaxLength(30)]
    public string Status { get; set; } = "Aberta";

    [MaxLength(500)]
    public string Motivo { get; set; } = "";

    [MaxLength(2000)]
    public string RetornoProfessor { get; set; } = "";
    public DateTimeOffset? CienciaProfessorEm { get; set; }
    public int? CienciaProfessorId { get; set; }
    [MaxLength(10)] public string? Prioridade { get; set; }
    [MaxLength(80)] public string? TipoOcorrencia { get; set; }
    public DateOnly? DataOcorrencia { get; set; }
    [MaxLength(500)] public string? Observacoes { get; set; }
    public int? ProfessorResponsavelId { get; set; }
    public bool Automatica { get; set; }
    public byte[] Versao { get; set; } = [];
}

public class HistoricoTratativa
{
    public int Id { get; set; }
    public int OrdemServicoId { get; set; }
    public int AutorId { get; set; }
    public DateTimeOffset CriadoEm { get; set; }

    [MaxLength(30)]
    public string StatusAnterior { get; set; } = "";

    [MaxLength(30)]
    public string StatusNovo { get; set; } = "";

    [MaxLength(2000)]
    public string RetornoCompartilhado { get; set; } = "";
}

public class NotaSigilosa
{
    public int Id { get; set; }
    public int HistoricoTratativaId { get; set; }

    [MaxLength(4000)]
    public string Conteudo { get; set; } = "";
}

public class Documento
{
    public Guid Id { get; set; }
    public int PresencaId { get; set; }
    public int EnviadoPorId { get; set; }
    public int? HistoricoTratativaId { get; set; }
    public bool Sigiloso { get; set; }

    [MaxLength(255)]
    public string NomeOriginal { get; set; } = "";

    [MaxLength(80)]
    public string ContentType { get; set; } = "";

    [MaxLength(30)]
    public string Status { get; set; } = "Em análise";
    public long Tamanho { get; set; }
    public DateTimeOffset EnviadoEm { get; set; }
    public int? AnalisadoPorId { get; set; }
    public DateTimeOffset? AnalisadoEm { get; set; }
    public byte[] Versao { get; set; } = [];
}

public record DetalhesAberturaOS(string? Prioridade,string? TipoOcorrencia,DateOnly? DataOcorrencia,string? Observacoes,int? ProfessorResponsavelId);
