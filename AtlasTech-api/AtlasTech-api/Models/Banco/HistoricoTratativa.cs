using System;
using System.Collections.Generic;

namespace AtlasTech_api.Models.Banco;

public partial class HistoricoTratativa
{
    public int Id { get; set; }

    public int OrdemServicoId { get; set; }

    public int AutorId { get; set; }

    public DateTimeOffset CriadoEm { get; set; }

    public string StatusAnterior { get; set; } = null!;

    public string StatusNovo { get; set; } = null!;

    public string RetornoCompartilhado { get; set; } = null!;

    public virtual Usuario Autor { get; set; } = null!;

    public virtual ICollection<Documento> Documentos { get; set; } = new List<Documento>();

    public virtual ICollection<NotasSigilosa> NotasSigilosas { get; set; } = new List<NotasSigilosa>();

    public virtual OrdensServico OrdemServico { get; set; } = null!;
}
