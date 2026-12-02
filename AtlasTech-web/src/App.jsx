import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, ProtectedRoute } from "./features/auth/Auth.jsx";
import { useAuth, inicioPerfil } from "./features/auth/useAuth.js";
import Login from "./features/auth/Login.jsx";
import Layout from "./features/shared/Layout.jsx";
import Dashboard from "./features/indicadores/Dashboard.jsx";
import Presencas from "./features/presencas/Presencas.jsx";
const Chegada = lazy(() => import("./features/presencas/Chegada.jsx"));
const QrCode = lazy(() => import("./features/presencas/QrCode.jsx"));
import Ordens from "./features/atendimentos/Ordens.jsx";
import Documentos from "./features/atendimentos/Documentos.jsx";
import Aulas from "./features/turmas/Aulas.jsx";
import Turmas from "./features/turmas/Turmas.jsx";
import Usuarios from "./features/identidade/Usuarios.jsx";
import Perfil from "./features/identidade/Perfil.jsx";
import "./css/global/aplicacao.css";
function Inicio() {
  const { usuario, carregando } = useAuth();
  if (carregando) return <p>Validando sessão…</p>;
  return (
    <Navigate
      to={usuario ? `${inicioPerfil(usuario.perfil)}/inicio` : "/login"}
      replace
    />
  );
}
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Suspense fallback={<p role="status">Carregando tela…</p>}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={<Inicio />} />
            {[
              ["aluno", "Aluno"],
              ["professor", "Professor"],
              ["aqv", "AQV"],
              ["coordenacao", "Coordenação"],
              ["admin", "Administrador"],
            ].map(([base, perfil]) => (
              <Route key={base} element={<ProtectedRoute perfis={[perfil]} />}>
                <Route path={`/${base}`} element={<Layout />}>
                  <Route index element={<Navigate to="inicio" replace />} />
                  <Route path="inicio" element={<Dashboard />} />
                  <Route path="presencas" element={<Presencas />} />
                  <Route
                    path="atrasos"
                    element={<Navigate to="../presencas" replace />}
                  />
                  <Route path="ocorrencias" element={<Ordens />} />
                  <Route path="documentos" element={<Documentos />} />
                  <Route
                    path="atestados"
                    element={<Navigate to="../documentos" replace />}
                  />
                  <Route path="aulas" element={<Aulas />} />
                  <Route path="perfil" element={<Perfil />} />
                  {perfil === "Aluno" && (
                    <Route path="registrar-chegada" element={<Chegada />} />
                  )}
                  <Route
                    element={
                      <ProtectedRoute
                        perfis={["AQV", "Coordenação", "Administrador"]}
                      />
                    }
                  >
                    <Route path="turmas" element={<Turmas />} />
                    <Route path="qrcode" element={<QrCode />} />
                  </Route>
                  <Route
                    element={<ProtectedRoute perfis={["Administrador"]} />}
                  >
                    <Route path="usuarios" element={<Usuarios />} />
                  </Route>
                </Route>
              </Route>
            ))}
            <Route path="/gestor/*" element={<Inicio />} />
            <Route path="*" element={<Inicio />} />
          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  );
}
