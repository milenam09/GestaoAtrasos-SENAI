using System;
using System.Collections.Generic;

namespace AtlasTech_api.Models.Banco;

public partial class Turma
{
    public int IdTurma { get; set; }

    public int ModeloEnsinoId { get; set; }

    public string? Sala { get; set; }

    public int? Capacidade { get; set; }

    public string Curso { get; set; } = null!;

    public string Periodo { get; set; } = null!;

    public string Turno { get; set; } = null!;

    public string? Sigla { get; set; }

    public TimeOnly HorarioEntrada { get; set; }

    public int LimiteAtrasosConsecutivos { get; set; }

    public virtual ICollection<Aula> Aulas { get; set; } = new List<Aula>();

    public virtual ICollection<Matricula> Matriculas { get; set; } = new List<Matricula>();

    public virtual ModelosEnsino ModeloEnsino { get; set; } = null!;

    public virtual ICollection<ProfessoresTurma> ProfessoresTurmas { get; set; } = new List<ProfessoresTurma>();

    public virtual ICollection<Usuario> Usuarios { get; set; } = new List<Usuario>();
}
