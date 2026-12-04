using System.Diagnostics;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text;
using System.Text.Json;
using AtlasTech_api.Domain;
using AtlasTech_api.Models;
using AtlasTech_api.Services;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.FileProviders;

namespace AtlasTech.Integration;
public class Relogio : TimeProvider
{
    public DateTimeOffset Agora { get; set; }

    public override DateTimeOffset GetUtcNow() => Agora;
    public void Dia(int dia, int hora = 8, int minuto = 1) => Agora = new DateTimeOffset(2026, 11, dia, hora, minuto, 0, TimeSpan.FromHours(-3));
}

public class Ambiente(string root) : IWebHostEnvironment
{
    public string ApplicationName { get; set; } = "AtlasTech-api";
    public IFileProvider WebRootFileProvider { get; set; } = new NullFileProvider();
    public string WebRootPath { get; set; } = root;
    public string EnvironmentName { get; set; } = "Development";
    public string ContentRootPath { get; set; } = root;
    public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
}

public static class Runner
{
    static string conn = "";
    static Relogio clock = new();
    static IConfiguration config = null!;
    static string arquivos = "";
    static int checks;
    static GestaoAtrasoContext Db() => new(new DbContextOptionsBuilder<GestaoAtrasoContext>().UseSqlServer(conn).Options);
    static ClaimsPrincipal User(int id, string role) => new(new ClaimsIdentity(new[] { new Claim(ClaimTypes.NameIdentifier, id.ToString()), new Claim(ClaimTypes.Role, role) }, "teste"));
    static async Task<T> Servico<T>(Func<GestaoAtrasoContext, AcessoService, Task<T>> f)
    {
        await using var db = Db();
        return await f(db, new AcessoService(db));
    }

    static ChegadaService Chegada(GestaoAtrasoContext d, AcessoService a) => new(d, a, new RecorrenciaService(d, clock), clock, config);
    static void Check(bool condition, string name)
    {
        if (!condition)
            throw new Exception("FALHOU: " + name);
        checks++;
        Console.WriteLine("OK " + name);
    }

    static async Task Falha(int status, Func<Task> f, string nome)
    {
        try
        {
            await f();
            throw new Exception("Não houve rejeição: " + nome);
        }
        catch (RegraException e)
        {
            Check(e.Status == status, nome);
        }
    }

    static async Task<string> Qr(int aula) => await Servico(async (d, a) => JsonSerializer.Serialize(await Chegada(d, a).Emitir(User(1, Perfis.Admin), aula, "Teste")));
    static async Task<string> Token(int aula)
    {
        using var json = JsonDocument.Parse(await Qr(aula));
        return json.RootElement.GetProperty("token").GetString()!;
    }

    static async Task<Presenca> Chegar(int aluno, int aula, string? token = null)
    {
        token ??= await Token(aula);
        return await Servico((d, a) => Chegada(d, a).Registrar(User(aluno, Perfis.Aluno), token, "Transporte"));
    }

    static async Task<int> Aula(int turma, int dia)
    {
        return await Servico(async (d, a) =>
        {
            var aula = new Aula
            {
                TurmaId = turma,
                Data = new DateOnly(2026, 11, dia),
                Inicio = new TimeOnly(8, 0),
                Fim = new TimeOnly(12, 0)
            };
            d.Aulas.Add(aula);
            await d.SaveChangesAsync();
            return aula.Id;
        });
    }

    static async Task<HttpResponseMessage> Http(HttpClient client, HttpMethod metodo, string path, object? body = null, string? token = null)
    {
        using var req = new HttpRequestMessage(metodo, path);
        if (token != null)
            req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        if (body != null)
            req.Content = JsonContent.Create(body);
        return await client.SendAsync(req);
    }

    static async Task<string> Login(HttpClient client, string email, string senha)
    {
        using var r = await Http(client, HttpMethod.Post, "/api/Login", new { email, senha });
        var text = await r.Content.ReadAsStringAsync();
        if (!r.IsSuccessStatusCode)
            throw new Exception("Login falhou: " + text);
        using var json = JsonDocument.Parse(text);
        return json.RootElement.GetProperty("token").GetString()!;
    }

    public static async Task Main(string[] args)
    {
        var name = "AtlasTech_Test_" + Guid.NewGuid().ToString("N");
        conn = $"Server=(localdb)\\MSSQLLocalDB;Database={name};Trusted_Connection=True;TrustServerCertificate=True;Encrypt=False;";
        arquivos = Path.Combine(Path.GetTempPath(), name);
        Directory.CreateDirectory(arquivos);
        var key = Convert.ToBase64String(System.Security.Cryptography.RandomNumberGenerator.GetBytes(64));
        config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?> { { "Jwt:Key", key }, { "Documentos:Diretorio", arquivos } }).Build();
        Process? server = null;
        try
        {
            await using (var db = Db())
            {
                var completo = await File.ReadAllTextAsync(Path.Combine(Environment.CurrentDirectory, "Banco de Dados", "CriarBancoCompleto.sql"));
                completo = completo.Replace("[GestaoAtraso]", $"[{name}]").Replace("N'GestaoAtraso'", $"N'{name}'");
                await using (var master = new Microsoft.Data.SqlClient.SqlConnection(conn.Replace($"Database={name}", "Database=master")))
                {
                    await master.OpenAsync();
                    foreach (var batch in System.Text.RegularExpressions.Regex.Split(completo, @"(?m)^GO\s*$"))
                    {
                        if (string.IsNullOrWhiteSpace(batch)) continue;
                        await using var cmd = master.CreateCommand();
                        cmd.CommandText = batch;
                        await cmd.ExecuteNonQueryAsync();
                    }
                }
                Check(true, "Script SQL completo aplicado em banco isolado");
                Check(await db.TipoUsuarios.CountAsync()==5&&await db.ModelosEnsino.CountAsync()==2&&await db.Usuarios.CountAsync()==0,"SQL completo inclui perfis e modelos sem contas ou senhas padrão");
                try {var guarda=System.Text.RegularExpressions.Regex.Split(completo,@"(?m)^GO\s*$").Single(batch=>batch.Contains("IF DB_ID"));await db.Database.ExecuteSqlRawAsync(guarda);throw new Exception("SQL não bloqueou banco existente.");}catch(Microsoft.Data.SqlClient.SqlException e) when(e.Number==50010){Check(true,"SQL completo bloqueia banco existente antes de alterar tabelas");}
                var roles = new[]
                {
                    Perfis.Admin,
                    Perfis.Aluno,
                    Perfis.Professor,
                    Perfis.Aqv,
                    Perfis.Coordenacao
                };
                foreach (var r in roles)
                    if(!await db.TipoUsuarios.AnyAsync(t=>t.NomeTipo==r))db.TipoUsuarios.Add(new TipoUsuario { NomeTipo = r });
                if(!await db.ModelosEnsino.AnyAsync())db.ModelosEnsino.AddRange(new ModeloEnsino { Nome = "Comunidade" }, new ModeloEnsino { Nome = "SEDUC" });
                await db.SaveChangesAsync();
                var perfis = await db.TipoUsuarios.ToDictionaryAsync(t => t.NomeTipo, t => t.IdTipoUsuario);
                var nomes = new[]
                {
                    ("admin", Perfis.Admin),
                    ("aluno", Perfis.Aluno),
                    ("professor", Perfis.Professor),
                    ("aqv", Perfis.Aqv),
                    ("outro", Perfis.Aluno),
                    ("docente2", Perfis.Professor),
                    ("coord", Perfis.Coordenacao)
                };
                foreach (var(n, p)in nomes)
                    db.Usuarios.Add(new Usuario { Nome = n, Email = n + "@teste.invalid", Senha = SenhaService.GerarHash("TesteForte!2026"), TipoUsuario = perfis[p] });
                await db.SaveChangesAsync();
                db.Turmas.AddRange(new Turma { Curso = "DS", Sigla = "C1", Periodo = "2026", Turno = "Manhã", HorarioEntrada = new TimeOnly(8, 0), LimiteAtrasosConsecutivos = 3, ModeloEnsinoId = 1 }, new Turma { Curso = "DS", Sigla = "S1", Periodo = "2026", Turno = "Manhã", HorarioEntrada = new TimeOnly(8, 0), LimiteAtrasosConsecutivos = 3, ModeloEnsinoId = 2 });
                await db.SaveChangesAsync();
                db.Matriculas.AddRange(new Matricula { AlunoId = 2, TurmaId = 1, Inicio = new DateOnly(2026, 1, 1) }, new Matricula { AlunoId = 5, TurmaId = 2, Inicio = new DateOnly(2026, 1, 1) });
                db.ProfessoresTurmas.AddRange(new ProfessorTurma { ProfessorId = 3, TurmaId = 1 }, new ProfessorTurma { ProfessorId = 6, TurmaId = 2 });
                await db.SaveChangesAsync();
            }

            await Servico(async(d,a)=>{await d.Database.ExecuteSqlRawAsync("ALTER TABLE dbo.SessoesQrCode DROP CONSTRAINT FK_SessoesQrCode_Aulas_AulaId; DROP INDEX IX_SessoesQrCode_AulaId ON dbo.SessoesQrCode; ALTER TABLE dbo.SessoesQrCode ALTER COLUMN AulaId int NOT NULL; ALTER TABLE dbo.SessoesQrCode ADD CONSTRAINT FK_SessoesQrCode_Aulas_AulaId FOREIGN KEY(AulaId) REFERENCES dbo.Aulas(Id); CREATE INDEX IX_SessoesQrCode_AulaId ON dbo.SessoesQrCode(AulaId);");var migracao=await File.ReadAllTextAsync(Path.Combine(Environment.CurrentDirectory,"Banco de Dados","AtualizarQrGeral.sql"));for(var vez=0;vez<2;vez++)foreach(var batch in System.Text.RegularExpressions.Regex.Split(migracao,@"(?m)^GO\s*$"))if(!string.IsNullOrWhiteSpace(batch))await d.Database.ExecuteSqlRawAsync(batch);return 0;});
            Check(true,"Migração do QR geral converte banco anterior e pode ser reaplicada");
            var a1 = await Aula(1, 1);
            clock.Dia(1);
            var token = await Token(a1);
            await Falha(400, () => Servico(async (d, a) =>
            {
                await Chegada(d, a).Registrar(User(2, Perfis.Aluno), token + "x", "");
                return 0;
            }), "QR adulterado rejeitado");
            clock.Agora = clock.Agora.AddSeconds(31);
            await Falha(410, () => Servico(async (d, a) =>
            {
                await Chegada(d, a).Registrar(User(2, Perfis.Aluno), token, "");
                return 0;
            }), "QR expirado rejeitado");
            token = await Token(a1);
            var revogado = token;
            token = await Token(a1);
            await Falha(410, () => Servico(async (d, a) =>
            {
                await Chegada(d, a).Registrar(User(2, Perfis.Aluno), revogado, "");
                return 0;
            }), "QR anterior revogado");
            await Falha(403, () => Servico(async (d, a) =>
            {
                await Chegada(d, a).Registrar(User(5, Perfis.Aluno), token, "");
                return 0;
            }), "Aluno de outra turma rejeitado");
            var p1 = await Chegar(2, a1, token);
            Check(p1.Tipo == "Atraso" && p1.MinutosAtraso > 0, "Chegada após início contabiliza atraso sem tolerância");
            var repetido = await Chegar(2, a1, token);
            Check(repetido.Id == p1.Id, "Reutilização pelo aluno é idempotente");
            clock.Dia(2, 7, 59);
            var a2 = await Aula(1, 2);
            var pontual = await Chegar(2, a2);
            Check(pontual.Tipo == "Pontual", "Presença pontual registrada");
            clock.Dia(3, 13);
            var a3 = await Aula(1, 3);
            await Servico(async (d, a) =>
            {
                await Chegada(d, a).FecharFrequencia(User(3, Perfis.Professor), a3);
                return 0;
            });
            Check(await Servico((d, a) => new RecorrenciaService(d, clock).Pontos(2).CountAsync()) == 2, "Falta e atraso somam pontos apesar da presença pontual intermediária");
            clock.Dia(4);
            var a4 = await Aula(1, 4);
            token = await Token(a4);
            var concorrentes = await Task.WhenAll(Chegar(2, a4, token), Chegar(2, a4, token));
            Check(concorrentes[0].Id == concorrentes[1].Id, "Chegadas simultâneas não duplicam frequência");
            var osId = await Servico(async (d, a) =>
            {
                Check(await d.OrdensServico.CountAsync() == 1, "Uma única OS no terceiro ponto acumulado");
                return await d.OrdensServico.Select(o => o.Id).SingleAsync();
            });
            clock.Dia(5, 13);
            var a5 = await Aula(1, 5);
            await Servico(async (d, a) =>
            {
                await Chegada(d, a).FecharFrequencia(User(3, Perfis.Professor), a5);
                return 0;
            });
            Check(await Servico((d, a) => d.OrdensServico.CountAsync()) == 1, "Novo ponto alimenta a mesma OS aberta");
            Guid docId = await Servico(async (d, a) =>
            {
                var bytes = Encoding.ASCII.GetBytes("%PDF-1.4\nTeste de justificativa");
                var file = new FormFile(new MemoryStream(bytes), 0, bytes.Length, "arquivo", "atestado.pdf");
                var s = new DocumentoService(d, a, clock, config, new Ambiente(arquivos));
                var doc = await s.Enviar(User(2, Perfis.Aluno), p1.Id, file, null);
                await s.Analisar(User(4, Perfis.Aqv), doc.Id, true, doc.Versao);
                return doc.Id;
            });
            Check(await Servico((d, a) => new RecorrenciaService(d, clock).Pontos(2).CountAsync()) == 3, "Aprovação de justificativa desconta exatamente um ponto");
            await Falha(403, () => Servico(async (d, a) =>
            {
                await new DocumentoService(d, a, clock, config, new Ambiente(arquivos)).Baixar(User(3, Perfis.Professor), docId);
                return 0;
            }), "Professor não baixa atestado privado do aluno");
            for (int dia = 1; dia <= 3; dia++)
            {
                clock.Dia(dia);
                var aula = await Aula(2, dia);
                await Chegar(5, aula);
            }

            Check(await Servico((d, a) => d.OrdensServico.CountAsync(o => o.AlunoId == 5)) == 1, "SEDUC aplica o mesmo limite de três pontos");
            await Servico(async (d, a) =>
            {
                var o = await d.OrdensServico.FindAsync(osId);
                await new AtendimentoService(d, a, clock).Atender(User(4, Perfis.Aqv), osId, "Em atendimento", "Atendimento iniciado", "NOTA-RESTRITA-TESTE", o!.Versao);
                return 0;
            });
            await Falha(409, () => Servico(async (d, a) =>
            {
                var o = await d.OrdensServico.FindAsync(osId);
                await new AtendimentoService(d, a, clock).Atender(User(4, Perfis.Aqv), osId, "Aberta", "", "", o!.Versao);
                return 0;
            }), "Transição de status inválida rejeitada");
            await Servico(async (d, a) =>
            {
                var o = await d.OrdensServico.FindAsync(osId);
                await new AtendimentoService(d, a, clock).Atender(User(4, Perfis.Aqv), osId, "Concluída", "Orientações realizadas; acompanhamento concluído.", null, o!.Versao);
                return 0;
            });
            Guid sigilosoId = await Servico(async (d, a) =>
            {
                var h = await d.HistoricoTratativas.Where(h => h.OrdemServicoId == osId && h.StatusNovo == "Em atendimento").SingleAsync();
                var bytes = Encoding.ASCII.GetBytes("%PDF-1.4\nAnexo restrito");
                var doc = await new DocumentoService(d, a, clock, config, new Ambiente(arquivos)).Enviar(User(4, Perfis.Aqv), p1.Id, new FormFile(new MemoryStream(bytes), 0, bytes.Length, "arquivo", "restrito.pdf"), h.Id);
                return doc.Id;
            });
            await Falha(403, () => Servico(async (d, a) =>
            {
                await new DocumentoService(d, a, clock, config, new Ambiente(arquivos)).Baixar(User(2, Perfis.Aluno), sigilosoId);
                return 0;
            }), "Aluno não acessa anexo sigiloso da própria OS");
            await Falha(403, () => Servico(async (d, a) =>
            {
                await new DocumentoService(d, a, clock, config, new Ambiente(arquivos)).Baixar(User(3, Perfis.Professor), sigilosoId);
                return 0;
            }), "Professor não acessa anexo sigiloso");
            await Servico(async (d, a) =>
            {
                var(_, bytes) = await new DocumentoService(d, a, clock, config, new Ambiente(arquivos)).Baixar(User(7, Perfis.Coordenacao), sigilosoId);
                Check(bytes.Length > 0, "Coordenação baixa anexo sigiloso autorizado");
                return 0;
            });
            for (int dia = 6; dia <= 8; dia++)
            {
                clock.Dia(dia);
                await Chegar(2, await Aula(1, dia));
                if (dia == 6)
                    Check(await Servico((d, a) => d.OrdensServico.CountAsync(o => o.AlunoId == 2)) == 1, "OS encerrada não reabre pelos mesmos pontos geradores");
            }

            Check(await Servico((d, a) => d.OrdensServico.CountAsync(o => o.AlunoId == 2)) == 2, "Três novos pontos iniciam uma nova OS após encerramento");
            var horarioAnterior = clock.Agora;
            clock.Dia(9,7,59);
            var geralAula1=await Aula(1,9);var geralAula2=await Aula(2,9);
            async Task<string> Geral() => await Servico(async(d,a)=>{using var json=JsonDocument.Parse(JsonSerializer.Serialize(await Chegada(d,a).EmitirGeral(User(1,Perfis.Admin))));return json.RootElement.GetProperty("token").GetString()!;});
            var geral = await Geral();
            var validadeGeral=await Servico((d,a)=>d.SessoesQrCode.Where(s=>s.AulaId==null&&!s.Revogado).Select(s=>new{s.EmitidoEm,s.ExpiraEm}).SingleAsync());
            Check(geral.Length<=64,"QR geral usa token compacto mantendo aleatoriedade de 256 bits");
            Check(validadeGeral.ExpiraEm-validadeGeral.EmitidoEm==TimeSpan.FromMinutes(15),"QR geral tem validade de quinze minutos");
            var geralAluno1=await Chegar(2,geralAula1,geral);
            var geralAluno2=await Chegar(5,geralAula2,geral);
            Check(geralAluno1.AulaId==geralAula1&&geralAluno2.AulaId==geralAula2&&geralAluno1.SessaoQrCodeId==geralAluno2.SessaoQrCodeId,"Mesmo QR geral resolve aulas diferentes pela matrícula autenticada");
            Check((await Chegar(2,geralAula1,geral)).Id==geralAluno1.Id,"QR geral é idempotente por matrícula e aula");
            await Falha(400,()=>Chegar(2,geralAula1,geral+"x"),"QR geral adulterado é rejeitado");
            await Falha(409,()=>Chegar(3,geralAula1,geral),"QR geral não permite registro sem matrícula e aula vigentes");
            var geralRevogado=geral;geral=await Geral();
            await Falha(410,()=>Chegar(2,geralAula1,geralRevogado),"Novo QR geral revoga o anterior");
            clock.Agora=clock.Agora.AddMinutes(15);
            await Falha(410,()=>Chegar(2,geralAula1,geral),"QR geral é recusado após quinze minutos");
            clock.Dia(9,6,30);geral=await Geral();
            await Falha(409,()=>Chegar(2,geralAula1,geral),"QR geral respeita a janela de entrada da aula");
            await Falha(403,()=>Servico((d,a)=>Chegada(d,a).EmitirGeral(User(3,Perfis.Professor))),"Professor não emite QR geral");
            await Servico(async(d,a)=>{await d.Presencas.Where(p=>p.AulaId==geralAula1||p.AulaId==geralAula2).ExecuteDeleteAsync();await d.Aulas.Where(a=>a.Id==geralAula1||a.Id==geralAula2).ExecuteDeleteAsync();return 0;});
            clock.Agora=horarioAnterior;
            var apiDll = Path.GetFullPath(args[0]);
            var psi = new ProcessStartInfo("dotnet")
            {
                WorkingDirectory = Path.GetDirectoryName(apiDll)!,
                UseShellExecute = false,
                CreateNoWindow = true,
                RedirectStandardOutput = true,
                RedirectStandardError = true
            };
            psi.ArgumentList.Add(apiDll);
            psi.ArgumentList.Add("--urls");
            psi.ArgumentList.Add("http://127.0.0.1:5297");
            psi.Environment["ASPNETCORE_ENVIRONMENT"] = "Development";
            psi.Environment["ConnectionStrings__ConexaoBanco"] = conn;
            psi.Environment["Jwt__Key"] = key;
            psi.Environment["Jwt__Issuer"] = "Teste";
            psi.Environment["Jwt__Audience"] = "Teste";
            psi.Environment["Jwt__ExpirationMinutes"] = "30";
            psi.Environment["Documentos__Diretorio"] = arquivos;
            var logs = new StringBuilder();
            server = Process.Start(psi)!;
            server.OutputDataReceived += (_, e) =>
            {
                if (e.Data != null)
                    lock (logs)
                        logs.AppendLine(e.Data);
            };
            server.ErrorDataReceived += (_, e) =>
            {
                if (e.Data != null)
                    lock (logs)
                        logs.AppendLine(e.Data);
            };
            server.BeginOutputReadLine();
            server.BeginErrorReadLine();
            using var http = new HttpClient
            {
                BaseAddress = new Uri("http://127.0.0.1:5297"),
                Timeout = TimeSpan.FromSeconds(15)
            };
            bool ready = false;
            for (int i = 0; i < 30; i++)
            {
                try
                {
                    using var r = await http.GetAsync("/api/sessao");
                    ready = true;
                    break;
                }
                catch
                {
                    await Task.Delay(250);
                }
            }

            if (!ready)
                throw new Exception("API não iniciou: " + logs);
            using (var anon = await http.GetAsync("/api/dashboard?inicio=2026-11-01&fim=2026-11-30"))
                Check(anon.StatusCode == HttpStatusCode.Unauthorized, "Dashboard exige autenticação");
            using (var anon = await http.GetAsync("/api/relatorios?inicio=2026-11-01&fim=2026-11-30"))
                Check(anon.StatusCode == HttpStatusCode.Unauthorized, "Relatórios exigem autenticação");
            var alunoToken = await Login(http, "aluno@teste.invalid", "TesteForte!2026");
            var profToken = await Login(http, "professor@teste.invalid", "TesteForte!2026");
            var aqvToken = await Login(http, "aqv@teste.invalid", "TesteForte!2026");
            using (var r = await Http(http, HttpMethod.Get, "/api/Usuario", token: alunoToken))
                Check(r.StatusCode == HttpStatusCode.Forbidden, "Aluno não lista usuários");
            using (var r = await Http(http, HttpMethod.Put, "/api/Usuario/2", new { nome = "Inválido", email = "aluno@teste.invalid", tipoUsuario = 1, senha = "Tentativa!123" }, alunoToken))
                Check(r.StatusCode == HttpStatusCode.Forbidden, "Aluno não altera perfil nem senha de terceiros");
            using (var r = await Http(http, HttpMethod.Get, "/api/presencas", token: profToken))
            {
                var text = await r.Content.ReadAsStringAsync();
                Check(r.IsSuccessStatusCode && !text.Contains("outro") && text.Contains("aluno"), "Professor consulta apenas a própria turma");
            }

            using (var r = await Http(http, HttpMethod.Get, $"/api/ordens-servico/{osId}", token: profToken))
            {
                var text = await r.Content.ReadAsStringAsync();
                Check(r.IsSuccessStatusCode && !text.Contains("NOTA-RESTRITA") && text.Contains("acompanhamento"), "Professor recebe parecer final sem nota sigilosa");
            }

            using (var r = await Http(http, HttpMethod.Get, $"/api/ordens-servico/{osId}", token: aqvToken))
            {
                var text = await r.Content.ReadAsStringAsync();
                Check(r.IsSuccessStatusCode && text.Contains("NOTA-RESTRITA"), "AQV acessa nota sigilosa");
            }

            using (var r = await Http(http, HttpMethod.Post, $"/api/ordens-servico/{osId}/ciencia", new { }, profToken))
                Check(r.StatusCode == HttpStatusCode.NoContent, "Professor registra ciência formal do desfecho");
            using (var r = await Http(http, HttpMethod.Get, "/api/dashboard?inicio=2026-11-01&fim=2026-11-30", token: profToken))
            {
                var text = await r.Content.ReadAsStringAsync();
                Check(r.IsSuccessStatusCode && !text.Contains("outro"), "Indicadores agregados respeitam turma do professor: " + (r.IsSuccessStatusCode ? "OK" : text));
            }

            using (var r = await Http(http, HttpMethod.Get, "/api/pontos/2", token: alunoToken))
            {
                var text = await r.Content.ReadAsStringAsync();
                Check(r.IsSuccessStatusCode && text.Contains("ativos"), "Aluno consulta contador real acumulado");
            }

            using (var r = await Http(http, HttpMethod.Get, "/api/aulas?data=2026-11-01", token: profToken))
                Check(r.IsSuccessStatusCode, "Agenda respeita autorização por turma");
            using (var r = await Http(http, HttpMethod.Get, "/api/documentos", token: profToken))
            {
                var text = await r.Content.ReadAsStringAsync();
                Check(r.IsSuccessStatusCode && !text.Contains("restrito.pdf") && !text.Contains("atestado.pdf"), "Lista do professor não expõe metadados de documentos privados");
            }

            using(var r=await Http(http,HttpMethod.Get,"/api/aluno/resumo",token:alunoToken)){var text=await r.Content.ReadAsStringAsync();Check(r.IsSuccessStatusCode&&text.Contains("pontosAtivos")&&text.Contains("documentosEnviadosMes"),"Painel do aluno fornece indicadores reais para as telas Figma");}
            using(var r=await Http(http,HttpMethod.Get,"/api/aluno/resumo",token:profToken))Check(r.StatusCode==HttpStatusCode.Forbidden,"Painel pessoal do aluno recusa outros perfis");
            using(var r=await Http(http,HttpMethod.Put,$"/api/presencas/{p1.Id}/motivo",new{motivo="Transporte público: atraso informado após leitura do QR."},alunoToken))Check(r.StatusCode==HttpStatusCode.NoContent,"Formulário salva motivo sem alterar chegada autenticada");
            var outraPresenca=await Servico((d,a)=>d.Presencas.Where(p=>d.Matriculas.Any(m=>m.Id==p.MatriculaId&&m.AlunoId==5)).Select(p=>p.Id).FirstAsync());
            using(var r=await Http(http,HttpMethod.Put,$"/api/presencas/{outraPresenca}/motivo",new{motivo="Tentativa inválida"},alunoToken))Check(r.StatusCode==HttpStatusCode.NotFound,"Aluno não altera motivo de registro de outra pessoa");
            using(var r=await Http(http,HttpMethod.Get,"/api/professor/inicio",token:profToken)){var body=await r.Content.ReadAsStringAsync();using var json=JsonDocument.Parse(body);Check(r.IsSuccessStatusCode&&json.RootElement.GetProperty("totalAlunos").GetInt32()==1&&!body.Contains("outro"),"Início do professor agrega apenas os próprios alunos");}
            using(var r=await Http(http,HttpMethod.Get,"/api/professor/turmas",token:profToken)){var body=await r.Content.ReadAsStringAsync();Check(r.IsSuccessStatusCode&&body.Contains("C1")&&!body.Contains("S1"),"Minhas turmas não exibe turma de outro professor");}
            using(var r=await Http(http,HttpMethod.Get,"/api/professor/alunos?ordem=frequencia",token:profToken)){var body=await r.Content.ReadAsStringAsync();Check(r.IsSuccessStatusCode&&body.Contains("aluno")&&!body.Contains("outro"),"Lista e frequência dos alunos respeitam o vínculo docente");}
            using(var r=await Http(http,HttpMethod.Post,"/api/ordens-servico",new{matriculaId=1,motivo="Tentativa de criação pelo professor"},profToken))Check(r.StatusCode==HttpStatusCode.Forbidden,"Professor não cria acolhimento pela API");
            using(var r=await Http(http,HttpMethod.Get,"/api/professor/alunos?dias=30&ordem=melhores",token:profToken)){var body=await r.Content.ReadAsStringAsync();Check(r.IsSuccessStatusCode&&!body.Contains("outro"),"Ranking do professor com período preserva escopo docente");}
            using(var r=await Http(http,HttpMethod.Get,"/api/professor/acolhimentos?prioridade=Inexistente",token:profToken)){using var json=JsonDocument.Parse(await r.Content.ReadAsStringAsync());Check(r.IsSuccessStatusCode&&json.RootElement.GetProperty("total").GetInt32()==0,"Filtro de prioridade do professor é aplicado no servidor");}
            using(var r=await Http(http,HttpMethod.Get,"/api/professor/alunos?turmaId=2",token:profToken)){var body=await r.Content.ReadAsStringAsync();using var json=JsonDocument.Parse(body);Check(r.IsSuccessStatusCode&&json.RootElement.GetProperty("total").GetInt32()==0,"Filtro por turma alheia não permite contornar isolamento");}
            using(var r=await Http(http,HttpMethod.Get,"/api/professor/acolhimentos",token:profToken)){var body=await r.Content.ReadAsStringAsync();Check(r.IsSuccessStatusCode&&!body.Contains("outro"),"Fila de acolhimentos preserva escopo e sigilo");}
            using(var r=await Http(http,HttpMethod.Get,"/api/professor/relatorios?inicio=2026-11-01&fim=2026-11-30",token:profToken)){var body=await r.Content.ReadAsStringAsync();using var json=JsonDocument.Parse(body);Check(r.IsSuccessStatusCode&&json.RootElement.GetProperty("total").GetInt32()==7,"Relatório do professor conta sete ocorrências sem somar as da outra turma");}
            using(var r=await Http(http,HttpMethod.Get,"/api/professor/inicio",token:alunoToken))Check(r.StatusCode==HttpStatusCode.Forbidden,"Aluno não acessa as consultas exclusivas de Professor");
            using(var r=await Http(http,HttpMethod.Get,"/api/gestao/inicio",token:profToken))Check(r.StatusCode==HttpStatusCode.Forbidden,"Professor não acessa painel de gestão");
            using(var r=await Http(http,HttpMethod.Get,"/api/gestao/turmas",token:alunoToken))Check(r.StatusCode==HttpStatusCode.Forbidden,"Aluno não acessa turmas de gestão");
            using(var r=await Http(http,HttpMethod.Get,"/api/gestao/turmas",token:aqvToken)){var text=await r.Content.ReadAsStringAsync();Check(r.IsSuccessStatusCode&&text.Contains("C1")&&text.Contains("S1"),"Gestão consulta turmas dos dois modelos de ensino");}
            using(var r=await Http(http,HttpMethod.Post,"/api/qrcode/geral",new{},profToken))Check(r.StatusCode==HttpStatusCode.Forbidden,"API de QR geral rejeita professor");
            using(var r=await Http(http,HttpMethod.Post,"/api/qrcode/geral",new{},alunoToken))Check(r.StatusCode==HttpStatusCode.Forbidden,"API de QR geral rejeita aluno");
            using(var r=await Http(http,HttpMethod.Post,"/api/qrcode/geral",new{},aqvToken)){using var json=JsonDocument.Parse(await r.Content.ReadAsStringAsync());Check(r.IsSuccessStatusCode&&json.RootElement.GetProperty("codigo").GetString()!.Length==8&&json.RootElement.TryGetProperty("token",out _),"Gestão emite QR geral real sem selecionar aula");}
            using(var r=await Http(http,HttpMethod.Get,"/api/gestao/resumo",token:aqvToken))
            {using var json=JsonDocument.Parse(await r.Content.ReadAsStringAsync());Check(r.IsSuccessStatusCode&&json.RootElement.GetProperty("totalAlunos").GetInt32()>0&&json.RootElement.TryGetProperty("ranking",out _),"Resumo gestor fornece alunos, turmas e ranking reais");}
            using(var r=await Http(http,HttpMethod.Get,"/api/gestao/resumo",token:profToken))Check(r.StatusCode==HttpStatusCode.Forbidden,"Resumo gestor mantém restrição por perfil");
            foreach(var ordemRanking in new[]{"melhores","frequencia","nome","nome-desc"})
            {using var r=await Http(http,HttpMethod.Get,"/api/gestao/alunos?dias=30&ordem="+ordemRanking,token:aqvToken);using var json=JsonDocument.Parse(await r.Content.ReadAsStringAsync());var alunos=json.RootElement.GetProperty("items").EnumerateArray().ToArray();Check(r.IsSuccessStatusCode&&alunos.Length>0,"Ranking consulta período e ordenação "+ordemRanking);if(ordemRanking is "melhores" or "frequencia"){var taxas=alunos.Where(a=>a.GetProperty("totalRegistros").GetInt32()>0).Select(a=>(double)a.GetProperty("presencas").GetInt32()/a.GetProperty("totalRegistros").GetInt32()).ToArray();Check(taxas.SequenceEqual(ordemRanking=="melhores"?taxas.OrderByDescending(x=>x):taxas.OrderBy(x=>x)),"Ranking ordena pela frequência calculada no SQL");}}
            using(var r=await Http(http,HttpMethod.Get,"/api/gestao/alunos?dias=0",token:aqvToken))Check(r.StatusCode==HttpStatusCode.BadRequest,"Ranking rejeita período inválido");
            foreach(var endpoint in new[]{"inicio","alunos","ordens","relatorios?inicio=2026-11-01&fim=2026-11-30"})
            {using var r=await Http(http,HttpMethod.Get,"/api/gestao/"+endpoint,token:aqvToken);var text=await r.Content.ReadAsStringAsync();Check(r.IsSuccessStatusCode&&!text.Contains("NOTA-RESTRITA"),"Painel gestão "+endpoint+" responde sem incluir notas privadas nos agregados");}
            var novaTurma=new{curso="Curso de integração",sigla="GEST",periodo="2º semestre de 2026",turno="Noturno",modeloEnsinoId=1,sala="Laboratório 04",capacidade=24,inicio="2026-12-07",fim="2026-12-14",horarios=new[]{new{dia=1,inicio="18:30:00",fim="22:00:00"},new{dia=1,inicio="18:30:00",fim="22:00:00"}}};
            using(var r=await Http(http,HttpMethod.Post,"/api/gestao/turmas",novaTurma,profToken))Check(r.StatusCode==HttpStatusCode.Forbidden,"Professor não pode cadastrar turma pela nova tela");
            int turmaGestao;
            using(var r=await Http(http,HttpMethod.Post,"/api/gestao/turmas",novaTurma,aqvToken)){var text=await r.Content.ReadAsStringAsync();Check(r.IsSuccessStatusCode,"Gestão salva turma e agenda: "+(r.IsSuccessStatusCode?"OK":text));using var json=JsonDocument.Parse(text);turmaGestao=json.RootElement.GetProperty("id").GetInt32();}
            await using(var d=Db()){var t=await d.Turmas.FindAsync(turmaGestao);Check(t!.Sala=="Laboratório 04"&&t.Capacidade==24&&await d.Aulas.CountAsync(a=>a.TurmaId==turmaGestao)==2,"Agenda semanal não duplica aulas e salva sala/capacidade");}
            var antesTurmas=await Servico((d,a)=>d.Turmas.CountAsync());
            using(var r=await Http(http,HttpMethod.Post,"/api/gestao/turmas",new{curso="Inválido",sigla="INV",periodo="Teste",turno="Noturno",modeloEnsinoId=1,inicio="2026-12-07",fim="2026-12-14",horarios=new[]{new{dia=1,inicio="22:00:00",fim="18:30:00"}}},aqvToken))Check(r.StatusCode==HttpStatusCode.BadRequest&&await Servico((d,a)=>d.Turmas.CountAsync())==antesTurmas,"Horário inválido é recusado sem criar turma parcial");
            var matNova=await Servico(async(d,a)=>{var tipoAlunoGestor=await d.TipoUsuarios.Where(t=>t.NomeTipo==Perfis.Aluno).Select(t=>t.IdTipoUsuario).SingleAsync();var u=new Usuario{Nome="Aluno OS Gestor",Email="gestao.aluno@teste.invalid",Senha=SenhaService.GerarHash("TesteForte!2026"),TipoUsuario=tipoAlunoGestor};d.Usuarios.Add(u);await d.SaveChangesAsync();var m=new Matricula{AlunoId=u.IdUsuario,TurmaId=1,Inicio=new DateOnly(2026,11,1)};d.Matriculas.Add(m);await d.SaveChangesAsync();return m.Id;});
            var novaOs=new{matriculaId=matNova,motivo="Acompanhamento de integração",tipoOcorrencia="Questão pessoal",dataOcorrencia="2026-12-02",prioridade="Alta",observacoes="Observação compartilhada",professorResponsavelId=3};
            using(var r=await Http(http,HttpMethod.Post,"/api/gestao/ordens",novaOs,aqvToken)){var text=await r.Content.ReadAsStringAsync();Check(r.IsSuccessStatusCode&&text.Contains("Alta")&&text.Contains("Questão pessoal"),"Nova OS salva prioridade, tipo, data e professor responsável: "+(r.IsSuccessStatusCode?"OK":text));}
            using(var r=await Http(http,HttpMethod.Post,"/api/gestao/ordens",novaOs,aqvToken))Check(r.StatusCode==HttpStatusCode.Conflict,"Reenvio de nova OS não duplica o caso nem descarta os campos silenciosamente");
            using(var r=await Http(http,HttpMethod.Post,"/api/gestao/ordens",new{matriculaId=matNova,motivo="Teste",tipoOcorrencia="Outro",dataOcorrencia="2026-12-02",prioridade="Alta",professorResponsavelId=6},aqvToken))Check(r.StatusCode==HttpStatusCode.BadRequest,"OS rejeita professor sem vínculo com a turma");
            using(var r=await Http(http,HttpMethod.Get,"/api/gestao/ordens?prioridade=Alta&inicio=2026-01-01&fim=2026-12-31",token:aqvToken)){var text=await r.Content.ReadAsStringAsync();Check(r.IsSuccessStatusCode&&text.Contains("Aluno OS Gestor"),"Fila filtra por prioridade e período");}

            using(var r=await Http(http,HttpMethod.Get,"/api/presencas?tipo=Atraso",token:alunoToken))
            {using var json=JsonDocument.Parse(await r.Content.ReadAsStringAsync());var items=json.RootElement.GetProperty("items");Check(r.IsSuccessStatusCode&&items.GetArrayLength()>0&&items.EnumerateArray().All(p=>p.GetProperty("tipo").GetString()=="Atraso")&&json.RootElement.GetProperty("total").GetInt32()==items.GetArrayLength(),"Histórico de atrasos filtra antes da paginação e mantém escopo do aluno");}
            using(var r=await Http(http,HttpMethod.Get,"/api/ordens-servico?status="+Uri.EscapeDataString("Concluída"),token:profToken))
            {using var json=JsonDocument.Parse(await r.Content.ReadAsStringAsync());var items=json.RootElement.GetProperty("items");Check(r.IsSuccessStatusCode&&items.GetArrayLength()>0&&items.EnumerateArray().All(o=>o.GetProperty("status").GetString()=="Concluída"),"Filtro de OS por status consulta o histórico completo sem ampliar o acesso");}
            using(var r=await Http(http,HttpMethod.Get,"/api/presencas?tipo=Invalido",token:alunoToken))Check(r.StatusCode==HttpStatusCode.BadRequest,"Filtro inválido de frequência é recusado");
            using(var r=await Http(http,HttpMethod.Get,"/api/ordens-servico?status=Invalido",token:alunoToken))Check(r.StatusCode==HttpStatusCode.BadRequest,"Filtro inválido de OS é recusado");
            using (var r = await Http(http, HttpMethod.Put, "/api/perfil/senha", new { senhaAtual = "TesteForte!2026", novaSenha = "SenhaNovaForte!2026" }, alunoToken))
                Check(r.StatusCode == HttpStatusCode.NoContent, "Usuário altera a própria senha com validação da anterior");
            using (var r = await Http(http, HttpMethod.Get, "/api/sessao", token: alunoToken))
                Check(r.StatusCode == HttpStatusCode.Unauthorized, "Troca de senha invalida tokens anteriores");
            using(var r=await Http(http,HttpMethod.Post,"/api/Login",new{email="aluno@teste.invalid",senha="TesteForte!2026"}))Check(r.StatusCode==HttpStatusCode.Unauthorized,"Senha anterior deixa de entrar após troca no perfil");
            var tokenNovaSenha=await Login(http,"aluno@teste.invalid","SenhaNovaForte!2026");
            using(var r=await Http(http,HttpMethod.Get,"/api/sessao",token:tokenNovaSenha))Check(r.IsSuccessStatusCode,"Senha nova do perfil autentica e abre a sessão");
            var adminSenhaToken=await Login(http,"admin@teste.invalid","TesteForte!2026");
            var tipoAlunoSenha=await Servico((d,a)=>d.Usuarios.Where(u=>u.IdUsuario==2).Select(u=>u.TipoUsuario).SingleAsync());
            using(var r=await Http(http,HttpMethod.Put,"/api/Usuario/2",new{nome="aluno",email="aluno@teste.invalid",tipoUsuario=tipoAlunoSenha,senha="          "},adminSenhaToken))Check(r.StatusCode==HttpStatusCode.BadRequest,"Administração rejeita senha composta apenas por espaços");
            using(var r=await Http(http,HttpMethod.Put,"/api/Usuario/2",new{nome="aluno",email="aluno@teste.invalid",tipoUsuario=tipoAlunoSenha,senha="SenhaAdminNova!2026"},adminSenhaToken))Check(r.IsSuccessStatusCode,"Administrador salva a nova senha do aluno");
            using(var r=await Http(http,HttpMethod.Get,"/api/sessao",token:tokenNovaSenha))Check(r.StatusCode==HttpStatusCode.Unauthorized,"Troca pela administração invalida sessão anterior do aluno");
            using(var r=await Http(http,HttpMethod.Post,"/api/Login",new{email="aluno@teste.invalid",senha="SenhaNovaForte!2026"}))Check(r.StatusCode==HttpStatusCode.Unauthorized,"Senha anterior é rejeitada após redefinição pelo administrador");
            var tokenAdminNovaSenha=await Login(http,"aluno@teste.invalid","SenhaAdminNova!2026");
            using(var r=await Http(http,HttpMethod.Get,"/api/sessao",token:tokenAdminNovaSenha))Check(r.IsSuccessStatusCode,"Senha redefinida pelo administrador autentica o aluno");
            await using (var d = Db())
            {
                var seed = await File.ReadAllTextAsync(Path.Combine(Environment.CurrentDirectory, "Banco de Dados", "Seed.sql"));
                var hash = SenhaService.GerarHash("BootstrapTeste!2026");
                seed = seed.Replace("$(AdminEmail)", "bootstrap@teste.invalid").Replace("$(AdminPasswordHash)", hash);
                for (int vez = 0; vez < 2; vez++)
                    foreach (var batch in System.Text.RegularExpressions.Regex.Split(seed, @"(?m)^GO\s*$"))
                        if (!string.IsNullOrWhiteSpace(batch))
                            await d.Database.ExecuteSqlRawAsync(batch);
                Check(await d.Usuarios.CountAsync(u => u.Email == "bootstrap@teste.invalid") == 1, "Seed cria primeiro administrador e é idempotente");
                var antes = await d.Presencas.CountAsync();
                var upgrade = await File.ReadAllTextAsync(Path.Combine(Environment.CurrentDirectory, "Banco de Dados", "AtualizarLegado.sql"));
                foreach (var batch in System.Text.RegularExpressions.Regex.Split(upgrade, @"(?m)^GO\s*$"))
                    if (!string.IsNullOrWhiteSpace(batch))
                        await d.Database.ExecuteSqlRawAsync(batch);
                Check(await d.Presencas.CountAsync() == antes, "Atualização aditiva pode ser reaplicada sem perder presenças");
            }

            await Servico(async(d,a)=>{var anterior=await d.Matriculas.FindAsync(1);anterior!.Fim=new DateOnly(2026,11,30);d.Matriculas.Add(new Matricula{AlunoId=2,TurmaId=2,Inicio=new DateOnly(2026,12,1)});await d.SaveChangesAsync();return 0;});
            await Falha(409,()=>Servico(async(d,a)=>{var m=await d.Matriculas.SingleAsync(m=>m.AlunoId==2&&m.TurmaId==2);await new OrdemServicoService(d,a,clock).Abrir(User(6,Perfis.Professor),m.Id,"Nova turma");return 0;}),"Transferência não expõe OS de outra turma ao novo professor");
            // Recria apenas o banco temporário deste teste com o schema legado, nunca o banco de trabalho.
            if (server != null && !server.HasExited)
            {
                server.Kill(true);
                await server.WaitForExitAsync();
                server.Dispose();
                server = null;
            }

            await using (var d = Db())
                await d.Database.EnsureDeletedAsync();
            await using (var master = new Microsoft.Data.SqlClient.SqlConnection(conn.Replace($"Database={name}", "Database=master")))
            {
                await master.OpenAsync();
                await using var cmd = master.CreateCommand();
                cmd.CommandText = $"CREATE DATABASE [{name}]";
                await cmd.ExecuteNonQueryAsync();
            }

            await using (var d = Db())
            {
                var legacy = await File.ReadAllTextAsync(Path.Combine(Environment.CurrentDirectory, "tests", "AtlasTech.Integration", "Fixtures", "Legado.sql"));
                foreach (var batch in System.Text.RegularExpressions.Regex.Split(legacy, @"(?m)^GO\s*$"))
                    if (!string.IsNullOrWhiteSpace(batch))
                        await d.Database.ExecuteSqlRawAsync(batch);
                await d.Database.ExecuteSqlRawAsync("INSERT TipoUsuario(nomeTipo) VALUES(N'Aluno'); INSERT Usuario(nome,email,senha,tipoUsuario) VALUES(N'Histórico preservado',N'historico@teste.invalid',N'invalido',1); INSERT Turma(curso,periodo,turno) VALUES(N'Legado',N'2026',N'Manhã'); UPDATE Usuario SET turma_id=1 WHERE id_usuario=1; INSERT Atrasos(aluno_id,professor_id,data_atraso,hora,motivo,tipo_atraso) VALUES(1,1,'2026-01-01','08:10',N'Histórico',N'Atraso');");
                var upgrade = await File.ReadAllTextAsync(Path.Combine(Environment.CurrentDirectory, "Banco de Dados", "AtualizarLegado.sql"));
                foreach (var batch in System.Text.RegularExpressions.Regex.Split(upgrade, @"(?m)^GO\s*$"))
                    if (!string.IsNullOrWhiteSpace(batch))
                        await d.Database.ExecuteSqlRawAsync(batch);
                Check(await d.Atrasos.CountAsync() == 1 && await d.Usuarios.CountAsync() == 1, "Atualização do schema legado preserva usuários e atrasos existentes");
                Check(await d.ModelosEnsino.CountAsync() == 2 && await d.Presencas.CountAsync() == 0, "Atualização instala modelos e tabelas sem inventar frequência histórica");
            }

            Console.WriteLine($"SUCESSO: {checks} verificações integradas.");
        }
        finally
        {
            if (server != null)
            {
                if (!server.HasExited)
                {
                    server.Kill(true);
                    await server.WaitForExitAsync();
                }

                server.Dispose();
            }

            if (name.StartsWith("AtlasTech_Test_") && name.Length == 47)
            {
                await using var db = Db();
                await db.Database.EnsureDeletedAsync();
            }

            if (Directory.Exists(arquivos))
                Directory.Delete(arquivos, true);
        }
    }
}
