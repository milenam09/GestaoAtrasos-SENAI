# Gestão de Atrasos e Tratativas AQV — SENAI 1.34

API .NET 10/EF Core/SQL Server em `AtlasTech-api`, cliente React/Vite em `AtlasTech-web` e scripts SQL em `Banco de Dados`.

## Regras confirmadas

- Comunidade e SEDUC: tolerância zero; qualquer chegada posterior ao início é atraso.
- Cada atraso ou falta não justificado vale um ponto, mesmo em dias alternados. Uma presença pontual não zera pontos.
- A terceira ocorrência inicia uma OS automática. Existe no máximo uma OS aberta por aluno, inclusive quando muda de turma.
- Pontos adicionais são vinculados à OS aberta. Depois do encerramento, três novas ocorrências ainda não vinculadas iniciam outro ciclo. Ocorrências já tratadas nunca são reutilizadas para abrir outra OS.
- Aprovar um documento retira o ponto da ocorrência correspondente; múltiplos documentos não provocam múltiplos descontos. A OS permanece no histórico e precisa de encerramento formal pela equipe.
- Apenas aulas explicitamente cadastradas e não canceladas geram frequência. Após o término, o professor/equipe fecha a frequência; alunos sem chegada recebem falta. Não há job que presuma faltas antes do fechamento.
- O QR geral do gestor dura 15 minutos e atende todos os alunos. A leitura autenticada identifica a aula da matrícula dentro da janela de entrada. Gerar outro código revoga o anterior. A API mantém o QR específico por aula de 30 segundos. O mesmo aluno só pode registrar uma chegada por aula.
- O horário oficial usa o servidor e o fuso America/Sao_Paulo. O horário previsto e a matrícula ficam gravados na presença.
- Atraso fica pendente de liberação por professor da turma ou gestão. Presença pontual fica liberada.
- Fluxo de OS: Aberta → Em atendimento → Aguardando família → Concluída; pode retornar de Aguardando família para Em atendimento. Conclusão exige parecer compartilhado. Professor registra ciência.
- Notas e anexos sigilosos são exclusivos de AQV e Coordenação. Administrador gerencia contas, mas não recebe automaticamente essas notas. Professor recebe o parecer e o histórico compartilhado, sem documentos médicos.

## Instalação local

Requisitos: SDK .NET 10, Node/npm, SQL Server ou LocalDB e `sqlcmd` no Windows.

Em PowerShell, na raiz, para banco **novo**:

```powershell
./scripts/Inicializar-Banco.ps1 -DatabaseName AtlasTech -AdminEmail seu.email@exemplo.com
```

O script solicita a senha sem exibi-la, gera PBKDF2-SHA256 e grava JWT/conexão nos User Secrets locais. Não existe senha administrativa padrão no repositório. `Banco de Dados/CriarBancoCompleto.sql` contém a estrutura completa e os perfis/modelos iniciais. `Seed.sql` cadastra o administrador com o e-mail e o hash fornecidos pelo responsável, sem senha padrão.

Para **banco legado existente**, faça backup e valide a atualização numa cópia antes de aplicar:

```powershell
./scripts/Inicializar-Banco.ps1 -DatabaseName GestaoAtraso -AdminEmail novo.admin@exemplo.com -Upgrade
```

A atualização é aditiva: preserva usuários, atrasos e tratativas antigos, cria tabelas novas, normaliza e-mails e substitui triggers por FK. E-mails duplicados ou turmas inválidas interrompem a atualização. Turmas sem classificação recebem Comunidade inicialmente; revise o modelo de ensino após importar o cadastro. Como os dois modelos usam a mesma regra, o limite continua 3 e a tolerância 0.

O histórico antigo não informa calendário completo, matrículas históricas nem presenças pontuais. Por isso permanece nas tabelas legadas e não é transformado em frequência nem alimenta automaticamente os novos contadores. Para importar esse histórico, é necessário conferir esses vínculos com a unidade. Nenhum banco existente é alterado ao simplesmente executar a API.

Iniciar API:

```powershell
dotnet run --project AtlasTech-api/AtlasTech-api --launch-profile http
```

Swagger: http://localhost:5154/swagger. Configuração de produção exige `ConnectionStrings__ConexaoBanco`, `Jwt__Key`, `Jwt__Issuer`, `Jwt__Audience`, `Jwt__ExpirationMinutes`, `Cors__Origins__0` e armazenamento privado persistente em `Documentos__Diretorio`. User Secrets são locais e usados em Development.

Iniciar frontend em outro terminal:

```powershell
cd AtlasTech-web
npm ci
npm run dev
```

`configuracao.env.example` documenta a configuração: `/api` usa o proxy Vite para `http://localhost:5154`. Na publicação, configure `VITE_API_URL` ou um proxy reverso para a API, além de fallback de SPA para `index.html`. Não coloque chaves JWT em variáveis `VITE_*`.

## Primeiro uso

Para preencher o banco configurado com dados fictícios persistentes, execute `./scripts/Inserir-DadosFicticios.ps1`. O comando solicita a senha das novas contas e cria 12 alunos, um professor, um gestor, três turmas, matrículas, agenda de aulas, presenças e acolhimentos com histórico. Use `aluno@exemplo.test`, `professor@exemplo.test` ou `gestor@exemplo.test` no login normal. Não há acesso sem senha nem modo de demonstração. A carga pode ser repetida sem duplicar os registros ou substituir senhas existentes. Os dados ficam no SQL Server e os recursos continuam usando a API real.

A agenda fictícia abrange 14 dias anteriores e 14 posteriores à carga, das 07:30 às 23:59, para permitir testes do QR durante o dia. O dia atual começa sem presenças para testar a leitura. Para uso escolar, ajuste essa agenda aos horários e dias letivos reais.

1. Entre como administrador e cadastre contas de Aluno, Professor, AQV e Coordenação.
2. Cadastre turmas, vincule professores e crie matrículas.
3. Cadastre os dias letivos e horários reais na agenda. Não cadastre feriados; cancele aulas sem frequência antes de coletar presença.
4. AQV/Coordenação/Admin abre a tela QR para a aula da turma; o aluno autenticado lê pelo celular.
5. Professor acompanha liberação, fecha frequência após a aula e recebe as OS da sua turma.
6. AQV/Coordenação registra atendimento, analisa justificativas, conclui com parecer; professor confirma ciência.

Em celulares, a câmera exige contexto seguro HTTPS (localhost é exceção do navegador). QR temporário reduz reutilização, mas uma foto compartilhada dentro da validade ainda pode ser utilizada; confirmação física na portaria continua necessária.

## Estrutura

- `AtlasTech-api/AtlasTech-api/Domain`: entidades escolares e perfis.
- `Models`: contexto EF e compatibilidade com tabelas legadas.
- `Services`: chegada, recorrência, OS, atendimento, documentos, escopo de acesso e indicadores.
- `Controllers`: endpoints separados por funcionalidade; administração restrita.
- `DTO`: contratos de entrada e saída.
- `AtlasTech-web/src/features`: auth, identidade, turmas, presenças, atendimentos, indicadores e componentes compartilhados.
- `src/services/api.js`: URL, JWT, erros HTTP e downloads.
- `Banco de Dados/CriarBancoCompleto.sql`: criação do banco GestaoAtraso e de todas as tabelas, FKs, constraints e índices; sem inserts ou ALTER TABLE.
- `Banco de Dados/GestaoAtraso.sql`: schema completo para banco vazio; sem inserts e sem ALTER TABLE.
- `Banco de Dados/AtualizarLegado.sql`: atualização aditiva, com ALTER TABLE para preservar dados existentes.
- `Banco de Dados/Seed.sql`: perfis, modelos e administrador parametrizado.
- `tests/AtlasTech.Integration`: testes SQL reais e HTTP, sem dados institucionais.

Telas consultam dados reais; não há login simulado nem dependência de mocks. Painéis visíveis atualizam a cada cinco segundos; não há WebSocket. Anexos ficam fora da pasta pública e exigem download autorizado.

## Verificação

```powershell
dotnet build AtlasTech-api/AtlasTech-api -p:OutputPath=obj/implementation-check/
dotnet run --project tests/AtlasTech.Integration -p:OutputPath=obj/integration-run/ -- "$PWD/AtlasTech-api/AtlasTech-api/obj/implementation-check/AtlasTech-api.dll"
cd AtlasTech-web
npm run lint
npm run build
npm run check:sources
```

Os testes criam banco com nome aleatório `AtlasTech_Test_*`, aplicam o SQL completo e removem apenas esse banco e seus arquivos temporários ao terminar. Cobrem expiração/adulteração/revogação de QR, outra turma, idempotência, concorrência, falta, pontos alternados, políticas idênticas de modelos, OS única e novo ciclo, aprovação, anexo sigiloso, RBAC, ciência, invalidação de tokens, seed e atualização legada. Leitura física da câmera e configuração de HTTPS devem ser conferidas no dispositivo de uso.

Os exports do Figma e registros de consolidação permanecem em `AtlasTech-web/figma` e `docs` como referências. O comando direto de scaffold para o LocalDB deste computador está em `AtlasTech-api/AtlasTech-api/SCAFFOLD.md`.
### Atualização do QR geral

Antes de iniciar a nova API em banco existente, execute `Banco de Dados/AtualizarQrGeral.sql` (também incluído em AtualizarLegado.sql e AtualizarCamposGestao.sql). A alteração permite sessão QR sem aula fixa e preserva os registros existentes. `POST /api/qrcode/geral` é exclusivo da gestão; o QR é criado apenas ao clicar em Gerar QR Code e não se renova automaticamente.
## Teste no iPhone pelo Wi-Fi (HTTPS local)

As telas foram revisadas em 320, 390 e 768 px, com cenário adicional de celular na horizontal (844 × 390). O script `AtlasTech-web/scripts/verificar-responsividade.mjs` percorre as rotas dos cinco perfis com dados simulados; defina `PLAYWRIGHT_MODULE` e, se necessário, `ATLAS_VISUAL_URL`. Os relatórios ficam em `TestResults/mobile`.

Para preparar um acesso temporário na mesma rede, na pasta `AtlasTech-web`:

```powershell
./scripts/preparar-https-local.ps1 -Ip SEU_IP_DO_WIFI
npm run dev:mobile
```

O script cria um certificado de servidor de 14 dias, assinado por uma autoridade local de 30 dias. A chave da autoridade é descartada; a chave do servidor e a configuração ficam em `.certificados.local` e `.env.mobile.local`, ignoradas pelo Git e bloqueadas no servidor de arquivos do Vite. Não envie a chave para o celular. Não há instalação automática de certificados nem publicação na internet.

Acesse `http://SEU_IP_DO_WIFI:5180` no Safari do iPhone. Essa porta entrega somente instruções e o certificado **público**. Instale o perfil SENAI Teste Local e habilite a confiança em Ajustes → Geral → Sobre → Ajustes de Confiança de Certificado, conforme https://support.apple.com/pt-br/102390. Depois abra `https://SEU_IP_DO_WIFI:5174`, entre com a conta do aluno e permita a câmera. A API continua em localhost:5154, acessada pelo proxy HTTPS de mesma origem. O servidor HTTP habitual não é alterado.

Ao terminar, remova o perfil local do iPhone e encerre `dev:mobile`. Se o IP do computador mudar ou o certificado vencer, a configuração precisa ser refeita. A rede pode bloquear conexões entre dispositivos; não é necessário desabilitar o firewall nem ignorar avisos de certificado.

## SQL completo do banco

Abra [CriarBancoCompleto.sql](Banco%20de%20Dados/CriarBancoCompleto.sql) no SQL Server Management Studio ou execute com sqlcmd. O arquivo cria GestaoAtraso e suas 17 tabelas, chaves estrangeiras, índices, restrições e dados de referência. Se o banco já existir, o script interrompe antes de alterar qualquer tabela; use AtualizarLegado.sql para atualizar uma base existente. GestaoAtraso.sql permanece como schema utilizado pelo inicializador e Seed.sql configura o administrador sem expor senhas no repositório.

O script completo inclui os campos atuais de turmas e acolhimentos, controle de versões de conta, anexos e sessões de QR geral. Não contém dados pessoais, hashes de contas reais nem a senha temporária de testes.
