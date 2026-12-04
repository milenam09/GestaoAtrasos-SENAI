# Telas de Professor

Referências enviadas em 02/12/2026, preservadas em `figma/professor`. Componentes em `src/features/professor`.

| Tela | Rota |
| --- | --- |
| Início: cards, turmas, ranking e alertas | /professor/inicio |
| Acolhimentos: busca, filtros, detalhes e Nova OS | /professor/ocorrencias |
| Minhas Turmas | /professor/turmas |
| Alunos da turma selecionada | /professor/turmas/:turmaId |
| Alunos: lista e visão alternativa de frequência | /professor/alunos |
| Relatórios: período, cards, barras, motivos e CSV | /professor/relatorios |
| Meu perfil | /professor/perfil |

O menu segue as seis opções dos screenshots, utiliza o logo enviado e mantém Sair no rodapé. A API aplica o vínculo ProfessorTurma em todas as consultas. Os indicadores, filtros e gráficos usam dados reais; não foram cadastrados alunos, turmas ou ocorrências fictícios para preencher o layout.

A conta Professor Teste ainda não tem turmas vinculadas; os painéis mantêm o desenho e exibem os estados vazios correspondentes.

A prioridade da OS e as avaliações de atividades/engajamento não existem no schema atual e não foram inventadas. A coluna de prioridade mostra Não definida e as avaliações mostram um traço. Frequência é calculada pelas presenças registradas. A foto é uma prévia da sessão. Contatos institucionais e telefone não cadastrados ficam identificados como não informados.

Nova OS usa o endpoint existente e respeita o escopo do professor. Nova Turma informa que o cadastro/vínculo deve ser feito pela gestão; a permissão administrativa não foi alterada para atender à aparência do botão da referência. Relatórios são exportados em CSV com escape de conteúdo para planilhas.

Validação: API compilada sem avisos; 51 verificações integradas em SQL/HTTP, incluindo isolamento entre professores; lint/build/imports; navegador real em 1440×1024 e 360×800, 14 capturas incluindo o modo de frequência, diálogos e download de CSV. Capturas em `TestResults/professor`, ignoradas pelo Git. O teste não grava dados no banco de trabalho.

Reinicie a API para disponibilizar os endpoints de leitura em `/api/professor/*` e atualize o frontend.
## Padronização com as telas do aluno — 02/12/2026

ProfessorLayout usa o menu compartilhado com AlunoLayout: fundo azul-marinho, logo, divisórias, tipografia, espaçamento entre ícones/textos e rolagem do item ativo. MenuIcon.jsx e useMenuAtivo.js ficam em features/shared; menu.css usa a classe portal-menu-layout. Os seis atalhos do professor permanecem disponíveis: Início, Acolhimentos, Minhas Turmas, Alunos, Relatórios e Perfil.

professor-padrao.css contém apenas estilos aplicados ao professor: títulos de 25 px, textos de 14–15 px, controles com altura mínima de 44 px, listra vermelha no cabeçalho e remoção da seta de voltar. Não aplica essas alterações ao gestor.

O início segue a referência de acompanhamento escolar, com indicadores neutros, turmas, ranking e alertas. Os valores são da API; a regra continua três ocorrências acumuladas. Os relatórios usam os tons vermelhos da referência, período selecionável e exportação CSV. Motivos além dos quatro principais são reunidos em Outros usando a diferença para o total; gráfico e CSV usam os mesmos grupos. Percentuais de crescimento sem dados comparativos não foram inventados.

As demais telas do professor receberam o mesmo padrão de tabelas, filtros, botões, selos e perfil. Acolhimentos exibe prioridade quando ela existe na API. As permissões permanecem: professor solicita cadastro de turma à gestão, abre OS para seus alunos e confirma ciência do retorno.

Conferência: build/lint/imports; seis telas em 1491 × 1055, 1024 × 768 e 360 × 800; filtros de frequência, detalhes de aluno, nova OS, ciência, contato, período personalizado e CSV. Relatórios sem dados, com erro e resposta inválida também foram conferidos. Gráficos com muitas turmas têm rolagem interna e valores visíveis. O menu das sete rotas do aluno e o relatório do gestor foram conferidos após compartilhar os componentes. Dados e mutações de teste ficaram somente no navegador, sem gravar no banco do usuário.

## Listagens padronizadas com gestor

Acolhimentos e Turmas compartilham ListaAcolhimentos.jsx, ListaTurmas.jsx e listas-portal.css com o gestor. Professor não possui criação de acolhimento nem de turma; POST /ordens-servico exige perfil de gestão. O detalhe do professor mantém o retorno compartilhado da AQV e a confirmação de ciência. Alunos e o ranking usam os mesmos componentes dos dois perfis, mantendo endpoints /professor, filtros de turma/status/período e escopo das matrículas vinculadas.
