# Telas do gestor

Referências recebidas em 02/12/2026: figma/gestor/.

Os perfis AQV, Coordenação e Administrador usam o menu do gestor. As rotas mantêm a raiz do perfil (/aqv, /coordenacao, /admin):

- /inicio: indicadores, casos prioritários, histórico recente e alertas.
- /ocorrencias: fila de OS com busca, turma, status, período, prioridade e paginação.
- /ocorrencias/nova: seleção de matrícula vigente, tipo, motivo, data, prioridade e professor responsável opcional.
- /turmas: filtros de curso/turma, turno e período.
- /turmas/nova: curso, identificação da turma, modelo, sala/capacidade e agenda semanal no intervalo informado.
- /turmas/:turmaId e /alunos: alunos, frequência, ocorrências e detalhes.
- /relatorios: indicadores, gráficos, ranking e exportação CSV.
- /perfil: dados pessoais e edição da própria conta.

O menu lateral inclui Gerar QR Code (/qrcode). O botão no canto superior mantém acessíveis agenda, liberação e documentos. Gestão de usuários permanece exclusiva do Administrador. Atendimento e notas sigilosas permanecem exclusivos de AQV/Coordenação.

Os números e nomes vêm da API, sem substituir os dados existentes por exemplos das imagens. Listas sem cadastros exibem estado vazio. O schema atual não possui RA: o formulário informa essa ausência e identifica a matrícula pelo seu ID, sem inventar um RA.

## Persistência

GestaoPainelController.cs oferece as consultas e formulários em /api/gestao. PainelEscolarConsultas.cs compartilha as projeções com o professor, preservando o escopo de suas turmas.

Novos campos opcionais:
- Turma: sala e capacidade.
- OS: prioridade, tipo, data da ocorrência, observações compartilhadas e professor responsável.

Banco de Dados/AtualizarCamposGestao.sql atualiza um banco já existente sem remover registros. AtualizarLegado.sql também inclui essa atualização. Os scripts de criação completos já incluem os campos.

Salvar uma turma cria, em transação, as aulas correspondentes aos dias e ao período escolhido (máximo de 366 dias). Horários repetidos são deduplicados, sobreposições são rejeitadas. Reenviar uma nova OS para um aluno com caso aberto retorna conflito, preservando o caso existente.

## Conferência

- Build e lint do frontend.
- Compilação da API e suíte de integração SQL/HTTP em banco temporário.
- scripts/verificar-gestor.mjs: login real, oito rotas em 1440 e 360 px, navegação, agenda e CSV. Use PLAYWRIGHT_MODULE, ATLAS_TEST_EMAIL e ATLAS_TEST_PASSWORD no ambiente; credenciais não ficam no código. Capturas em TestResults/gestor/ (ignorado pelo Git).

## Menu padronizado

GestorLayout.jsx usa MenuIcon.jsx, menu.css e useMenuAtivo.js compartilhados com aluno e professor: logo SENAI, identidade da sessão, fontes, espaçamentos, fundo azul-marinho e saída. Os sete itens são Início, Acolhimentos, Turmas, Alunos, Relatórios, Gerar QR Code e Perfil. O QR Code recebe fundo vermelho e ícone branco quando ativo. As rotas preservam o perfil AQV, Coordenação ou Administrador.

Em telas menores, o menu permite rolagem e mantém o item ativo visível. Conferidos nove caminhos em 1440, 1024, 800 e 360 px, geração/interrupção do QR Code com API simulada no teste e preservação dos menus de aluno e professor. Build, lint e verificação de fontes/imports concluídos.
