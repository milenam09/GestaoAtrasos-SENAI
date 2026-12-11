using System;
using System.Collections.Generic;

namespace AtlasTech_api.Models.Banco;

public partial class Aula
{
    public int Id { get; set; }

    public int TurmaId { get; set; }

    public DateOnly Data { get; set; }

    public TimeOnly Inicio { get; set; }

    public TimeOnly Fim { get; set; }

    public bool Cancelada { get; set; }

    public bool FrequenciaFechada { get; set; }

    public byte[] Versao { get; set; } = null!;

    public virtual ICollection<Presenca> Presencas { get; set; } = new List<Presenca>();

    public virtual ICollection<SessoesQrCode> SessoesQrCodes { get; set; } = new List<SessoesQrCode>();

    public virtual Turma Turma { get; set; } = null!;
}
