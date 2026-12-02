import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../src",
);
const visitados = new Set();
function visitar(file) {
  file = path.resolve(file);
  if (!file.startsWith(root + path.sep) || visitados.has(file)) return;
  if (!fs.existsSync(file)) throw new Error(`Import ausente: ${file}`);
  visitados.add(file);
  if (!/\.(jsx?|tsx?|css)$/.test(file)) return;
  const content = fs.readFileSync(file, "utf8");
  for (const m of content.matchAll(
    /(?:from\s*|import\s*|import\s*\(\s*|url\(\s*)['"]([^'"]+)['"]/g,
  )) {
    if (!m[1].startsWith(".")) continue;
    const base = path.resolve(path.dirname(file), m[1]);
    const resolved = ["", ".js", ".jsx", ".ts", ".tsx", ".css", "/index.js"]
      .map((s) => base + s)
      .find((p) => fs.existsSync(p) && fs.statSync(p).isFile());
    if (!resolved) throw new Error(`Import inválido: ${file} -> ${m[1]}`);
    visitar(resolved);
  }
}
visitar(path.join(root, "main.jsx"));
const remover = [];
function listar(dir) {
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    const target = path.resolve(dir, item.name);
    if (item.isSymbolicLink())
      throw new Error("Link simbólico exige revisão manual.");
    if (item.isDirectory()) listar(target);
    else if (!visitados.has(target)) remover.push(target);
  }
}
listar(root);
for (const file of remover) {
  if (!file.startsWith(root + path.sep))
    throw new Error("Caminho fora de src.");
  if (process.argv.includes("--apply")) fs.unlinkSync(file);
}
function vazios(dir) {
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    if (item.isDirectory()) vazios(path.join(dir, item.name));
  }
  if (dir !== root && fs.readdirSync(dir).length === 0) fs.rmdirSync(dir);
}
if (process.argv.includes("--apply")) vazios(root);
console.log(
  `${visitados.size} arquivos alcançáveis; ${remover.length} arquivos sem uso ${process.argv.includes("--apply") ? "removidos" : "identificados"}.`,
);
