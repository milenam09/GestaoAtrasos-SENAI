import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const pw=process.env.PLAYWRIGHT_MODULE;
if(!pw)throw Error('Defina PLAYWRIGHT_MODULE para o diretório do Playwright.');
const {chromium}=await import(pathToFileURL(path.join(pw,'index.mjs')));
const browser=await chromium.launch({channel:'msedge',headless:true});
const out=path.resolve(process.env.MOBILE_OUTPUT||'TestResults/mobile');fs.mkdirSync(out,{recursive:true});
const base=process.env.ATLAS_VISUAL_URL||'http://127.0.0.1:5182';
const problems=[],errors=[],results=[];
const nome='João Pedro de Albuquerque e Silva';
const turma={id:1,idTurma:1,sigla:'T1A',curso:'Técnico em Desenvolvimento de Sistemas e Automação Industrial',turno:'Integral',periodo:'2º semestre de 2026',totalAlunos:33,atrasosHoje:3,horarioEntrada:'07:30:00'};
const alunos=[{id:2,matriculaId:10,nome,turma:'T1A',ocorrencias:6,presencas:19,totalRegistros:20,status:'Em atendimento',ultimoAtraso:'2026-12-04'}];
const perfilDados={idUsuario:2,nome,email:'joao.pedro.albuquerque.silva@instituicao.teste.invalid',cpf:'00000000000',telefone:'(11) 99999-9999',dataNascimento:'2006-01-01'};
const resumo={totalAlunos:85,atrasosHoje:12,emAtendimento:4,concluidosHoje:6,turmas:[turma],ranking:[{id:2,nome,turma:'T1A',total:6}],alertas:3,matricula:{...turma,turma:'T1A'},percentualPresenca:96,totalAtrasos:2,totalAtrasosMes:2,ordensAbertas:1,documentosEnviadosMes:1,documentosEmAnalise:1,documentosAprovados:0,pontosAtivos:2,limite:3,statusAtual:'Em alerta'};
const presenca={id:55,aluno:nome,data:'2026-12-04',tipo:'Atraso',horarioPrevisto:'07:30:00',chegadaEm:'2026-12-04T11:00:00Z',minutosAtraso:30,liberacao:'Pendente',justificada:false,versao:'AA=='};
const ordem={id:1,aluno:nome,turma:'T1A',motivo:'Atraso devido ao transporte público na região.',abertaEm:'2026-12-04T11:00:00Z',dataOcorrencia:'2026-12-04',status:'Concluída',prioridade:'Alta',retornoProfessor:'Orientações fornecidas pela equipe.',versao:'AA=='};
const documento={id:'doc1',presencaId:55,nomeOriginal:'comprovante-de-atraso-transporte-publico.pdf',enviadoEm:'2026-12-04T11:00:00Z',status:'Em análise',sigiloso:false,versao:'AA=='};
const rotasAluno=['inicio','presencas','ocorrencias','documentos','perfil','registrar-chegada','registrar-atraso'];
const rotasProf=['inicio','ocorrencias','turmas','turmas/1','alunos','alunos/ranking','relatorios','perfil','aulas','presencas','documentos'];
const rotasGestor=['inicio','ocorrencias','ocorrencias/nova','turmas','turmas/nova','turmas/1','alunos','alunos/ranking','relatorios','perfil','qrcode','aulas','presencas','documentos'];
try{
for(const width of [320,390,768,844]){
 const page=await browser.newPage({viewport:{width,height:width===844?390:844},isMobile:true,hasTouch:true});let role='Aluno';
 page.on('pageerror',e=>errors.push(width+': '+e.message));
 await page.addInitScript(()=>sessionStorage.setItem('atlas-token','x.'+btoa(JSON.stringify({exp:9999999999}))+'.x'));
 await page.route('**/node_modules/.vite/deps*/html5-qrcode.js*',r=>r.fulfill({contentType:'application/javascript',body:`export const Html5QrcodeSupportedFormats={QR_CODE:0}; export class Html5Qrcode{async start(a,b,success){this.timer=setTimeout(()=>success('qr:teste'),100)}async stop(){clearTimeout(this.timer)}clear(){}}`}));
 await page.route('**/api/**',async route=>{const p=new URL(route.request().url()).pathname.replace('/api','');let d=[];
  if(p==='/sessao'&&role==='Visitante')return route.fulfill({status:401,json:{mensagem:'Sessão não autenticada'}});
  if(p==='/sessao')d={...perfilDados,perfil:role};
  else if(p==='/aluno/resumo'||p==='/professor/inicio'||p==='/gestao/resumo')d=resumo;
  else if(p==='/perfil')d=perfilDados;
  else if(p==='/turmas')d=[turma];
  else if(['/professor/turmas','/gestao/turmas'].includes(p))d={items:[turma],total:1,pagina:1,tamanhoPagina:6};
  else if(['/professor/alunos','/gestao/alunos'].includes(p))d={items:alunos,total:1,pagina:1,tamanhoPagina:5};
  else if(['/professor/acolhimentos','/gestao/ordens','/ordens-servico'].includes(p))d={items:[ordem],total:1,pagina:1,tamanhoPagina:5};
  else if(p==='/ordens-servico/1')d={ordem,historico:[],notas:[],presencas:[presenca]};
  else if(p==='/presencas')d={items:[presenca],total:1,pagina:1,tamanhoPagina:50};
  else if(p==='/documentos')d=[documento];
  else if(['/professor/relatorios','/gestao/relatorios'].includes(p))d={total:68,recorrentes:22,concluidos:45,tempoMedioHoras:48,tempoMedioDias:2,porTurma:[{turma:'T1A',total:12},{turma:'T2B',total:8}],motivos:[{motivo:'Atraso',total:40},{motivo:'Justificativa',total:28}],ranking:[{id:2,nome,turma:'T1A',total:6}]};
  else if(p==='/aulas')d=[{id:1,turmaId:1,data:'2026-12-04',inicio:'07:30:00',fim:'12:00:00',cancelada:false,frequenciaFechada:false}];
  else if(p==='/modelos-ensino')d=[{id:1,nome:'Comunidade'}];
  else if(p==='/gestao/matriculas')d=[{id:10,alunoId:2,turmaId:1,aluno:nome,turma:'T1A',curso:turma.curso}];
  else if(p==='/gestao/turmas/1/professores')d=[{id:3,nome:'Mariana Silva'}];
  else if(p==='/Usuario')d=[{...perfilDados,tipoUsuario:1,nomeTipo:'Aluno'}];
  else if(p==='/TipoUsuario')d=[{idTipoUsuario:1,nomeTipo:'Aluno'}];
  else if(p==='/chegadas')d={...presenca,sessaoQrCodeId:'qr-teste'};
  else if(p==='/qrcode/geral')d={token:'qr:teste',codigo:'abcd1234',expiraEm:new Date(Date.now()+900000).toISOString()};
  await route.fulfill({json:d});
 });
 role='Visitante';await page.goto(base+'/login');await page.getByRole('button',{name:'Entrar',exact:true}).waitFor();const loginOverflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);if(loginOverflow)problems.push({width,rota:'login',overflow:true});results.push({width,rota:'login',ok:!loginOverflow});if(width===390)await page.screenshot({path:path.join(out,'login-390.png'),fullPage:true});
 for(const [r,b,rotas] of [['Aluno','aluno',rotasAluno],['Professor','professor',rotasProf],['AQV','aqv',rotasGestor],['Coordenação','coordenacao',rotasGestor],['Administrador','admin',[...rotasGestor,'usuarios']]]){
  role=r;
  for(const rota of rotas){
   const url=base+'/'+b+'/'+rota;
   if(rota==='registrar-atraso'){await page.goto(base+'/'+b+'/registrar-chegada');await page.getByRole('button',{name:'Abrir câmera',exact:true}).click();await page.waitForURL('**/registrar-atraso');}
   else await page.goto(url);
   await page.locator('main h1').waitFor();await page.waitForFunction(()=>![...document.querySelectorAll('main [role=status]')].some(e=>e.textContent.trim()==='Carregando…'));await page.evaluate(()=>document.fonts.ready);
   const alerts=await page.getByRole('alert').allTextContents();if(alerts.length)problems.push({width,rota:b+'/'+rota,alerts});
   const overflow=await page.evaluate(()=>{if(document.documentElement.scrollWidth<=innerWidth+1)return null;return {body:document.documentElement.scrollWidth,viewport:innerWidth,elements:[...document.querySelectorAll('main *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.right>innerWidth+2&&!e.closest('.tabela,nav,table')}).slice(0,8).map(e=>({tag:e.tagName,classe:e.className,w:Math.round(e.getBoundingClientRect().width)}))}});
   if(overflow)problems.push({width,rota:b+'/'+rota,overflow});
   if(width===390||overflow)await page.screenshot({path:path.join(out,b+'-'+rota.replaceAll('/','-')+'-'+width+'.png'),fullPage:true});
   results.push({width,rota:b+'/'+rota,ok:!overflow&&!alerts.length});
  }
 }
 await page.close();console.log(width+'px: revisão concluída.');
}
const report={total:results.length,problems,errors,results};fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({total:results.length,problems,errors},null,2));if(problems.length||errors.length)process.exitCode=1;
}finally{await browser.close();}
