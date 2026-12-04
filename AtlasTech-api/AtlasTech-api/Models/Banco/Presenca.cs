using System;
using System.Collections.Generic;

namespace AtlasTech_api.Models.Banco;

public partial class Presenca
{
    public int Id { get; set; }

    public int MatriculaId { get; set; }

    public int AulaId { get; set; }

    public Guid? SessaoQrCodeId { get; set; }

    public DateTimeOffset? ChegadaEm { get; set; }

    public TimeOnly HorarioPrevisto { get; set; }

    public int MinutosAtraso { get; set; }

    public string Tipo { get; set; } = null!;

    public string Liberacao { get; set; } = null!;

    public int? LiberadoPorId { get; set; }

    public DateTimeOffset? LiberadoEm { get; set; }

    public string Motivo { get; set; } = null!;

    public bool Justificada { get; set; }

    public int? OrdemServicoId { get; set; }

    public byte[] Versao { get; set; } = null!;

    public virtual Aula Aula { get; set; } = null!;

    public virtual ICollection<Documento> Documentos { get; set; } = new List<Documento>();

    public virtual Usuario? LiberadoPor { get; set; }

    public virtual Matricula Matricula { get; set; } = null!;

    public virtual OrdensServico? OrdemServico { get; set; }

    public virtual SessoesQrCode? SessaoQrCode { get; set; }
}
