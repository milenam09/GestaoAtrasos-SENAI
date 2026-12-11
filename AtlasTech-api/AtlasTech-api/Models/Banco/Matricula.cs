using System;
using System.Collections.Generic;

namespace AtlasTech_api.Models.Banco;

public partial class Matricula
{
    public int Id { get; set; }

    public int AlunoId { get; set; }

    public int TurmaId { get; set; }

    public DateOnly Inicio { get; set; }

    public DateOnly? Fim { get; set; }

    public byte[] Versao { get; set; } = null!;

    public virtual Usuario Aluno { get; set; } = null!;

    public virtual ICollection<OrdensServico> OrdensServicos { get; set; } = new List<OrdensServico>();

    public virtual ICollection<Presenca> Presencas { get; set; } = new List<Presenca>();

    public virtual Turma Turma { get; set; } = null!;
}
