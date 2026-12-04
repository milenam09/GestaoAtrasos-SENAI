# Telas do gestor

## Referências de 04/12/2026

Conteúdo de início, acolhimentos, alunos, ranking, turmas, nova turma e relatórios atualizado com cartões claros, tabelas azuis e formulários em seções, usando a escala visual compartilhada do professor. O menu do gestor mantém os sete itens e suas rotas.

- Novo acolhimento abre `/ocorrencias/nova`, com os três blocos da OS e contadores de caracteres.
- Filtros em Alunos abre `/alunos/ranking`. Aplicar filtros consulta turma, período (30/90 dias ou histórico) e ordenação no servidor antes de paginar. Frequência e status derivam dos registros reais; atividades e engajamento ficam sem valores até existirem avaliações. Alunos sem registros aparecem após os alunos com frequência registrada.
- Nova turma abre `/turmas/nova`, com informações e agenda em painéis separados, mantendo validação e persistência existentes.
- `/api/gestao/resumo` fornece os indicadores de alunos, turmas e ranking do início. A nova versão da API precisa estar em execução para atender esse endpoint e os filtros do ranking.

Validação: build, lint e imports do frontend; compilação da API em saída isolada; 79 verificações SQL/HTTP em banco temporário. Conferência no Edge de oito telas em 1440 e 360 px, menu e três navegações principais, filtros e agenda com API simulada. Capturas locais em `TestResults/gestor/`.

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

## QR geral e cabeçalhos

A tela `/qrcode` segue a referência de 04/12: instruções em três passos, código geral, status, contador de 15 minutos e geração manual. O servidor persiste e revoga sessões; na leitura, a aula é identificada pela matrícula autenticada, data e janela de entrada. Aulas simultâneas exigem o QR específico da aula. Bancos existentes precisam de `Banco de Dados/AtualizarQrGeral.sql` antes de reiniciar a API. Cabeçalhos do gestor usam a linha vermelha sem seta. O banner da página inicial do aluno fica acima dos indicadores.
