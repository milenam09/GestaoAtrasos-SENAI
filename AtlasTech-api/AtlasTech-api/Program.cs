using System.Security.Claims;
using System.Threading.RateLimiting;
using System.Text;
using AtlasTech_api.Models;
using AtlasTech_api.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddDbContext<GestaoAtrasoContext>(o => o.UseSqlServer(builder.Configuration.GetConnectionString("ConexaoBanco") ?? throw new InvalidOperationException("Configure ConnectionStrings:ConexaoBanco.")));
var chave = builder.Configuration["Jwt:Key"];
var issuer = builder.Configuration["Jwt:Issuer"];
var audience = builder.Configuration["Jwt:Audience"];
if (Encoding.UTF8.GetByteCount(chave ?? "") < 32 || string.IsNullOrWhiteSpace(issuer) || string.IsNullOrWhiteSpace(audience) || builder.Configuration.GetValue<int>("Jwt:ExpirationMinutes") < 1)
    throw new InvalidOperationException("Configure Jwt:Key (mínimo 32 bytes), Issuer, Audience e ExpirationMinutes nos segredos/ambiente.");
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(o =>
{
    o.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = issuer,
        ValidAudience = audience,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(chave!)),
        ClockSkew = TimeSpan.Zero
    };
    o.Events = new JwtBearerEvents
    {
        OnTokenValidated = async ctx =>
        {
            var db = ctx.HttpContext.RequestServices.GetRequiredService<GestaoAtrasoContext>();
            var id = AcessoService.Id(ctx.Principal!);
            var perfil = ctx.Principal!.FindFirstValue(ClaimTypes.Role);
            if (!await db.Usuarios.AnyAsync(u => u.IdUsuario == id && u.TipoUsuarioNavigation!.NomeTipo == perfil && u.TokenVersion.ToString() == ctx.Principal!.FindFirstValue("versaoConta")))
                ctx.Fail("Conta ou perfil alterado.");
        }
    };
});
builder.Services.AddAuthorization(o => o.FallbackPolicy = new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build());
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = 429;
    o.AddPolicy("login", http => RateLimitPartition.GetFixedWindowLimiter(http.Connection.RemoteIpAddress?.ToString() ?? "local", _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
});
builder.Services.AddCors(o => o.AddDefaultPolicy(p => p.WithOrigins(builder.Configuration.GetSection("Cors:Origins").Get<string[]>() ?? ["http://localhost:5173"]).AllowAnyHeader().AllowAnyMethod()));
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddScoped<AcessoService>();
builder.Services.AddScoped<ChegadaService>();
builder.Services.AddScoped<RecorrenciaService>();
builder.Services.AddScoped<OrdemServicoService>();
builder.Services.AddScoped<AtendimentoService>();
builder.Services.AddScoped<DocumentoService>();
builder.Services.AddScoped<IndicadoresService>();builder.Services.AddScoped<PainelEscolarConsultas>();
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(o =>
{
    o.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme { Type = SecuritySchemeType.Http, Scheme = "bearer", BearerFormat = "JWT" });
    o.AddSecurityRequirement(d => new OpenApiSecurityRequirement { [new OpenApiSecuritySchemeReference("Bearer", d)] = [] });
});
var app = builder.Build();
if (args.Contains("--atualizar-qr-geral"))
{
    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetRequiredService<GestaoAtrasoContext>();
    using var recurso = typeof(ChegadaService).Assembly.GetManifestResourceStream("AtualizarQrGeral.sql")
        ?? throw new InvalidOperationException("Script de atualização do QR geral não encontrado.");
    using var leitor = new StreamReader(recurso);
    var sql = await leitor.ReadToEndAsync();
    foreach (var batch in System.Text.RegularExpressions.Regex.Split(sql, @"(?m)^GO\s*$"))
        if (!string.IsNullOrWhiteSpace(batch))
            await db.Database.ExecuteSqlRawAsync(batch);
    Console.WriteLine("Banco atualizado para o QR Code geral. Registros existentes preservados.");
    return;
}
if (args.Contains("--export-schema"))
{
    using var scope = app.Services.CreateScope();
    Console.WriteLine(scope.ServiceProvider.GetRequiredService<GestaoAtrasoContext>().Database.GenerateCreateScript());
    return;
}

if (args.Contains("--hash-password"))
{
    var senha = Environment.GetEnvironmentVariable("ATLASTECH_ADMIN_PASSWORD") ?? throw new InvalidOperationException("Defina ATLASTECH_ADMIN_PASSWORD.");
    if (senha.Length < 10)
        throw new InvalidOperationException("Use ao menos 10 caracteres.");
    Console.WriteLine(SenhaService.GerarHash(senha));
    return;
}

app.Use(async (ctx, next) =>
{
    try
    {
        await next(ctx);
    }
    catch (RegraException e)
    {
        ctx.Response.StatusCode = e.Status;
        await ctx.Response.WriteAsJsonAsync(new { mensagem = e.Message });
    }
    catch (DbUpdateConcurrencyException)
    {
        ctx.Response.StatusCode = 409;
        await ctx.Response.WriteAsJsonAsync(new { mensagem = "Registro alterado por outra pessoa. Atualize a tela." });
    }
    catch (DbUpdateException e)
    {
        app.Logger.LogWarning(e, "Conflito de persistência em {Path}", ctx.Request.Path);
        ctx.Response.StatusCode = 409;
        await ctx.Response.WriteAsJsonAsync(new { mensagem = "Operação incompatível com os dados existentes. Confira duplicidade e vínculos." });
    }
    catch (Microsoft.Data.SqlClient.SqlException e)when (e.Number is 1205 or 51000 or -2)
    {
        ctx.Response.StatusCode = 409;
        await ctx.Response.WriteAsJsonAsync(new { mensagem = "Operação concorrente. Atualize a tela e tente novamente." });
    }
    catch (Exception e)
    {
        app.Logger.LogError(e, "Falha em {Path}", ctx.Request.Path);
        ctx.Response.StatusCode = 500;
        await ctx.Response.WriteAsJsonAsync(new { mensagem = "Não foi possível concluir a operação.", referencia = ctx.TraceIdentifier });
    }
});
app.Use(async (ctx, next) =>
{
    ctx.Response.Headers["X-Content-Type-Options"] = "nosniff";
    ctx.Response.Headers["Cache-Control"] = "no-store";
    await next(ctx);
});
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

if (!app.Environment.IsDevelopment())
    app.UseHttpsRedirection();
app.UseCors();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.Run();
public partial class Program
{
}
