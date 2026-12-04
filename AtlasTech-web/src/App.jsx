import RankingGestor from "./features/gestor/RankingGestor.jsx";
import GestorLayout from "./features/gestor/GestorLayout.jsx";
import InicioGestor from "./features/gestor/InicioGestor.jsx";
import OrdensGestor from "./features/gestor/OrdensGestor.jsx";
import TurmasGestor from "./features/gestor/TurmasGestor.jsx";
import NovaTurmaGestor from "./features/gestor/NovaTurmaGestor.jsx";
import NovaOrdemGestor from "./features/gestor/NovaOrdemGestor.jsx";
import ProfessorLayout from "./features/professor/ProfessorLayout.jsx";
import InicioProfessor from "./features/professor/InicioProfessor.jsx";
import AcolhimentosProfessor from "./features/professor/AcolhimentosProfessor.jsx";
import TurmasProfessor from "./features/professor/TurmasProfessor.jsx";
import AlunosProfessor from "./features/professor/AlunosProfessor.jsx";
import RelatoriosProfessor from "./features/professor/RelatoriosProfessor.jsx";
import PerfilProfessor from "./features/professor/PerfilProfessor.jsx";
import AlunoLayout from "./features/aluno/AlunoLayout.jsx";
import InicioAluno from "./features/aluno/InicioAluno.jsx";
import AtrasosAluno from "./features/aluno/AtrasosAluno.jsx";
import OcorrenciasAluno from "./features/aluno/OcorrenciasAluno.jsx";
import DocumentosAluno from "./features/aluno/DocumentosAluno.jsx";
import PerfilAluno from "./features/aluno/PerfilAluno.jsx";
import FormularioAtraso from "./features/aluno/FormularioAtraso.jsx";
import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, ProtectedRoute } from "./features/auth/Auth.jsx";
import { useAuth, inicioPerfil } from "./features/auth/useAuth.js";
import Login from "./features/auth/Login.jsx";

import Presencas from "./features/presencas/Presencas.jsx";
const Chegada = lazy(() => import("./features/aluno/LerQrAluno.jsx"));
const QrCode = lazy(() => import("./features/presencas/QrCode.jsx"));

import Documentos from "./features/atendimentos/Documentos.jsx";
import Aulas from "./features/turmas/Aulas.jsx";

import Usuarios from "./features/identidade/Usuarios.jsx";

import "./css/global/aplicacao.css";
import "./css/global/mobile.css";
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
                <Route
                  path={`/${base}`}
                  element={
                    perfil === "Aluno" ? (
                      <AlunoLayout />
                    ) : perfil === "Professor" ? (
                      <ProfessorLayout />
                    ) : (
                      <GestorLayout />
                    )
                  }
                >
                  <Route index element={<Navigate to="inicio" replace />} />
                  <Route
                    path="inicio"
                    element={
                      perfil === "Aluno" ? (
                        <InicioAluno />
                      ) : perfil === "Professor" ? (
                        <InicioProfessor />
                      ) : (
                        <InicioGestor />
                      )
                    }
                  />
                  <Route
                    path="presencas"
                    element={
                      perfil === "Aluno" ? <AtrasosAluno /> : <Presencas />
                    }
                  />
                  <Route
                    path="atrasos"
                    element={<Navigate to="../presencas" replace />}
                  />
                  <Route
                    path="ocorrencias"
                    element={
                      perfil === "Aluno" ? (
                        <OcorrenciasAluno />
                      ) : perfil === "Professor" ? (
                        <AcolhimentosProfessor />
                      ) : (
                        <OrdensGestor />
                      )
                    }
                  />
                  <Route
                    path="documentos"
                    element={
                      perfil === "Aluno" ? <DocumentosAluno /> : <Documentos />
                    }
                  />
                  <Route
                    path="atestados"
                    element={<Navigate to="../documentos" replace />}
                  />
                  <Route path="aulas" element={<Aulas />} />
                  {perfil === "Professor" && (
                    <>
                      <Route path="turmas" element={<TurmasProfessor />} />
                      <Route
                        path="turmas/:turmaId"
                        element={<AlunosProfessor />}
                      />
                      <Route path="alunos" element={<AlunosProfessor />} />
                      <Route path="alunos/ranking" element={<RankingGestor endpoint="/professor/alunos" />} />
                      <Route
                        path="relatorios"
                        element={<RelatoriosProfessor />}
                      />
                      <Route
                        path="acolhimentos"
                        element={<Navigate to="../ocorrencias" replace />}
                      />
                    </>
                  )}
                  {perfil === "Aluno" && (
                    <Route
                      path="registrar-atraso"
                      element={<FormularioAtraso />}
                    />
                  )}
                  <Route
                    path="perfil"
                    element={
                      perfil === "Aluno" ? (
                        <PerfilAluno />
                      ) : perfil === "Professor" ? (
                        <PerfilProfessor />
                      ) : (
                        <PerfilProfessor gestor />
                      )
                    }
                  />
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
                    <Route path="alunos/ranking" element={<RankingGestor />} />
                    <Route path="turmas" element={<TurmasGestor />} />
                    <Route path="turmas/nova" element={<NovaTurmaGestor />} />
                    <Route
                      path="turmas/:turmaId"
                      element={
                        <AlunosProfessor endpoint="/gestao/alunos" gestor />
                      }
                    />
                    <Route
                      path="alunos"
                      element={
                        <AlunosProfessor endpoint="/gestao/alunos" gestor />
                      }
                    />
                    <Route
                      path="relatorios"
                      element={
                        <RelatoriosProfessor
                          endpoint="/gestao/relatorios"
                          gestor
                        />
                      }
                    />
                    <Route
                      path="ocorrencias/nova"
                      element={<NovaOrdemGestor />}
                    />
                    <Route
                      path="acolhimentos"
                      element={<Navigate to="../ocorrencias" replace />}
                    />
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
