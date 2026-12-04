import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const mobile = mode === "mobile";
  const hostQr = mode === "production" ? "" : loadEnv("mobile", process.cwd(), "").MOBILE_HOST;
  if (mobile && (!env.MOBILE_HOST || !env.MOBILE_HTTPS_CERT || !env.MOBILE_HTTPS_KEY))
    throw new Error("Prepare o HTTPS local com scripts/preparar-https-local.ps1 antes de executar dev:mobile.");
  return {
    define: {
      "import.meta.env.VITE_QR_ORIGIN": JSON.stringify(
        env.VITE_QR_ORIGIN || (hostQr ? `https://${hostQr}:5174` : ""),
      ),
    },
    plugins: [react()],
    optimizeDeps: {
      include: ["qrcode.react", "html5-qrcode"],
    },
    server: {
      ...(mobile ? {
        host: env.MOBILE_HOST,
        port: 5174,
        strictPort: true,
        https: {
          cert: readFileSync(resolve(env.MOBILE_HTTPS_CERT)),
          key: readFileSync(resolve(env.MOBILE_HTTPS_KEY)),
        },
        fs: { deny: [".env", ".env.*", "*.{crt,pem,key,pfx,p12}", "**/.git/**", "**/.certificados.local/**"] },
      } : {}),
      proxy: {
        "/api": {
          target: env.API_PROXY_TARGET || "http://localhost:5154",
          changeOrigin: true,
        },
      },
    },
  };
});
