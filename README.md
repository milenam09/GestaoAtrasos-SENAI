# Gestão de Atrasos e Tratativas AQV — SENAI 1.34

API .NET 10/EF Core/SQL Server em `AtlasTech-api`, cliente React/Vite em `AtlasTech-web` e scripts SQL em `Banco de Dados`.

## Regras confirmadas

- Comunidade e SEDUC: tolerância zero; qualquer chegada posterior ao início é atraso.
- Cada atraso ou falta não justificado vale um ponto, mesmo em dias alternados. Uma presença pontual não zera pontos.
- A terceira ocorrência inicia uma OS automática. Existe no máximo uma OS aberta por aluno, inclusive quando muda de turma.
- Pontos adicionais são vinculados à OS aberta. Depois do encerramento, três novas ocorrências ainda não vinculadas iniciam outro ciclo. Ocorrências já tratadas nunca são reutilizadas para abrir outra OS.
- Aprovar um documento retira o ponto da ocorrência correspondente; múltiplos documentos não provocam múltiplos descontos. A OS permanece no histórico e precisa de encerramento formal pela equipe.
- Apenas aulas explicitamente cadastradas e não canceladas geram frequência. Após o término, o professor/equipe fecha a frequência; alunos sem chegada recebem falta. Não há job que presuma faltas antes do fechamento.
- O QR dura 30 segundos, é emitido pelo servidor e vinculado a aula, unidade e totem. A reemissão revoga o anterior. O mesmo aluno só pode registrar uma chegada por aula.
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

O script solicita a senha sem exibi-la, gera PBKDF2-SHA256 e grava JWT/conexão nos User Secrets locais. Não existe senha administrativa padrão no repositório. O SQL completo contém apenas schema; dados iniciais ficam em `Seed.sql`.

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

1. Entre como administrador e cadastre contas de Aluno, Professor, AQV e Coordenação.
2. Cadastre turmas, vincule professores e crie matrículas.
3. Cadastre os dias letivos e horários reais na agenda. Não cadastre feriados; cancele aulas sem frequência antes de coletar presença.
4. AQV/Coordenação/Admin abre a tela QR para a aula da turma; o aluno autenticado lê pelo celular.
5. Professor acompanha liberação, fecha frequência após a aula e recebe as OS da sua turma.
6. AQV/Coordenação registra atendimento, analisa justificativas, conclui com parecer; professor confirma ciência.

Em celulares, a câmera exige contexto seguro HTTPS (localhost é exceção do navegador). QR temporário reduz reutilização, mas uma foto compartilhada dentro dos 30 segundos ainda pode ser utilizada; confirmação física na portaria continua necessária.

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

Os exports do Figma e registros de consolidação permanecem em `AtlasTech-web/figma` e `docs` como referências. O scaffold está documentado junto ao `.csproj`; não sobrescreva os mapeamentos de domínio com geração automática.