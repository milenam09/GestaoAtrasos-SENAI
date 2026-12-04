using System;
using System.Collections.Generic;

namespace AtlasTech_api.Models.Banco;

public partial class ModelosEnsino
{
    public int Id { get; set; }

    public string Nome { get; set; } = null!;

    public int LimiteOcorrencias { get; set; }

    public int ToleranciaMinutos { get; set; }

    public byte[] Versao { get; set; } = null!;

    public virtual ICollection<Turma> Turmas { get; set; } = new List<Turma>();
}
