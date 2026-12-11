using System;
using System.Collections.Generic;

namespace AtlasTech_api.Models.Banco;

public partial class ProfessoresTurma
{
    public int Id { get; set; }

    public int ProfessorId { get; set; }

    public int TurmaId { get; set; }

    public virtual Usuario Professor { get; set; } = null!;

    public virtual Turma Turma { get; set; } = null!;
}
