using System;
using System.Collections.Generic;

namespace AtlasTech_api.Models.Banco;

public partial class SessoesQrCode
{
    public Guid Id { get; set; }

    public int? AulaId { get; set; }

    public string Unidade { get; set; } = null!;

    public string Totem { get; set; } = null!;

    public string TokenHash { get; set; } = null!;

    public DateTimeOffset EmitidoEm { get; set; }

    public DateTimeOffset ExpiraEm { get; set; }

    public bool Revogado { get; set; }

    public virtual Aula? Aula { get; set; }

    public virtual ICollection<Presenca> Presencas { get; set; } = new List<Presenca>();
}
