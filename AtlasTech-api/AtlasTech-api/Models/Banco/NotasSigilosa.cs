using System;
using System.Collections.Generic;

namespace AtlasTech_api.Models.Banco;

public partial class NotasSigilosa
{
    public int Id { get; set; }

    public int HistoricoTratativaId { get; set; }

    public string Conteudo { get; set; } = null!;

    public virtual HistoricoTratativa HistoricoTratativa { get; set; } = null!;
}
