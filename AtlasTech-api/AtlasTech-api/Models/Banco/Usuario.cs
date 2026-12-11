using System;
using System.Collections.Generic;

namespace AtlasTech_api.Models.Banco;

public partial class Usuario
{
    public int IdUsuario { get; set; }

    public string Nome { get; set; } = null!;

    public string? Email { get; set; }

    public string Senha { get; set; } = null!;

    public int TokenVersion { get; set; }

    public string? Cpf { get; set; }

    public DateOnly? DataNascimento { get; set; }

    public int? TipoUsuario { get; set; }

    public int? TurmaId { get; set; }

    public virtual ICollection<AqvTratativa> AqvTratativas { get; set; } = new List<AqvTratativa>();

    public virtual ICollection<Atraso> AtrasoAlunos { get; set; } = new List<Atraso>();

    public virtual ICollection<Atraso> AtrasoProfessors { get; set; } = new List<Atraso>();

    public virtual ICollection<Documento> DocumentoAnalisadoPors { get; set; } = new List<Documento>();

    public virtual ICollection<Documento> DocumentoEnviadoPors { get; set; } = new List<Documento>();

    public virtual ICollection<HistoricoTratativa> HistoricoTratativas { get; set; } = new List<HistoricoTratativa>();

    public virtual ICollection<Matricula> Matriculas { get; set; } = new List<Matricula>();

    public virtual ICollection<OrdensServico> OrdensServicoAbertaPors { get; set; } = new List<OrdensServico>();

    public virtual OrdensServico? OrdensServicoAluno { get; set; }

    public virtual ICollection<OrdensServico> OrdensServicoCienciaProfessors { get; set; } = new List<OrdensServico>();

    public virtual ICollection<OrdensServico> OrdensServicoProfessorResponsavels { get; set; } = new List<OrdensServico>();

    public virtual ICollection<Presenca> Presencas { get; set; } = new List<Presenca>();

    public virtual ICollection<ProfessoresTurma> ProfessoresTurmas { get; set; } = new List<ProfessoresTurma>();

    public virtual TipoUsuario? TipoUsuarioNavigation { get; set; }

    public virtual Turma? Turma { get; set; }
}
