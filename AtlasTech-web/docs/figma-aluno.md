# Referências do Figma — Aluno

Todos os sete PNGs recebidos em `Downloads/Sem título (1)` foram conferidos e copiados para `figma/aluno`.

| Referência | Rota | Componente |
| --- | --- | --- |
| Tela Aluno inicial.png | /aluno/inicio | InicioAluno.jsx |
| Atrasos Aluno.png | /aluno/presencas | AtrasosAluno.jsx |
| Tela Minhas Ocorrencias ALUNO.png | /aluno/ocorrencias | OcorrenciasAluno.jsx |
| Justificativas.png | /aluno/documentos | DocumentosAluno.jsx |
| Tela meu perfil.png | /aluno/perfil | PerfilAluno.jsx |
| Ler QR code.png | /aluno/registrar-chegada | LerQrAluno.jsx |
| Frame.png | /aluno/registrar-atraso | FormularioAtraso.jsx |

Componentes em `src/features/aluno`, CSS próprio, fonte Poppins local e o banner original recuperado do histórico. Sidebar fixa no desktop e menu horizontal no celular. As rotas de outros perfis continuam protegidas e preservadas; os arquivos recebidos possuem apenas o menu e conteúdo de Aluno.

Os dados são reais. A conta de teste ainda não tem matrícula ou ocorrências; essas áreas exibem estados vazios. Os exemplos de nomes, horários e contagens dos PNGs não foram inseridos no banco.

A regra confirmada do sistema prevalece sobre o texto antigo do card: três atrasos/faltas acumulados, mesmo alternados, sem tolerância. O QR registra o horário do servidor antes do preenchimento do motivo; isso evita que ele expire enquanto o aluno escreve. O formulário atualiza somente o motivo da própria presença e envia documentos pela API existente.

A foto do perfil é uma prévia da sessão. Telefone e canais oficiais de contato não existem no cadastro atual e são identificados como não informados; não foram inventados números institucionais.

Validação: lint/build/imports; 44 verificações SQL/HTTP; navegador real em 1440×1024 e 360×800, sete rotas em cada tamanho, sem overflow horizontal ou erros JavaScript. Capturas locais em `TestResults/figma` (ignoradas pelo Git). O teste de diálogo usa interceptação sintética exclusivamente no navegador de teste, sem alterar dados no banco.

Reinicie a API para disponibilizar `/api/aluno/resumo`, a data de nascimento em `/api/perfil` e a atualização protegida do motivo. O frontend usa o proxy já configurado.
## Atualização de atestados — 02/12/2026

A referência adicional está em figma/aluno/Atestados e Justificativas.png. A tela /aluno/documentos usa DocumentosAluno.jsx e atestados.css, com cartões de resumo, seção Meus Registros, indicadores de status, detalhes e menu ativo vermelho. O estilo dessa referência fica restrito à página de documentos.

O resumo inicial mostra os três documentos mais recentes. Ver todo o histórico abre a listagem paginada existente; o envio continua disponível em uma janela com seleção da ocorrência e arquivo. Detalhes permite baixar o arquivo pela API autenticada. Ao enviar, os indicadores são atualizados.

Tipos já fornecidos nos metadados são exibidos; documentos sem tipo explícito continuam classificados como Justificativa, como na implementação anterior. Nenhum tipo é deduzido do nome do arquivo.

Conferência: build/lint, composição em 1536 × 1024 e 360 × 800; detalhes, download, envio multipart, histórico completo e estados vazio/erro/resposta inválida com dados de teste interceptados apenas no navegador. Sem alterações no banco de dados.

## Atualização de perfil — 02/12/2026

Referência: figma/aluno/Perfil do Aluno SENAI.png. O perfil usa PerfilAluno.jsx e perfil.css, com identificação, avatar, cartões de dados pessoais/acadêmicos, ícones e contato da secretaria. A seta foi removida conforme solicitado. O menu compartilhado do aluno não foi alterado nesta atualização.

Os dados continuam vindo de /perfil e /aluno/resumo. O período e o modelo de ensino exibem os valores cadastrados; o selo Ativo corresponde à matrícula vigente retornada pelo servidor. Telefone ausente aparece como Não informado. A foto mantém a prévia da sessão, sem indicar uma gravação que não existe na API. Nome e senha continuam editáveis no painel recolhido abaixo do perfil.

Validação: build/lint, composição em 1498 × 1050 e 360 × 800, sem overflow da página; ausência da seta e preservação dos seis links do menu; contato com Escape, prévia/rejeição de foto inválida, atualização de nome e senha, matrícula ausente e erros de resposta. Dados e envios de teste ficaram restritos ao navegador, sem alterar o banco.

Ajuste de escala do perfil: título de 25 px, textos de 14–15 px, títulos dos cartões de 18 px, avatar de 80 px e botões de 44 px de altura mínima. O perfil usa a fonte das demais telas do aluno e espaçamentos menores. Conferido em desktop e 360 px, preservando o menu e as funcionalidades.

## Atualização da tela inicial — 02/12/2026

Referência: figma/aluno/Dashboard SENAI do Aluno.png. InicioAluno.jsx e inicio.css compõem o banner existente, ocorrências em aberto, turma, presença, lembrete cadastral e quatro acessos rápidos. O menu compartilhado permanece inalterado. Títulos de 25 px e textos de 14–15 px mantêm a escala compacta solicitada no perfil.

Os indicadores continuam vindo de /aluno/resumo. Ausência de frequência aparece como traço, sem atribuir presença de 100%; a matrícula ausente é identificada no cartão. O círculo acompanha o percentual retornado pela API. Os acessos apontam para leitura do QR, histórico de atrasos, documentos e perfil; o cartão de ocorrências abre o acompanhamento das OS.

Conferência: build/lint; navegador em 1672, 1024 e 360 px; navegação pelos quatro acessos, composição sem matrícula e com dados preenchidos, recuperação de erro e resposta inválida e estrutura de carregamento. Os dados de teste foram interceptados no navegador, sem alterar o banco.

Padronização dos atestados: os estilos exclusivos do menu foram removidos; a página usa AlunoLayout com o mesmo menu de início e perfil. A tipografia segue a fonte compartilhada, com título de 25 px, textos de 14–15 px e botões de pelo menos 44 px. Indicadores, tabela e modais receberam dimensões compactas. Conferido em 1536, 1024 e 360 px, incluindo detalhes, download, envio, histórico e estados vazio/erro/resposta inválida.

## Padronização das demais telas — 02/12/2026

Meus Atrasos, Minhas ocorrências, leitura do QR e formulário de motivo usam a escala compacta de início e perfil em telas.css. Cabecalho não exibe mais a seta de voltar. AlunoLayout mantém o menu atual em todas as sete rotas.

- Meus Atrasos: quatro indicadores claros, histórico inicial de nove registros, lista completa e paginação.
- Ocorrências: título visível, filtros dos status existentes na API, cinco registros recentes, histórico paginado, detalhes e retorno compartilhado.
- Registrar Atraso: QR decorativo com cantos vermelhos, câmera em painel azul-marinho, botão vermelho e avisos compactos. O formulário após leitura também usa a tipografia e os controles padronizados.
- A regra vigente permanece três ocorrências acumuladas, somando atrasos/faltas; não foi substituída pelo texto de consecutividade/limite 2 da referência.

As consultas GET /presencas aceitam tipo e GET /ordens-servico aceitam status. Ambos filtram antes da contagem/paginação e mantêm o escopo de acesso do usuário; valores desconhecidos retornam 400. Reinicie a API para disponibilizar esses filtros.

Validação: build/lint/imports do frontend; compilação da API; 70 verificações SQL/HTTP em banco isolado. Navegador: sete rotas em desktop e 360 px, telas alteradas também em 1024 px; menu preservado, ausência da seta de voltar, histórico/paginação, filtro de pendentes, detalhes e retorno, câmera negada e bloqueio do formulário sem QR. Estados vazio/erro/resposta inválida conferidos nas duas listas. Nenhum cadastro ou ocorrência de teste foi gravado no banco do usuário.

## Menu do aluno — espaçamento e referência atualizados

AlunoLayout usa menu.css com estilos exclusivos de aluno-layout-estudante, sem alterar os menus de professor/gestor. O menu tem fundo azul-marinho, logo maior, divisórias e ícones alinhados. No desktop, o espaço entre ícone/texto é 40 px e os itens têm altura mínima de 56 px, com intervalo adaptado à altura disponível. Telas menores mantêm rolagem dos itens e o botão Sair acessível. O item ativo é realinhado após carregar a fonte e ao redimensionar.

Conferência nas sete rotas em 1440 × 1024, 1024 × 768, 800 × 600 e 360 × 800: sem overflow da página ou corte dos textos no menu desktop, item ativo acessível, seis links preservados, navegação e logout funcionais. Build/lint aprovados.
