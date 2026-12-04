using System;
using System.Collections.Generic;

namespace AtlasTech_api.Models.Banco;

public partial class Documento
{
    public Guid Id { get; set; }

    public int PresencaId { get; set; }

    public int EnviadoPorId { get; set; }

    public int? HistoricoTratativaId { get; set; }

    public bool Sigiloso { get; set; }

    public string NomeOriginal { get; set; } = null!;

    public string ContentType { get; set; } = null!;

    public string Status { get; set; } = null!;

    public long Tamanho { get; set; }

    public DateTimeOffset EnviadoEm { get; set; }

    public int? AnalisadoPorId { get; set; }

    public DateTimeOffset? AnalisadoEm { get; set; }

    public byte[] Versao { get; set; } = null!;

    public virtual Usuario? AnalisadoPor { get; set; }

    public virtual Usuario EnviadoPor { get; set; } = null!;

    public virtual HistoricoTratativa? HistoricoTratativa { get; set; }

    public virtual Presenca Presenca { get; set; } = null!;
}
