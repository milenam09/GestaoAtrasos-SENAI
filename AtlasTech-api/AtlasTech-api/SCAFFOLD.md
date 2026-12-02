# Scaffold — computador local

No Visual Studio, abra **Ferramentas → Gerenciador de Pacotes NuGet → Console do Gerenciador de Pacotes**. Pare a execução da API e execute:

```powershell
Scaffold-DbContext "Server=(localdb)\MSSQLLocalDB;Database=GestaoAtraso;Trusted_Connection=True;TrustServerCertificate=True;" Microsoft.EntityFrameworkCore.SqlServer -Project AtlasTech-api -StartupProject AtlasTech-api -OutputDir Models/Banco -Context BancoContext -Namespace AtlasTech_api.Models.Banco -NoOnConfiguring -Force -Args '--environment Development'
```

A conexão foi validada neste computador. Os arquivos são gerados em `Models/Banco`; o contexto ativo `GestaoAtrasoContext` e seus mapeamentos específicos ficam preservados. `-Force` permite atualizar apenas os arquivos desse scaffold.

No terminal PowerShell, dentro de `AtlasTech-api/AtlasTech-api`, o equivalente é:

```powershell
dotnet ef dbcontext scaffold "Server=(localdb)\MSSQLLocalDB;Database=GestaoAtraso;Trusted_Connection=True;TrustServerCertificate=True;" Microsoft.EntityFrameworkCore.SqlServer --output-dir Models/Banco --context BancoContext --namespace AtlasTech_api.Models.Banco --no-onconfiguring --force -- --environment Development
```

O `dotnet-ef` 10.0.0 está instalado globalmente neste computador. O scaffold lê o banco existente; não cria tabelas nem aplica scripts SQL.