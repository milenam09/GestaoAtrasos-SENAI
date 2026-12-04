import { createServer, loadEnv } from "vite";
import { createServer as createHttpServer } from "node:http";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const env = loadEnv("mobile", process.cwd(), "");
const server = await createServer({ mode: "mobile" });
await server.listen();
const host = env.MOBILE_HOST;
const certificado = readFileSync(resolve(".certificados.local/SENAI-Teste-Local.cer"));
// Esta porta entrega somente o certificado público e as instruções. Nunca a chave.
const bootstrap = createHttpServer((req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.url === "/SENAI-Teste-Local.cer") {
    res.writeHead(200, { "Content-Type": "application/x-x509-ca-cert", "Content-Disposition": 'attachment; filename="SENAI-Teste-Local.cer"' });
    res.end(certificado);
  } else if (req.url === "/") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(`<!doctype html><html lang="pt-BR"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SENAI · Teste no iPhone</title><style>body{font:16px/1.6 system-ui;margin:32px auto;padding:0 20px;max-width:600px;color:#102536}a{color:#c90012}li{margin:16px 0}</style><h1>SENAI · Teste no iPhone</h1><p>Configuração temporária para acessar o sistema neste Wi-Fi. O certificado local é válido por 30 dias e não altera a senha da sua conta.</p><ol><li><a href="/SENAI-Teste-Local.cer">Baixar certificado público SENAI Teste Local</a>.</li><li>No iPhone, abra Ajustes → Geral → VPN e Gerenciamento de Dispositivo → perfil baixado. Confira o nome SENAI Teste Local e instale.</li><li>Abra Ajustes → Geral → Sobre → Ajustes de Confiança de Certificado e habilite a confiança para SENAI Teste Local.</li><li><a href="https://${host}:5174/aluno/registrar-chegada">Abrir o sistema por HTTPS</a>. Entre na sua conta de aluno e permita a câmera ao tocar em Abrir câmera.</li></ol><p>Ao terminar os testes, remova o perfil em VPN e Gerenciamento de Dispositivo. Se o endereço IP do computador mudar, a configuração precisa ser refeita.</p></html>`);
  } else {
    res.writeHead(404); res.end();
  }
});
bootstrap.on("error", async (error) => { console.error(error.message); await server.close(); process.exitCode = 1; });
bootstrap.listen(5180, host, () => {
  server.printUrls();
  console.log(`Preparação no iPhone: http://${host}:5180`);
});
async function encerrar() { bootstrap.close(); await server.close(); }
process.on("SIGINT", encerrar);
process.on("SIGTERM", encerrar);
