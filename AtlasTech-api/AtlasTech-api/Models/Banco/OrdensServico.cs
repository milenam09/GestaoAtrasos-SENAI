using System;
using System.Collections.Generic;

namespace AtlasTech_api.Models.Banco;

public partial class OrdensServico
{
    public int Id { get; set; }

    public int AlunoId { get; set; }

    public int MatriculaId { get; set; }

    public int AbertaPorId { get; set; }

    public DateTimeOffset AbertaEm { get; set; }

    public DateTimeOffset? ConcluidaEm { get; set; }

    public string Status { get; set; } = null!;

    public string Motivo { get; set; } = null!;

    public string RetornoProfessor { get; set; } = null!;

    public DateTimeOffset? CienciaProfessorEm { get; set; }

    public int? CienciaProfessorId { get; set; }

    public string? Prioridade { get; set; }

    public string? TipoOcorrencia { get; set; }

    public DateOnly? DataOcorrencia { get; set; }

    public string? Observacoes { get; set; }

    public int? ProfessorResponsavelId { get; set; }

    public bool Automatica { get; set; }

    public byte[] Versao { get; set; } = null!;

    public virtual Usuario AbertaPor { get; set; } = null!;

    public virtual Usuario Aluno { get; set; } = null!;

    public virtual Usuario? CienciaProfessor { get; set; }

    public virtual ICollection<HistoricoTratativa> HistoricoTratativas { get; set; } = new List<HistoricoTratativa>();

    public virtual Matricula Matricula { get; set; } = null!;

    public virtual ICollection<Presenca> Presencas { get; set; } = new List<Presenca>();

    public virtual Usuario? ProfessorResponsavel { get; set; }
}
