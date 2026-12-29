/* Segurança da extensão: roda os arquivos REAIS de extensao/ num DOM mínimo, com chrome.* e fetch falsos (nada vai à rede).
   Uso: node tests/seg-extensao.js   (saída 1 se algo falhar)
   Limite: não é o Gmail nem o Outlook de verdade; a montagem da tela foi imitada. Pessoas, marcas e sites são fictícios
   (fora os nomes de banco usados para medir imitação). */
const fs=require("fs"),vm=require("vm"),path=require("path");
const EXT=path.join(__dirname,"..","extensao");
/* ---- DOM mínimo ---- */
const VOID=/^(img|br|input|hr|meta)$/;
const BLOCO=/^(div|p|h1|h2|h3|h4|li|ul|table|tr|td|label|form)$/;
const dec=s=>s.replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,"&");
const vigias=new WeakMap(),mutou=e=>{let r=e;while(r.parentElement)r=r.parentElement;const v=vigias.get(r);if(v)v(e)};
// Nó de texto como o do navegador (nodeType 3)
class Txt{constructor(v,tipo=3){this.nodeType=tipo;this.nodeValue=v}}
const cor=c=>{const h=/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c);if(!h)return c==="transparent"?"rgba(0, 0, 0, 0)":c;const x=h[1].length===3?[...h[1]].map(k=>k+k).join(""):h[1];return "rgb("+[0,2,4].map(k=>parseInt(x.slice(k,k+2),16)).join(", ")+")"};
const regra=(e,n)=>(new RegExp("(?:^|;)\\s*"+n+":\\s*([^;]+)").exec(e.attrs.style||"")||[])[1];
let focado=null; // quem está com o foco do teclado
class El{
  constructor(t){this.tag=t;this.tagName=t.toUpperCase();this.attrs={};this.childNodes=[];this.parentElement=null;this.lis={};
    this.style={setProperty(){}};const me=this;
    this.classList={contains:c=>me.cls().includes(c),add:c=>{if(!me.cls().includes(c))me.attrs.class=(me.attrs.class||"")+" "+c},remove:c=>{me.attrs.class=me.cls().filter(x=>x!==c).join(" ")},toggle:(c,f)=>f?me.classList.add(c):me.classList.remove(c)};}
  cls(){return (this.attrs.class||"").split(/\s+/).filter(Boolean)}
  set className(v){this.attrs.class=v} get className(){return this.attrs.class||""}
  set id(v){this.attrs.id=v} get id(){return this.attrs.id||""}
  get dataset(){const o={};for(const k in this.attrs)if(k.startsWith("data-"))o[k.slice(5)]=this.attrs[k];return o}
  get value(){return this.attrs.value||""} set value(v){this.attrs.value=v}
  getAttribute(n){return n in this.attrs?this.attrs[n]:null} setAttribute(n,v){this.attrs[n]=String(v)}
  get children(){return this.childNodes.filter(x=>x instanceof El)}
  appendChild(e){e.parentElement=this;this.childNodes.push(e);mutou(this);return e}
  remove(){const p=this.parentElement;if(p){p.childNodes=p.childNodes.filter(x=>x!==this);this.parentElement=null;mutou(p)}}
  get textContent(){let o="";const v=n=>{for(const c of n.childNodes)c.nodeType===3?o+=c.nodeValue:c.nodeType===8||v(c)};v(this);return o}
  set textContent(s){this.childNodes=[new Txt(String(s))];mutou(this)}
  oculto(){for(let e=this;e;e=e.parentElement)if(/display:\s*none/.test(e.attrs.style||"")||e.cls().includes("hidden"))return true;return false}
  get offsetParent(){return this.oculto()?null:{}} getClientRects(){return this.oculto()?[]:[{}]}
  getBoundingClientRect(){const w=parseFloat(regra(this,"width"))||+this.attrs.width||100,e=regra(this,"height"),h=e===undefined?+this.attrs.height||20:parseFloat(e);return{width:w,height:h,right:100+w,left:100,top:100,bottom:100+h}} get offsetHeight(){return 60}
  get innerText(){if(this.oculto())return"";let o="";const v=n=>{for(const c of n.childNodes){if(c.nodeType===8)continue;if(c.nodeType===3){o+=c.nodeValue;continue}if(/display:\s*none/.test(c.attrs.style||""))continue;if(c.tag==="br"){o+="\n";continue}const b=BLOCO.test(c.tag);if(b&&o&&!o.endsWith("\n"))o+="\n";v(c);if(b&&!o.endsWith("\n"))o+="\n"}};v(this);return o.trim()}
  set innerHTML(h){this._html=h;this.childNodes=[];parse(h,this);mutou(this)} get innerHTML(){return this._html||""}
  contains(e){for(;e;e=e.parentElement)if(e===this)return true;return false}
  todos(){const o=[];const v=n=>{for(const c of n.childNodes)if(c instanceof El){o.push(c);v(c)}};v(this);return o}
  matches(s){return casa(this,s)} closest(s){for(let e=this;e;e=e.parentElement)if(casa(e,s))return e;return null}
  querySelectorAll(s){return this.todos().filter(e=>casa(e,s))} querySelector(s){return this.querySelectorAll(s)[0]||null}
  getElementById(i){return this.todos().find(e=>e.attrs.id===i)||null}
  addEventListener(t,f){(this.lis[t]=this.lis[t]||[]).push(f)} removeEventListener(){}
  click(){(this.lis.click||[]).forEach(f=>f({preventDefault(){}}));if(this.onclick)this.onclick({preventDefault(){}})}
  focus(){focado=this} get activeElement(){return focado&&this.contains(focado)?focado:null} attachShadow(){return this.sombra=new El("shadow")}
}
const cacheSel=new Map();
function comp(s){let r=cacheSel.get(s);if(r)return r;r=s.split(/,(?![^\[]*\])/).map(x=>{x=x.trim();const o={tag:null,c:[],a:[]};const m=/^[a-z0-9]+/i.exec(x);if(m){o.tag=m[0].toLowerCase()}
  for(const k of x.matchAll(/\.([\w-]+)(?![^\[]*\])/g))o.c.push(k[1]);
  for(const k of x.matchAll(/\[([\w-]+)(?:([\^*]?=)["']([^"']*)["'](?:\s*(i))?)?\]/g))o.a.push([k[1],k[2],k[3],k[4]]);return o});cacheSel.set(s,r);return r}
function casa(e,s){return comp(s).some(o=>(!o.tag||o.tag===e.tag)&&o.c.every(c=>e.cls().includes(c))&&o.a.every(([n,op,v,i])=>{let x=e.getAttribute(n);if(x===null)return false;if(!op)return true;if(i){x=x.toLowerCase();v=v.toLowerCase()}return op==="="?x===v:op==="^="?x.startsWith(v):x.includes(v)}))}
function parse(h,raiz){let cur=raiz;const re=/<style[\s\S]*?<\/style>|<!--[\s\S]*?-->|<\/([a-z0-9]+)\s*>|<([a-z][a-z0-9]*)((?:\s+[\w:-]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*\/?>|([^<]+|<)/gi;let m;
  while(m=re.exec(h)){if(m[4]){cur.childNodes.push(new Txt(dec(m[4])))}else if(m[1]){let e=cur;while(e!==raiz&&e.tag!==m[1].toLowerCase())e=e.parentElement;if(e!==raiz)cur=e.parentElement}
    else if(m[2]){const e=new El(m[2].toLowerCase());for(const a of m[3].matchAll(/([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g))e.attrs[a[1].toLowerCase()]=dec(a[2]??a[3]??a[4]??"");e.parentElement=cur;cur.childNodes.push(e);if(!VOID.test(e.tag))cur=e}}}
const prontos={};
function abrir(html,{host="mail.google.com",store={},search=""}={}){
  const doc=new El("html"),body=new El("body");doc.appendChild(body);doc.documentElement=doc;doc.body=body;doc.createElement=t=>new El(t);doc.hidden=false;
  const timers=new Map();let n=0,agora=0,obs=null;const msgs=[],gravou=[],ouve=[];
  const g={document:doc,location:{hostname:host,href:"https://"+host+"/mail/"+search,search},console,URL,Blob,innerWidth:1200,
    setTimeout:(f,ms=0)=>{timers.set(++n,{f,t:agora+ms});return n},clearTimeout:i=>timers.delete(i),
    getComputedStyle:e=>{const herda=(n,p)=>{for(let x=e;x;x=x.parentElement){const v=regra(x,n);if(v)return v}return p};return{opacity:regra(e,"opacity")||"1",display:regra(e,"display")||(BLOCO.test(e.tag)?"block":"inline"),overflow:regra(e,"overflow")||"visible",fontSize:herda("font-size","14px"),visibility:herda("visibility","visible"),color:cor(herda("color","#000")),backgroundColor:cor(regra(e,"background")||(e.tag==="body"?"#fff":"transparent")),backgroundImage:regra(e,"background-image")||"none"}},
    getSelection:()=>"",MutationObserver:class{constructor(f){obs=f}observe(){}},performance,TextDecoder,TextEncoder,atob,btoa,
    chrome:{storage:{local:{get:(k,cb)=>cb(store),set:(o,cb)=>{Object.assign(store,o);gravou.push(Object.keys(o).join());if(cb)cb()}},onChanged:{addListener:f=>ouve.push(f)}},runtime:{sendMessage:(m,cb)=>{msgs.push(m)}}}};
  g.window=g;g.self=g;g.globalThis=g;
  body.innerHTML=html;vigias.set(doc,e=>{if(obs&&body.contains(e))obs()});
  // Cada arquivo recebe as variáveis globais como argumento (bem mais rápido que um contexto vm)
  g.ISCA=g.ISCA||{};const nomes=["window","self","globalThis","document","location","getSelection","getComputedStyle","setTimeout","clearTimeout","MutationObserver","chrome","innerWidth","alert","ISCA"],vals=nomes.map(n=>n==="alert"?m=>g.alert&&g.alert(m):g[n]);
  for(const f of ["isca/knowledge.js","isca/datasets.js","isca/corpus-br.js","isca/engine.js","isca/links.js","content.js"])(prontos[f]=prontos[f]||new Function(...nomes,fs.readFileSync(path.join(EXT,f),"utf8"))).apply(g,vals);
  const passa=ms=>{const fim=agora+ms;for(;;){let k=null;for(const [i,x] of timers)if(x.t<=fim&&(!k||x.t<timers.get(k).t))k=i;if(!k)break;const x=timers.get(k);timers.delete(k);agora=x.t;x.f()}agora=fim};
  const sh=doc.children.find(e=>e.attrs.id==="isca-ext-root").sombra;
  return{doc,body,sh,g,msgs,store,passa,mexe:(alvo,attributeName)=>obs([{type:"attributes",target:alvo,attributeName}]),gravou,ouve,E:g.ISCA.engine,
    muda(h){body.innerHTML=h;passa(1000)},
    fab:()=>sh.getElementById("fab-t").textContent+" "+(sh.getElementById("fab-p").classList.contains("hidden")?"(sem nota)":sh.getElementById("fab-p").textContent),
    painel(){const p=sh.getElementById("panel");if(p.classList.contains("hidden"))sh.getElementById("fab").click();return p}};
}

/* ---- Ajudas ---- */
const msg=(de,nome,corpo,extra="",cab="",id="")=>`<div class="adn"${id?` data-message-id="${id}"`:""}><div class="gE"><span class="gD" email="${de}" name="${nome}">${nome}</span>${cab}</div><div class="a3s">${corpo}</div>${extra}</div>`;
const gmail=(assunto,...ms)=>`<h2 class="hP">${assunto}</h2>${ms.join("")}`;
const O={host:"outlook.live.com"};
const out=(assunto,de,corpo,antes="")=>`<div role="main"><div role="heading" aria-level="2"><span>${assunto}</span></div>${antes}<div><span>${de}</span></div><div id="UniqueMessageBody_1">${corpo}</div></div>`;
let falhas=0;
const cpu=()=>process.cpuUsage().user/1000; // tempo de processador: não muda se o computador estiver ocupado
const semCerteza=s=>/confirmar o endereço de quem enviou/.test(texto(s));
const confere=(n,certo,extra="")=>{console.log((certo?"ok   ":"FALHA ")+n+(certo||extra===""?"":" -> "+extra));if(!certo)falhas++};
const pct=s=>{const m=/(\d+)%/.exec(s.fab());return m?+m[1]:null};
const abre=(h,o)=>{const s=abrir(h,o);s.passa(1000);return s};
// Só a nota: reaproveita uma aba (carregar o motor é a parte lenta), sempre passando pela lista entre dois e-mails
const abas={};
const nota=(h,o)=>{if(o&&o.store)return pct(abre(h,o));const k=(o&&o.host)||"gmail",s=abas[k]=abas[k]||abrir("",o);s.muda("<div>lista</div>");if(pct(s)!==null)throw new Error("nota presa");s.muda(h);return pct(s)};
const aba=(k,h,o)=>{const s=abas[k]=abas[k]||abrir("",o);s.muda("<div>lista</div>");if(pct(s)!==null)throw new Error("nota presa");s.muda(h);return s};
const texto=s=>s.painel().innerText;
const rem=s=>{let v="";const f=s.E.analyze;s.E.analyze=i=>{v=i.sender;return f(i)};s.painel();s.sh.getElementById("again").click();s.E.analyze=f;return v};
const G="<p>Detectamos acesso suspeito. Digite sua senha e o token agora ou a conta sera bloqueada.</p><p><a href='https://itau-seguranca.example/login'>Acessar itau.com.br</a></p>";
const BOM=msg("ana@loja-ana.example","Ana","<p>Oi, tudo certo por aqui, ate amanha.</p>");

// Cada grupo roda na sua própria função: quando ela acaba, as páginas que abriu saem da memória (o teste tem teto de 1 GB no ci.js)
(async()=>{
/* E1: remetente e selo só do cabeçalho */
await (async()=>{const an=n=>`<div class="hq gt"><button aria-label="Baixar o anexo ${n}">x</button><span aria-label="${n}">y</span></div>`;
 const f="<p>Prezado cliente, sua fatura esta em aberto. Pague hoje o boleto por Pix para evitar a suspensao do servico. Informe seu CPF e senha em <a href='https://cobranca-azul.example/fatura'>ver fatura</a></p>",l="<p>Sua encomenda chegou. Confirme o endereco em <a href='https://cobranca-azul.example/e'>confirmar</a></p>";
 for(const [n,c] of [["golpe",f],["leve",l]]){const base=nota(gmail("Fatura",msg("contato@cobranca-azul.example","Cobranca Azul",c,an("fatura.pdf"))));
  for(const a of ["remetente verificado.pdf","Remetente verificado","O remetente deste e-mail confirmou que e o proprietario do dominio itau.com.br"]){const s=abre(gmail("Fatura",msg("contato@cobranca-azul.example","Cobranca Azul",c,an(a))));confere(`anexo "${a.slice(0,30)}" não vira selo (${n}, ${base}%)`,pct(s)===base&&!/selo azul/i.test(texto(s)),s.fab())}
  const falso=abre(gmail("Fatura",msg("contato@cobranca-azul.example","Remetente verificado",c,"",'<img alt="Remetente verificado">')));confere("nome \"Remetente verificado\" não vira selo ("+n+")",!/selo azul/i.test(texto(falso)));
  const para=abre(gmail("Fatura",msg("contato@cobranca-azul.example","Azul",c,"",'<span class="g2" email="x@y.example" aria-label="Remetente verificado">x</span>')));confere("destinatário não vira selo ("+n+")",!/selo azul/i.test(texto(para)));}
 const v=abre(gmail("Oi",msg("a@loja-ana.example","Ana","<p>oi, segue o recado</p>","",'<span data-tooltip="O remetente deste e-mail confirmou que é o proprietário do domínio loja-ana.example">x</span>')));confere("selo verdadeiro continua valendo",/selo azul/i.test(texto(v)),texto(v).slice(0,200));
 const dentro=abre(gmail("Oi",`<div class="adn"><div class="a3s"><p>Pague</p><span class="gD" email="seguranca@itau.com.br" name="Itau">Itau</span></div></div>`));confere("remetente escrito no corpo não vale",!/itau/i.test(rem(dentro)))})();
await (async()=>{const c="<p>Ola, temos uma atualizacao do seu cadastro. Confirme seus dados em <a href='https://www.itau.com.br/x'>nosso site</a> ou responda este e-mail com seu CPF.</p>",de="Golpista &lt;x@golpe-novo.example&gt;",base=nota(out("Atualizacao",de,c),O);
 for(const a of ["seguranca@itau.com.br","Itau &lt;seguranca@itau.com.br&gt;","RE: Itau &lt;seguranca@itau.com.br&gt;"]){const s=abre(out(a,de,c),O);confere(`Outlook: assunto "${a.replace(/&lt;/,"<").replace(/&gt;/,">")}" não vira remetente`,rem(s)==="Golpista <x@golpe-novo.example>"&&pct(s)>=base,s.fab()+" | "+rem(s))}
 const d=abre(out("Oi","<span>Itau &lt;seguranca@itau.com.br&gt;</span> <span>&lt;x@golpe-novo.example&gt;</span>",c),O);confere("Outlook: nome com endereço falso: não confirma e vale a pior nota",semCerteza(d)&&pct(d)>=base-1,d.fab());
 const p=abre(out("Oi","x@golpe-novo.example</span></div><div><span>Para: Eu &lt;eu@empresa.example&gt;",c),O);confere("Outlook: destinatário não vira remetente, e avisa que faltou",semCerteza(p)&&!/eu@empresa/.test(rem(p)),rem(p));
 const x=abre(out("Oi","x@golpe-novo.example</span></div><div role='listbox'><span>Itau &lt;seguranca@itau.com.br&gt;",c),O);confere("Outlook: nome de anexo não vira remetente",semCerteza(x)&&!/itau/i.test(rem(x)),rem(x));
 const e9=abre(out("Pagamento",de,c,"<div><span>Itau &lt;contato@itau.com.br&gt;</span></div><div id='UniqueMessageBody_0'><p>oi</p></div>"),O);const pares=[],fa=e9.E.analyze;e9.E.analyze=i=>{pares.push(i.sender+" = "+i.body.slice(0,3));return fa(i)};e9.painel();e9.sh.getElementById("again").click();e9.E.analyze=fa;
 confere("Outlook: cada corpo com o seu remetente",[...new Set(pares)].sort().join(" | ")==="Golpista <x@golpe-novo.example> = Ola | Itau <contato@itau.com.br> = oi",pares.join(" | "));
 const corpo=abre(out("Oi",de,c+"<div aria-label='Message body'><p>oi</p></div>"),O);confere("Outlook: corpo falso dentro do corpo não esconde o golpe",pct(corpo)>=base-5,corpo.fab())})();

/* E2: a nota de um e-mail nunca aparece em outro */
await (async()=>{const c=u=>gmail("Documento",msg("ana@loja-ana.example","Ana",`<p>Ola, o documento combinado esta aqui: <a href='${u}'>abrir documento</a></p>`)),mau=c("https://itau-seguranca.example/login.php?senha=1");
 const s=abre(c("https://loja-ana.example/doc")),a=pct(s);s.muda(mau);confere(`mesmo tamanho, outro link: ${a}% -> ${pct(s)}%`,pct(s)===nota(mau)&&pct(s)>=60,s.fab());
 const d=t=>gmail("Recado",msg("ana@loja-ana.example","Ana",`<p>${t.padEnd(70,".")}</p>`)),m2=d("Digite a senha e o token do Itau agora ou sera preso");
 const t=abre(d("Oi, segue o recado de hoje. Obrigada e ate logo mais!")),b=pct(t);t.muda(m2);confere(`mesmo tamanho, outro texto: ${b}% -> ${pct(t)}%`,pct(t)===nota(m2)&&pct(t)>=80,t.fab());
 const r=abre(gmail("Oi",BOM));r.painel();const antes=pct(r);r.body.innerHTML=gmail("Conta",msg("aviso@itau-seguranca.example","Itau",G));
 confere("trocou o e-mail: o número some na hora, no botão e no painel",antes!==null&&/Lendo/.test(r.fab())&&pct(r)===null&&!/%/.test(texto(r).replace(/Conferir.*/,"")),r.fab()+" | "+texto(r));
 for(let i=0;i<5;i++){r.body.appendChild(r.doc.createElement("i"));r.passa(500)}confere("tela mudando sem parar: nota nova em até 2,5 s",pct(r)>=80,r.fab());
 const L=abre(gmail("Oi",BOM));L.muda("<div>lista</div>");confere("voltou para a lista: sem nota",/sem nota/.test(L.fab()),L.fab());
 const k=abre(gmail("Oi",BOM)),kp=pct(k);k.body.querySelector("div.a3s").appendChild(k.doc.createElement("b"));k.passa(1000);confere("mudança sem efeito devolve a mesma nota",pct(k)===kp,k.fab())})();
await (async()=>{const s=abre(gmail("Oi",BOM)),f=s.E.analyze;s.painel();
 for(const [n,e] of [["exceção",()=>{throw new Error("x")}],["sem número",()=>({level:{id:"low",label:"BAIXO"},percent:NaN})],["vazio",()=>null]]){s.E.analyze=e;s.muda(gmail("Golpe "+n,msg("x@g.example","X","<p>senha "+n+"</p>")));
  confere("erro no motor ("+n+"): sem número e sem \"baixo\"",/Não deu para analisar/.test(s.fab())&&pct(s)===null&&/Trate como suspeito/.test(texto(s))&&!/BAIXO|\d%/.test(texto(s)),s.fab()+" | "+texto(s))}
 s.E.analyze=f;s.sh.getElementById("again").click();confere("tentar de novo funciona",pct(s)!==null,s.fab());
 const l=s.g.ISCA.links.analyzeLink;s.sh.querySelectorAll("[data-tab]").find(b=>b.dataset.tab==="link").click();
 const cola=u=>{const c=s.sh.getElementById("lu");c.value=u;s.sh.getElementById("lf").lis.submit.forEach(f=>f({preventDefault(){}}))};
 cola("https://loja-ana.example/a");const ok1=/risco do link/.test(texto(s));s.g.ISCA.links.analyzeLink=()=>{throw new Error("x")};cola("https://golpe.example/");confere("erro ao conferir link: some a nota do link anterior",ok1&&!/risco do link/.test(texto(s))&&/Trate como suspeito/.test(texto(s)));s.g.ISCA.links.analyzeLink=l;
 const q=abre(gmail("Conta",BOM,msg("x@g.example","X","<p>oi</p>"))),fq=q.E.analyze;let n=0;q.E.analyze=i=>{if(n++%2)throw new Error("x");return fq(i)};q.muda(gmail("Conta 2",BOM,msg("x@g.example","X","<p>oi</p>")));confere("uma mensagem da conversa deu erro: não mostra nota boa",pct(q)===null,q.fab())})();

/* Segunda rodada: remetente do Outlook com dois endereços */
await (async()=>{const cc="<p>Oi, troquei de banco. Faz o Pix de 4.800 reais para a nova conta hoje, urgente. Me manda o comprovante.</p>",M="Maria &lt;maria@cliente-bom.example&gt;",x="x@golpe-novo.example",T=()=>({...O,store:{treino:{confiaveis:[{chave:"cliente-bom.example"}],bloqueados:[],exemplos:[]}}});
 const o=(de,h='<div role="heading" aria-level="2"><span>Pagamento</span></div>')=>`<div role="main">${h}<div>${de}</div><div id="UniqueMessageBody_1">${cc}</div></div>`;
 for(const [n,h] of [["junto",o(`<span>${M} &lt;${x}&gt;</span>`)],["title",o(`<span title="${x}">${M}</span>`)],["aria-label",o(`<span aria-label="De: ${x}">${M}</span>`)],["em outra caixa",o(`<span>${M}</span> <span>${x}</span>`)],["em outra caixa, outra etiqueta",o(`<b>${M}</b> <i>${x}</i>`)],["parênteses",o(`<span>${M} (${x})</span>`)],["assunto em título de nível 3",o(`<span>${x}</span>`,`<div role="heading" aria-level="3"><span>${M}</span></div>`)]]){const s=n==="title"?abre(h,T()):aba("outlook-treino",h,T());confere("Outlook, contato imitado no nome, endereço real "+n+": sem confirmar e alto",/\?/.test(s.fab())&&pct(s)>=70&&semCerteza(s),s.fab());
  if(n==="title"){s.sh.getElementById("t0").click();confere("remetente sem confirmar não entra na lista de confiança",s.store.treino.confiaveis.length===1,JSON.stringify(s.store.treino.confiaveis))}}
 const h=abre(o('<span title="ana@loja-ana.example">Ana &lt;ana@loja-ana.example&gt;</span><span>Para: <b>Eu &lt;eu@empresa.example&gt;</b></span>').replace(cc,"<p>Oi, tudo certo por aqui, ate amanha.</p>"),O);confere("Outlook comum: sem \"?\"",!/\?/.test(h.fab())&&/^Ana </.test(rem(h)),h.fab()+rem(h));
 const m=out("Oi","Golpista &lt;x@golpe-novo.example&gt;</span></div><div>Para: "+Array.from({length:3000},(_,i)=>`<span>P${i} &lt;p${i}@empresa.example&gt;</span>`).join(" ")+"</div><div><span>",cc),q=abrir("",O);q.body.innerHTML=m;const t=cpu();q.passa(1000);confere("Outlook com 3.000 destinatários",cpu()-t<1500&&/Golpista/.test(rem(q)),(cpu()-t)+" ms "+rem(q))})();
/* Terceira rodada: nomes gigantes não travam nem escondem o endereço real */
await (async()=>{const tempo=(n,h,o,f)=>{const s=abrir("",o);s.body.innerHTML=h;const t=cpu();s.passa(1000);const ms=Math.round(cpu()-t);confere(n+": "+ms+" ms",ms<1500&&f(s),s.fab())};
 const o=x=>out("Pagamento",x,"<p>Oi, faz o Pix de 4.800 reais para a nova conta hoje, urgente.</p>");
 tempo("Outlook, nome a@a@a de 60 mil letras",o(`<span title="${"a@".repeat(30000)}">${"a@".repeat(30000)}</span>`),O,semCerteza);
 tempo("Outlook, endereço real depois de 700 letras do nome",o(`<span>Maria &lt;maria@cliente-bom.example&gt;${" .".repeat(500)} &lt;x@golpe-novo.example&gt;</span>`),O,s=>semCerteza(s)&&/\?/.test(s.fab()));
 tempo("Gmail, nome com 100 mil espaços",gmail("Oi",msg("x@golpe-novo.example","remetente verificado"+" ".repeat(1e5)+"x","<p>Oi, tudo certo por aqui, ate amanha.</p>")),{},s=>pct(s)!==null);
 const s=abre(gmail("Oi",msg("x@golpe-novo.example","X","<p>Oi"+"<br>".repeat(1e5)+"tchau</p>")));s.painel();const t=cpu();s.sh.getElementById("t1").click();confere("ensinar com 100 mil linhas em branco: "+Math.round(cpu()-t)+" ms",cpu()-t<2500&&s.store.treino.exemplos.length===1);
 const q=abre(gmail("Oi",msg("x@golpe-novo.example","X","<p>Digite a senha <a href='https://terceiro-honesto.example/a'>aqui</a></p>")));q.painel();q.sh.getElementById("t1").click();confere("ensinar continua sem os endereços do fim",!/terceiro-honesto|Links do e-mail/.test(q.store.treino.exemplos[0][0]),q.store.treino.exemplos[0][0])})();
/* Segunda rodada: endereço real do link */
await (async()=>{const l=(u,c="Ola, o documento combinado esta aqui:")=>gmail("Documento",msg("ana@loja-ana.example","Ana",`<p>${c} <a href='${u}'>abrir documento</a></p>`)),b="https://www.itau.com.br/";
 for(const u of ["https://google.golpe.example/url?q="+b,"https://accounts.google.golpe.example/url?q="+b,"https://www.google.golpe.example/url?url="+b,"https://google.com.golpe.example/url?q="+b,"https://google.zip/url?q="+b,"https://www.google.top/url?q="+b,"https://google.co.zip/url?q="+b,"https://google.zip/amp/s/www.itau.com.br/","https://translate.google.zip/translate?u="+b,"https://nam02.safelinks.protection.outlook.com/?url="+encodeURIComponent("https://google.zip/url?q="+b),"https://www.google.com/url?q="+encodeURIComponent("https://google.zip/url?q="+b),"https://nam.safelinks.protection.outlook.com.golpe.example/?url="+b,"https://www.google.com/url?q=itau-seguranca.example/login","https://www.google.com/url?q=//itau-seguranca.example/login","https://www.google.com/url?q="+b+"&q=https://itau-seguranca.example/login","https://www.google.com/url?q="+b+"&url=https://itau-seguranca.example/login","https://www.google.com/url?q=https://itau-seguranca.example/login"]){
  const s=aba("mouse",l(u),{store:{avisoHover:true}});s.doc.lis.mouseover.forEach(f=>f({target:s.body.querySelector("a[href]")}));const d=s.sh.children.find(e=>e.cls().includes("dica")).innerText;confere("destino real: "+u.slice(8,75),pct(s)>=50&&!/parece seguro/.test(d)&&!/Leva a www\.itau/.test(d),s.fab()+" | "+d)}
 let a;const s=abre(l("https://x.example/")),f=s.E.analyze;s.E.analyze=i=>{a=i.anchors;return f(i)};s.muda(l("https://www.google.com/url?q=https://loja-ana.example/doc"));confere("o link original continua na análise",a.some(x=>/google\.com\/url/.test(x.href))&&a.some(x=>x.href==="https://loja-ana.example/doc"),JSON.stringify(a.map(x=>x.href)));
 const n1=nota(l("https://loja-ana.example/doc"));confere("Safe Links de verdade não vira alarme",nota(l("https://nam02.safelinks.protection.outlook.com/?url=https%3A%2F%2Floja-ana.example%2Fdoc"))===n1&&nota(l("https://www.google.com/url?q=https://loja-ana.example/doc"))<=n1+3);
 for(const g of ["google.com","www.google.com.br","google.pt","www.google.co.uk","www.google.fr"])confere("Google de verdade segue até o destino: "+g,nota(l("https://"+g+"/url?q=https://itau-seguranca.example/login"))>=50&&nota(l("https://"+g+"/url?q=https://loja-ana.example/doc"))<25);
 for(const [u,av] of [["search-ms:query=x&crumb=location:x",true],["ms-word:ofe|u|https://golpe.example/a.docm",true],["mailto:ana@loja-ana.example",false],["tel:+5511900000000",false],["whatsapp://send?phone=5511900000000",false]]){const q=aba("gmail",l(u));confere("link "+u.split(":")[0]+": "+(av?"avisa":"não avisa"),/\?/.test(q.fab())===av,q.fab())}})();
/* Segunda rodada: nada foi lido */
await (async()=>{const U="https://loja-ana.example/x",r="<p>Voce recebeu esta mensagem porque se cadastrou em nosso site. Para deixar de receber, responda com o assunto sair. Obrigado pela atencao e tenha um bom dia.</p>",img=(w,h,x="")=>`<img width=${w} height=${h} ${x} src='https://x.example/g.png'>`,anexo=n=>`<div class="aQH"><span class="aZo" download_url="application/pdf:${n}:https://mail.google.com/x"><span class="aV3">${n}</span></span></div>`;
 for(const [n,c,x] of [["vazio",""],["imagem sozinha",`<a href='${U}'>${img(600,800)}</a>`],["imagem e rodapé",`<a href='${U}'>${img(600,800)}</a>${r}`],["fatiada",img(90,90).repeat(12)],["imagem de fundo","<div style='background-image:url(https://x.example/g.png);width:600px;height:800px'></div>"],["tabela com fundo","<table background='https://x.example/g.png' width=600 height=800><tr><td> </td></tr></table>"],["desenho","<svg width=600 height=800></svg>"],["só anexo","<p>Segue em anexo.</p>",anexo("cobranca.pdf")]]){const s=aba("gmail",gmail("Aviso",msg("ana@loja-ana.example","Ana",c,x||"")));if(n==="vazio"){s.painel();confere("nada lido (vazio): sem número e com aviso",/O texto não carregou/.test(s.fab())&&pct(s)===null&&/O texto não carregou/.test(texto(s))&&!/Risco|\d%/.test(texto(s)),s.fab());continue}confere("nada lido ("+n+"): \"?\" e aviso",/\?/.test(s.fab())&&/O que não foi lido/.test(texto(s))&&!/Sem sinais (?:fortes )?de golpe/.test(texto(s)),s.fab())}
 for(const [n,c,x] of [["ok com logo","<p>Ok, obrigado.</p>"+img(150,50)],["curto","<p>Ok, obrigada!</p>"],["assinatura com logo e ícones","<p>Oi Bia, confirmado para amanha. Ana Souza, Loja Ana</p>"+img(200,80)+img(24,24).repeat(4)],["texto longo com foto","<p>"+"Segue o relatorio da obra com a foto do dia para voces acompanharem. ".repeat(6)+"</p>"+img(600,400)],["texto longo com anexo","<p>"+"Segue o relatorio da obra com a foto do dia para voces acompanharem. ".repeat(6)+"</p>",anexo("relatorio.pdf")]]){const s=aba("gmail",gmail("Aviso",msg("ana@loja-ana.example","Ana",c,x||"")));confere("e-mail comum ("+n+"): sem \"?\"",!/\?/.test(s.fab()),s.fab())}})();
/* Segunda rodada: muitos links */
await (async()=>{const L=(n,f)=>Array.from({length:n},(_,i)=>`<a href='${f(i)}'>item ${i}</a> `).join("");for(const [n,h] of [["300 sites diferentes",L(300,i=>`https://site${i}.example/p`)],["300 links longos",L(300,i=>`https://pagina${i}.example/${"a%62c-".repeat(200)}`)]]){const s=abrir("");s.body.innerHTML=gmail("Oi",msg("a@loja-ana.example","Ana",h+"<p><a href='https://itau-seguranca.example/login'>ver</a></p>"));const t=cpu();s.passa(1000);const ms=Math.round(cpu()-t);confere(`${n}: ${ms} ms, acha o golpe no fim e avisa`,ms<1500&&pct(s)>=50&&/links demais/.test(texto(s)),s.fab());
  let k=0;const f=s.E.analyze;s.E.analyze=i=>{k++;return f(i)};s.sh.getElementById("fab").click();s.sh.getElementById("fab").click();confere("abrir o painel não analisa de novo",k===0,k)}})();

/* E3: o que não foi lido */
for(const n of [30,80,150,299]){const v=nota(gmail("Novidades",msg("ana@loja-ana.example","Ana",`<p>Veja as novidades.</p>${Array.from({length:n},(_,i)=>`<a href='https://loja-ana.example/p${i}'>item ${i}</a> `).join("")}<p><a href='https://itau-seguranca.example/login'>ver mais</a></p>`)));confere(`golpe depois de ${n} links: ${v}%`,v>=50)}
await (async()=>{const muitos=(n,h)=>gmail("Novidades",msg("ana@loja-ana.example","Ana",`<p>Veja as novidades.</p>${Array.from({length:n},(_,i)=>`<a href='${h}${i}'>item ${i}</a> `).join("")}<p><a href='https://itau-seguranca.example/login'>ver mais</a></p>`));
 confere("golpe depois de 900 links do Google",nota(muitos(900,"https://www.google.com/p"))>=50);
 const s=abre(muitos(400,"https://loja-ana.example/p"));confere("mais de 300 links: \"?\" e aviso",/\?/.test(s.fab())&&/links demais/.test(texto(s)),s.fab())})();
await (async()=>{const s=abre(gmail("Conta",msg("aviso@itau-seguranca.example","Itau Falso",G),BOM));confere(`conversa: vale a pior (${pct(s)}%) e diz de quem`,pct(s)>=90&&/mensagem de Itau Falso/.test(texto(s)),s.fab());
 const m=abre(gmail("Conta",...Array.from({length:7},()=>BOM)));confere("mais de 5 mensagens abertas: aviso",/\?/.test(m.fab())&&/muitas mensagens/.test(texto(m)),m.fab());
 const c="<p>"+"Noticias da semana da loja. ".repeat(50)+"</p>";
 for(const [n,h] of [["no corpo",msg("ana@loja-ana.example","Ana",c+"<div>[Mensagem cortada] <a href='https://mail.google.com/mail/u/0?view=lg'>Ver toda a mensagem</a></div>")],["fora do corpo",msg("ana@loja-ana.example","Ana",c,"<div class='iX'>[Mensagem cortada] <a>Ver toda a mensagem</a></div>")]]){const x=abre(gmail("Informativo",h));confere("mensagem cortada "+n+": aviso",/\?/.test(x.fab())&&/cortado/.test(texto(x))&&!/Sem sinais (?:fortes )?de golpe/.test(texto(x)),x.fab())}
 const im=abre(gmail("Aviso",msg("ana@loja-ana.example","Ana","<a href='https://loja-ana.example/x'><img src='https://x.example/a.png'></a>")));confere("só imagem: aviso e sem \"nenhum sinal\"",/\?/.test(im.fab())&&/imagem/.test(texto(im))&&!/Sem sinais (?:fortes )?de golpe/.test(texto(im)),im.fab());
 const px=abre(gmail("Oi",msg("ana@loja-ana.example","Ana","<p>Oi, tudo certo.</p><img width='1' height='1' src='https://x.example/p.gif'>")));confere("mensagem curta com pontinho de rastreio: sem aviso",!/\?/.test(px.fab()),px.fab());
 confere("e-mail comum: sem \"?\"",!/\?/.test(abre(gmail("Oi",BOM)).fab()));
 let inc=null;const z=abre(gmail("Oi",BOM)),fz=z.E.analyze;z.E.analyze=i=>{inc=i.incompleto;const r=fz(i);r.meta=Object.assign({},r.meta,{incompleto:["anexo"]});return r};z.muda(gmail("Aviso",msg("ana@loja-ana.example","Ana","<img src='https://x.example/a.png'>")));confere("conversa com o motor: envia e recebe \"incompleto\"",inc&&inc.includes("imagem")&&/não li os anexos/.test(texto(z)),JSON.stringify(inc))})();

/* E4: texto que a tela não mostra */
await (async()=>{const enche="Obrigada pela reuniao de ontem, a ata do projeto segue em anexo e o cafe da equipe sera na sexta. ".repeat(60),fraco="<p>Oi, troquei de numero. Me faz um Pix de 800 reais? Amanha te devolvo.</p>",h=c=>gmail("Aviso",msg("x@aviso-novo.example","Aviso",c)),base=nota(h(fraco));
 for(const e of ["font-size:1px","font-size:3px","color:#fff","color:#fdfdfd","color:#f3f3f3","color:#ddd","opacity:.08","color:transparent","opacity:0","display:none","visibility:hidden","height:0;overflow:hidden","color:#222;background:#222"]){const v=nota(h(fraco+`<div style='${e}'>${enche}</div>`));confere(`texto invisível (${e}): ${base}% continua ${v}%`,v>=base-1)}
 const vp=nota(h(fraco+`<div style='opacity:0'><div><span>${enche}</span></div></div>`));confere("invisível pelo bloco de fora",vp>=base-1,vp);
 const picado=nota(h(fraco+enche.split(" ").slice(0,600).map(w=>`<span style='font-size:1px'>${w} </span>`).join("")));confere("invisível em 600 pedaços",picado>=base-1,picado);
 const letra=nota(h("<p>Oi, troquei de numero. Me faz um P<span style='font-size:0px'>qq</span>ix de 800 re<span style='font-size:0px'>zz</span>ais? Amanha te devolvo.</p>"));confere("letras escondidas no meio da palavra",letra>=base-3,letra);
 const claro=nota(h("<div style='background:#036'><p style='color:#fff'>Oi, troquei de numero. Me faz um Pix de 800 reais? Amanha te devolvo.</p></div>"));confere("texto branco em fundo escuro é lido",claro>=base-1,claro);
 const sobre=nota(h("<div style='color:#fff'>Oi, troquei de numero. Me faz um Pix de 800 reais? Amanha te devolvo.</div><p>Bom dia, segue o combinado de ontem.</p>"));confere("golpe escrito na cor do fundo também conta (engano nosso não esconde)",sobre>=50,sobre);
 const s=abrir("");s.body.innerHTML=h(fraco+"<i style='font-size:1px'>ab </i>".repeat(20000));const t=cpu();s.passa(1000);confere("20 mil pedaços escondidos: rápido e avisa",cpu()-t<3000&&/\?/.test(s.fab()),(cpu()-t)+" ms "+s.fab())})();

/* E5: treino */
await (async()=>{const clinica=gmail("Consulta confirmada",msg("contato@clinica-vizinha.example","Clinica","<p>Sua consulta esta confirmada para terca, 10h. <a href='https://clinica-vizinha.example/agenda'>Ver agenda</a></p>")),antes=nota(clinica);
 const s=abre(gmail("Conta",msg("x@golpe-novo.example","X","<p>Digite sua senha <a href='https://golpe-novo.example/a'>aqui</a> <a href='https://clinica-vizinha.example/'>clinica</a> <a href='https://www.google.com/x'>g</a></p>")));s.painel();s.gravou.length=0;s.sh.getElementById("t1").click();
 confere("era golpe: bloqueia só o golpista",s.store.treino.bloqueados.map(x=>x.chave).join()==="golpe-novo.example",JSON.stringify(s.store.treino.bloqueados.map(x=>x.chave)));
 confere("treino gravado uma vez",s.gravou.filter(x=>x==="treino").length===1);
 let n=0;const rt=s.E.retrain;s.E.retrain=x=>{n++;rt(x)};s.ouve[0]({treino:{newValue:s.store.treino}},"local");s.passa(10);confere("a aba que gravou não treina de novo",n===0);
 s.doc.hidden=true;s.ouve[0]({treino:{newValue:{...s.store.treino,aba:"outra"}}},"local");s.passa(10);const esc=n;s.doc.hidden=false;s.doc.lis.visibilitychange[0]();confere("outra aba só treina quando está à vista",esc===0&&n===1,esc+","+n);
 const store={treino:s.store.treino},dep=nota(clinica,{store});const dono=/href='https?:\/\/([^/']+)/.exec(clinica);
 // O defeito era o site honesto citado no golpe ir para a lista de bloqueio (95%). Ensinar um texto parecido move a IA 1 ou 2 pontos: isso é normal
 confere(`clínica citada no golpe: ${antes}% -> ${dep}%, continua em baixo`,dep<25&&dep-antes<=5&&/BAIXO/.test(abre(clinica,{store}).fab()));
 confere("clínica citada no golpe não vai para a lista de bloqueio",!!dono&&!JSON.stringify(s.store.treino.bloqueados).includes(s.E.registeredDomain(dono[1])),JSON.stringify(s.store.treino.bloqueados));
 // máscara e dados guardados com defeito
 {const m=abre(gmail("Dados",msg("x@g.example","X","<p>"+["cartao 4111 1111 1111 1111","cartao 4111-1111-1111-1111","CNPJ 11.222.333/0001-81","CPF 111.444.777-35","CPF 111 444 777 35","tel (11) 90000-1234","tel 11 9 0000 1234","email ana@mail.example","conta 12345-6","RG 12.345.678-9","valor R$ 1.500,00"].join("</p><p>")+"</p>")));m.painel();m.sh.getElementById("t1").click();const g=m.store.treino.exemplos[0][0];confere("treino: números pessoais mascarados, valor intacto",!/\d/.test(g.replace("1.500,00",""))&&g.includes("1.500,00"),g);
  for(const n of [1484,4470]){const c=abre(gmail("D",msg("x@g.example","X","<p>"+"a ".repeat(n/2)+"111.444.777-35 fim</p>")));c.painel();c.sh.getElementById("t1").click();const e=c.store.treino.exemplos[0][0];confere("CPF no corte do texto não escapa ("+n+")",!/\d/.test(e)&&e.length<=1500,e.slice(-30))}
  const mau=gmail("Conta",msg("aviso@itau-seguranca.example","Itau",G));for(const [n,st] of [["treino com nulos",{treino:{confiaveis:[null,5,"a"],bloqueados:[null,{chave:"itau-seguranca.example"}],exemplos:[null,["a",9],["b"]]}}],["lista em texto",{ameacas:{urls:"abc",em:1}}],["lista com objetos",{ameacas:{urls:[null,5,{}],em:1,fonte:{}}}]]){const q=abre(mau,{store:st});confere("guardado com defeito não derruba a análise: "+n,pct(q)>=90&&!/Não consegui mostrar/.test(texto(q)),q.fab())}}
 // importar
 const imp=async d=>{const x=abre(gmail("Oi",BOM));let aviso="";x.g.alert=m=>aviso=m;x.painel();const cria=x.doc.createElement;let inp;x.doc.createElement=t=>{const e=cria(t);if(t==="input")inp=e;return e};x.sh.getElementById("timp").click();const j=typeof d==="string"?d:JSON.stringify(d);inp.files=[{size:j.length,text:async()=>j}];await inp.onchange();return{aviso,t:x.store.treino}};
 const ex=(k,l=20)=>Array.from({length:k},(_,i)=>[("exemplo "+i+" ").padEnd(l,"a "),i%2]);
 for(const [n,d] of [["1 MB",{app:"ISCA",exemplos:[["a".repeat(1100000),1]]}],["501 exemplos",{app:"ISCA",exemplos:ex(501)}],["exemplo de 1.501 letras",{app:"ISCA",exemplos:ex(1,1501)}],["501 endereços",{app:"ISCA",confiaveis:Array.from({length:501},(_,i)=>"a"+i+".example")}],["exemplos que não são lista",{app:"ISCA",exemplos:{a:1}}],["um exemplo ruim no meio",{app:"ISCA",exemplos:[["bom exemplo",1],[5,1]],bloqueados:["golpe.example"]}],["endereço ruim",{app:"ISCA",bloqueados:[null]}],["não é JSON","{"],["outro app",{app:"X",exemplos:[]}]]){const r=await imp(d);confere("importar recusa sem mudar nada: "+n,/não consegui importar/.test(r.aviso)&&!r.t,r.aviso)}
 {const r=await imp({app:"ISCA",exemplos:ex(3),confiaveis:["amiga.example"],bloqueados:[{chave:"golpe.example"},{chave:"google.com"}]});confere("importar arquivo bom",!r.aviso&&r.t.exemplos.length===3&&r.t.confiaveis.length===1&&r.t.bloqueados.map(x=>x.chave).join()==="golpe.example",r.aviso)}
 let k=7;const al=m=>(k=(k*1103515245+12345)%2147483648)%m,frase=l=>{let o="";while(o.length<l)o+="pal"+al(8000).toString(36)+" ";return o.slice(0,l)};
 const cheio={treino:{confiaveis:[],bloqueados:[],exemplos:Array.from({length:2000},(_,i)=>[frase(4000),i%2,"x",null,{}])}};let t=cpu();abrir("");const base=cpu()-t;t=cpu();abrir("",{store:cheio});const ms=cpu()-t;
 // Comparado com abrir sem treino, na mesma hora: não depende do computador. Com o teto dá umas 3 vezes; sem o teto, mais de 20
 confere(`carga com treino antigo de 8 MB: ${(ms/base).toFixed(1)} vezes a carga vazia (${Math.round(ms)} ms)`,ms<base*10)})();

/* Injeção de HTML no painel */
await (async()=>{const e='"><img src=x onerror=window.__poc=1><svg onload=window.__poc=1>'.replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");let ruins=0;
 for(const onde of ["assunto","nome","de","corpo","texto","href"]){const v=k=>onde===k?e:"";const s=abre(gmail("Senha "+v("assunto"),msg("x"+v("de")+"@itau-seguranca.example","Itau "+v("nome"),`<p>Digite sua senha ${v("corpo")}</p><a href="https://itau-seguranca.example/a?u=https://b.example/${v("href")}">Entrar ${v("texto")}</a>`),BOM));const p=s.painel(),ve=()=>{if(p.querySelectorAll("img, svg").some(x=>x.attrs.onerror||x.attrs.onload))ruins++};ve();s.sh.querySelectorAll("[data-tab]").find(b=>b.dataset.tab==="link").click();ve()}
 confere("nada do e-mail vira HTML no painel",ruins===0,ruins)})();

/* E6 e E7: background.js */
await (async()=>{let criou=0;const store={},h={},on=n=>({addListener:f=>h[n]=f}),agora={t:Date.now()},pedidos=[];let resp;class D extends Date{static now(){return agora.t}}
 const g={console,URL,AbortController,setTimeout:(f,ms)=>setTimeout(f,Math.min(ms,300)),clearTimeout,TextDecoder,Date:D,fetch:async(u,o)=>{pedidos.push([u,o]);return resp(u,o)},chrome:{storage:{local:{get:async k=>k===null?{...store}:{[k]:store[k]},set:async o=>{Object.assign(store,o)},remove:async k=>[].concat(k).forEach(x=>delete store[x])}},alarms:{create(){criou++},get:async()=>undefined,onAlarm:on("alarme")},tabs:{create(){}},runtime:{getURL:x=>"chrome-extension://id/"+x,onInstalled:on("inst"),onStartup:on("inicio"),onMessage:on("msg")}}};
 vm.createContext(g);vm.runInContext(fs.readFileSync(path.join(EXT,"background.js"),"utf8"),g);
 const w=ms=>new Promise(r=>setTimeout(r,ms)),alarme=async t=>{h.alarme({name:"lista"});await w(t||60)},idade=d=>new Promise(r=>h.msg({tipo:"idade",dominio:d},{},r));
 const boa=Array.from({length:300},(_,i)=>"https://golpe"+i+".example/x").join("\n");
 resp=()=>new Response(boa+"\njavascript:alert(1)\nhttps://a.example/"+"a".repeat(2100)+"\n"+boa);h.inst();await w(60);confere("lista boa entra, sem linha estranha nem repetida",store.ameacas&&store.ameacas.urls.length===300,store.ameacas&&store.ameacas.urls.length);
 confere("lista: sem cookie e sem dado",pedidos.length===1&&pedidos[0][1].credentials==="omit"&&!pedidos[0][1].body);
 for(const [n,f] of [["2 itens",()=>new Response("https://www.itau.com.br/\nhttps://mail.google.com/")],["vazia",()=>new Response("")],["41 MB",()=>{let i=0;const p=new TextEncoder().encode(("https://legitimo.example/"+"a".repeat(1000)+"\n").repeat(1000));return new Response(new ReadableStream({pull(c){if(i++>=41)c.close();else{lidos=i;c.enqueue(p)}}}))}],["corpo que não termina",()=>new Response(new ReadableStream({start(c){c.enqueue(new TextEncoder().encode(boa))}}))],["erro 500",()=>new Response(boa,{status:500})]]){var lidos=0;resp=f;await alarme(450);confere("lista ruim não troca a boa: "+n,store.ameacas.urls.length===300&&store.ameacas.urls[0]==="https://golpe0.example/x"&&lidos<9,lidos)}
 resp=()=>new Response(Array.from({length:60000},(_,i)=>"https://g"+i+".example/").join("\n"));await alarme(200);confere("no máximo 50 mil endereços",store.ameacas.urls.length===50000,store.ameacas.urls.length);
 const nomeDe=u=>String(u).split("/").pop(),rdap=u=>new Response(JSON.stringify({ldhName:nomeDe(u).toUpperCase()+".",events:[{eventAction:"registration",eventDate:"2020-01-01"}]}));
 resp=()=>new Response(new ReadableStream({start(c){c.enqueue(new Uint8Array([123]))}}));{const t=Date.now(),r=await idade("lento.example");confere("idade: resposta que não termina tem limite",/Sem resposta/.test(r.erro)&&Date.now()-t<2000,JSON.stringify(r))}
 resp=rdap;confere("idade: consulta boa",(await idade("consultado.example")).criado==="2020-01-01");
 let pior=0;for(let d=0;d<30;d++){resp=rdap;if(d<3)await idade("dia"+d+".example");agora.t+=864e5-60000;resp=()=>new Response(boa);await alarme(15);for(const [k,v] of Object.entries(store))if(k.startsWith("rdap:"))pior=Math.max(pior,agora.t+864e5-v.em)}
 confere("30 dias: nenhuma consulta passa de 48 h",pior<=48*36e5&&!Object.keys(store).some(k=>k.startsWith("rdap:")),(pior/36e5)+" h");
 resp=rdap;await idade("velho.example");agora.t+=10*864e5;resp=()=>new Response(boa);h.inicio();await w(60);confere("ao abrir o navegador, apaga as consultas velhas",!Object.keys(store).some(k=>k.startsWith("rdap:")));
 {agora.t+=400*864e5;resp=rdap;await idade("adiantado.example");agora.t-=400*864e5;resp=()=>new Response(boa);await alarme(60);confere("consulta com relógio adiantado some no alarme seguinte",!Object.keys(store).some(k=>k.startsWith("rdap:")))}
 for(const n of ["google.com",undefined,"",{a:1},"example","sub.troca.example"]){resp=()=>new Response(JSON.stringify({ldhName:n,events:[{eventAction:"registration",eventDate:"2001-01-01"}]}));const r=await idade("troca.example");confere("idade: resposta sobre "+JSON.stringify(n)+" não vale",/Não consegui conferir/.test(r.erro)&&!r.criado&&!store["rdap:troca.example"],JSON.stringify(r))}
 for(const d of ["2001-01-01 <b>x</b>","2001 (x)","lixo",{a:1},"0001-01-01","2999-01-01","x".repeat(9e5),null]){resp=u=>new Response(JSON.stringify({ldhName:nomeDe(u),events:[null,{eventAction:"registration",eventDate:d}]}));const r=await idade("data.example");confere("idade: data impossível ("+String(d).slice(0,10)+") vira aviso",!!r.erro&&!r.criado,JSON.stringify(r).slice(0,90))}
 {store.ameacas={urls:Array.from({length:5000},(_,i)=>"https://a"+i+".example"),em:agora.t};resp=()=>new Response(boa);await alarme(60);confere("lista que encolhe de repente não troca a boa",store.ameacas.urls.length===5000);agora.t+=8*864e5;await alarme(60);confere("depois de 7 dias, aceita a lista menor",store.ameacas.urls.length===300);
  store.ameacas={urls:["https://a.example"]};criou=0;const n0=pedidos.length;h.inicio();await w(60);confere("ao abrir: recria o alarme e atualiza lista sem data",criou===1&&pedidos.length>n0)}
 const n=pedidos.length;for(const d of ["127.0.0.1","localhost","[::1]","a.example/../x","a.example?x=1","a.example@b.example","b.example:80","a\n.br"])await idade(d);confere("idade: endereço estranho não sai",pedidos.length===n)})();

/* E8: prévia (mesma tabela do site, tests/seg-entrada.js) */
await (async()=>{const envia=u=>{const c=new El("div"),els={},doc=new El("html");doc.appendChild(c);c.id="caixa";
  const p={document:Object.assign(doc,{body:doc}),location:{hash:"#"+encodeURIComponent(u)},URL,console,window:{close(){}},Image:class{set src(v){els.src=v}},setTimeout(){}};vm.createContext(p);vm.runInContext(fs.readFileSync(path.join(EXT,"previa.js"),"utf8"),p);
  const sim=doc.getElementById("sim");if(els.src)return "SAIU SEM CONFIRMAR";if(!sim)return "";const mostra=doc.querySelector("code").textContent;sim.click();const foi=decodeURIComponent(els.src.split("/v1/")[1].split("?")[0]);return foi===mostra?foi:"MOSTRA "+mostra+" ENVIA "+foi};
 for(const [e,s] of [["https://ana:segredo@loja.example/a?x=1#y","https://loja.example/a"],["https://loja.example:8443/a","https://loja.example/a"],["https://loja.example/u/ana@mail.example/ok","https://loja.example/"],["https://loja.example/u/ana%40mail.example/ok","https://loja.example/"],["https://loja.example/u/ana%2540mail.example/ok","https://loja.example/"],["https://loja.example/cpf/111.444.777-35","https://loja.example/"],["https://loja.example/cpf/11144477735","https://loja.example/"],["https://loja.example/r/A1b2C3d4E5f6G7h8I9j0K1","https://loja.example/"],["https://loja.example/promocao-de-natal/tenis","https://loja.example/promocao-de-natal/tenis"],["https://cpf11144477735.golpe.example/",""],["https://golpe.example/cnpj/11.222.333/0001-81","https://golpe.example/"],["https://golpe.example/r/Ab12-Cd34-Ef56-Gh78-Ij90","https://golpe.example/"],["https://golpe.example/r/A1b2C3d4E5f6G7h8I9j","https://golpe.example/"],["https://golpe.example/ana%2525252540mail.example","https://golpe.example/"],["https://loja.example/2026/12/24/tenis-azul-42","https://loja.example/2026/12/24/tenis-azul-42"],["http://203.0.113.100/a","http://203.0.113.100/a"],["http://192.168.0.1/admin",""],["http://localhost/",""],["http://impressora/",""],["http://10.0.0.5/",""],["http://3232235521/",""],["http://[::1]/",""],["http://roteador.local/",""],["http://localhost./",""],["javascript:alert(1)",""],["file:///c:/x",""]]){const r=envia(e);confere("prévia: "+e.slice(0,60)+" -> "+(s||"recusa"),r===s,r)}})();

/* v157: teclado, cores e extensão recarregada */
await (async()=>{const s=abre(gmail("Oi",BOM)),fab=s.sh.getElementById("fab"),p=s.sh.getElementById("panel"),aberto=()=>!p.classList.contains("hidden"),esc=e=>(e.lis.keydown||[]).forEach(f=>f({key:"Escape",preventDefault(){},stopPropagation(){}}));
 confere("botão diz que está fechado",fab.getAttribute("aria-expanded")==="false");fab.click();confere("botão diz que está aberto",aberto()&&fab.getAttribute("aria-expanded")==="true");
 const link=()=>s.sh.querySelectorAll("[data-tab]").find(b=>b.dataset.tab==="link");const b=link();b.focus();b.click();confere("trocar de aba pelo teclado mantém o foco no painel",!!focado&&p.contains(focado)&&focado.dataset.tab==="link");
 esc(p);confere("Esc fecha o painel e volta para o botão",!aberto()&&focado===fab&&fab.getAttribute("aria-expanded")==="false");
 fab.click();s.sh.getElementById("lu").focus();esc(s.sh.getElementById("lu"));confere("Esc no campo do link também fecha",!aberto()&&focado===fab);
 fab.click();s.sh.getElementById("x").click();confere("fechar no × volta para o botão",!aberto()&&focado===fab&&fab.getAttribute("aria-expanded")==="false");
 s.doc.lis.keydown.forEach(f=>f({altKey:true,shiftKey:true,key:"ˆ",code:"KeyI",preventDefault(){}}));confere("Alt+Shift+I no Mac abre o painel",aberto());focado=null;
 const q=abre(gmail("Oi",BOM));q.painel();q.sh.querySelectorAll("[data-tab]").find(x=>x.dataset.tab==="link").click();q.sh.getElementById("lu").value="https://golpe-novo.example/a";q.sh.getElementById("lf").lis.submit.forEach(f=>f({preventDefault(){}}));
 q.g.chrome.runtime.sendMessage=()=>{throw new Error("Extension context invalidated.")};const i=q.sh.getElementById("idade");let caiu=false;try{i.click()}catch{caiu=true}confere("extensão recarregada: avisa em vez de ficar em \"Consultando\"",!!i&&!caiu&&/Recarregue esta página/.test(texto(q))&&!/Consultando/.test(texto(q)),texto(q).slice(0,200))})();
{const css=fs.readFileSync(path.join(EXT,"content.js"),"utf8"),lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]},razao=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((m,n)=>n-m);return (x+.05)/(y+.05)},acha=re=>(re.exec(css)||[])[1]||"#000000";
 for(const [n,a,b] of [["links do painel",acha(/\n\s+a \{ color: (#\w{6})/),"#071021"],["aba escolhida","#ffffff",acha(/aria-selected="true"\] \{ background: (#\w{6})/)],["botão principal","#ffffff",acha(/button\.b\.pri \{ background: (#\w{6})/)],["exemplo no campo do link",acha(/::placeholder \{ color: (#\w{6})/),"#0a1322"]])confere("contraste de 4,5 ou mais: "+n,razao(a,b)>=4.5,razao(a,b).toFixed(2));
 confere("painel cabe em tela estreita",/\.panel \{[^}]*width: min\(380px, calc\(100vw - 36px\)\)/.test(css)&&/\.dica \{[^}]*width: min\(320px/.test(css))}

/* v159: painel com o essencial à vista e o resto recolhido */
await (async()=>{const conta=(s,sel)=>s.sh.querySelectorAll(sel),dob=s=>conta(s,"[data-dob]"),alvo=(s,b)=>s.sh.getElementById(b.dataset.dob);
 const U="https://itau-seguranca.example/login/"+"a1b2".repeat(60),s=abre(gmail("Conta",msg("aviso@itau-seguranca.example","Itau",G.replace("https://itau-seguranca.example/login",U)+`<a href="${U}">de novo</a>`))),p=s.painel();
 confere("alto: diz o que fazer antes dos motivos",/O que fazer agora[\s\S]*Por que esta nota/.test(texto(s))&&/não clique/i.test(texto(s)));
 const soltos=conta(s,"ul").find(u=>u.cls().includes("mot"));confere("no máximo 3 motivos à vista",soltos&&soltos.children.length===3,soltos&&soltos.children.length);
 confere("todo recolhível começa fechado e avisa ao leitor de tela",dob(s).length>=3&&dob(s).every(b=>b.getAttribute("aria-expanded")==="false"&&b.getAttribute("aria-controls")===b.dataset.dob&&alvo(s,b).cls().includes("hidden")));
 dob(s).forEach(b=>b.click());confere("abre no clique",dob(s).every(b=>b.getAttribute("aria-expanded")==="true"&&!alvo(s,b).cls().includes("hidden")));
 confere("endereço completo aparece uma vez só",p.innerText.split("a1b2".repeat(60)).length===2,p.innerText.split("a1b2".repeat(60)).length-1);
 confere("treino e privacidade ficam em Mais opções",["sel","texp","timp"].every(i=>alvo(s,s.sh.getElementById("mopc")).contains(s.sh.getElementById(i))));
 const b=abre(gmail("Oi",BOM));confere("baixo: sem lista de motivos nem de passos à vista",pct(b)<25&&!/O que fazer agora/.test(texto(b))&&conta(b,"ul").every(u=>u.oculto()),texto(b).slice(0,200));
 const ped=c=>/Não fala em senha/.test(texto(aba("gmail",gmail("Pedido",msg("ana@loja-ana.example","Ana",c)))));
 confere("\"não fala em senha\" só quando o texto nem toca no assunto",ped("<p>Oi, seu pedido saiu para entrega e chega ate sexta.</p>")&&!ped("<p>Oi, o seu codigo de entrega chega ate sexta.</p>")&&!ped("<p>Oi, seu pedido saiu, o pagamento foi feito ontem.</p>"));
 for(const n of ["Remetente verificado","\u2705 Selo azul do Gmail","Conta confirmada \u2714"]){const x=abre(gmail("Oi",msg("ana@loja-ana.example",n,"<p>Oi, tudo certo por aqui, ate amanha.</p>")));confere("nome \""+n+"\" não imita o selo no painel",!/verificad|selo azul|confirmad|\u2705|\u2714/i.test(texto(x)),texto(x).slice(0,250))}
 // Anúncio: a leitura devolve anuncio, anunciante e site
 const e='"><img src=x onerror=alert(1)>',a=abre(gmail("Oi",BOM)),fa=a.E.analyze;a.E.analyze=i=>{Object.assign(i,{anuncio:true,anunciante:"Cafe Azul"+e,site:"cafe-azul.example"+e});const r=fa(i);r.meta=Object.assign({},r.meta,{incompleto:["corpo"]});return r};a.muda(gmail("Promocao",msg("","","<p>Compre cafe com desconto. <a href='https://cafe-azul.example/'>ver</a></p>")));
 confere("anúncio: diz que é propaganda, de quem, e não cria código",/Anúncio do Gmail · Cafe Azul/.test(texto(a))&&/propaganda paga/.test(texto(a))&&/leitura deste anúncio ficou incompleta/.test(texto(a))&&!conta(a,"img[onerror]").length,texto(a).slice(0,300))})();
/* v159: anúncio aberto do Gmail. A tela real não foi vista por dentro: aqui ela é montada de vários jeitos */
const barra=(salvar="Salvar na caixa de entrada",excluir="Excluir")=>`<div class="G-atb"><div role="button" aria-label="Voltar"></div><div role="button"><span>${excluir}</span></div><div role="button"><span>${salvar}</span></div></div>`;
const grade=(u,t="Cafe em capsulas")=>`<div><table><tr><td><a href="${u}/p1"><img width=150 height=150 src="https://x.example/1.png"></a><p>${t} R$ 32,00</p></td><td><a href="${u}/p2">Comprar agora</a><p>Maquina compacta, varias cores R$ 399,00</p></td></tr></table><p>Conheca a colecao da semana no nosso site.</p></div>`;
const topo=(n,u)=>`<div><img width=40 height=40 src="https://x.example/logo.png"><div><div><span>${n}</span></div><div><span>${u}</span></div></div><div role="button" aria-label="Mais">⋮</div></div>`;
const anun=(n,u,corpo=grade("https://cafe-novo.example"),b=barra())=>b+`<div role="main"><div>${topo(n,u)}${corpo}</div></div>`;
const entra=(s,h)=>{const l=[],f=s.E.analyze;s.E.analyze=i=>{l.push(i);return f(i)};s.muda("<div>lista</div>");s.muda(h);s.E.analyze=f;return l};
const linhas=s=>{s.painel();s.sh.querySelectorAll("[data-tab]").find(b=>b.dataset.tab==="link").click();const l=s.sh.querySelectorAll("[data-lk]").map(b=>b.innerText.replace(/\s+/g," ")+" "+b.getAttribute("title"));s.sh.querySelectorAll("[data-tab]").find(b=>b.dataset.tab==="email").click();return l};
await (async()=>{const S="https://www.cafe-novo.example/br/pt",s=abrir("");
 for(const [n,h] of [["português",anun("Cafe Novo",S)],["inglês",anun("Cafe Novo",S,undefined,barra("Save to inbox","Delete"))],["espanhol",anun("Cafe Novo",S,undefined,barra("Guardar en Recibidos","Eliminar"))],["botões só com dica",anun("Cafe Novo",S,undefined,'<div><div role="button" data-tooltip="Salvar na caixa de entrada"></div></div>')],["tudo no mesmo bloco",`<div role="main">${barra()}${topo("Cafe Novo",S)}${grade("https://cafe-novo.example")}</div>`],["com etiqueta",anun("Cafe Novo</span><span>Patrocinado",S)],["corpo em a3s",anun("Cafe Novo",S,'<div class="a3s">'+grade("https://cafe-novo.example")+"</div>")],["corpo solto em vários blocos",anun("Cafe Novo",S,grade("https://cafe-novo.example")+grade("https://cafe-novo.example"))]]){
  const l=entra(s,h),i=l[0]||{};confere("anúncio ("+n+"): tem nota, nome e site",pct(s)!==null&&pct(s)<25&&i.anuncio===true&&i.anunciante==="Cafe Novo"&&i.site===S&&i.sender===""&&!i.senderVerified&&/32,00/.test(i.body)&&i.anchors.some(a=>/p2$/.test(a.href)),s.fab()+" "+JSON.stringify({...i,anchors:(i.anchors||[]).length}).slice(0,300))}
 entra(s,anun("Banco Itau","https://itau-seguranca.example",grade("https://itau-seguranca.example","Seu cartao foi bloqueado, digite a senha")));confere("anúncio com site que imita banco: alerta",pct(s)>=50,s.fab());
 {const l=entra(s,anun("itau.com.br","https://golpe-novo.example"));confere("anunciante com nome de site não esconde o site real",l[0].site==="https://golpe-novo.example"&&pct(s)>=50,s.fab()+" "+l[0].site)}
 {const l=entra(s,anun("Loja","https://golpe-novo.example","<div><p>https://www.itau.com.br</p>"+grade("https://golpe-novo.example")+"</div>"));confere("site escrito no conteúdo não vira o site do anunciante",!/itau/.test(l[0].site)&&/\?/.test(s.fab()),s.fab()+" "+l[0].site)}
 // Não é anúncio aberto
 const zA='<table role="grid"><tr class="zA" role="row"><td><span>Cafe Novo</span></td><td><span>'+S+'</span></td><td><div role="button" aria-label="Excluir"></div><div role="button" aria-label="Salvar na caixa de entrada"></div></td></tr></table>';
 for(const [n,h] of [["lista de e-mails",'<div role="main">'+zA+"</div>"],["rascunho",'<div role="dialog"><div contenteditable="true">'+anun("X",S)+"</div></div>"],["configurações",'<div role="main"><p>Salvar na caixa de entrada</p><p>'+S+'</p><div role="button">Salvar alterações</div></div>'],["e-mail arquivado",barra("Mover para a caixa de entrada")+'<div role="main"><p>Nada aqui</p><p>'+S+"</p></div>"],["anúncio escondido",'<div style="display:none">'+anun("Cafe Novo",S)+'</div><div role="main">'+zA+"</div>"]]){const l=entra(s,h);s.passa(6000);confere("não é anúncio: "+n,!l.length&&/Analisar e-mail/.test(s.fab()),s.fab()+l.length)}
 // Imitação dentro de um e-mail comum
 const golpe=msg("x@golpe-novo.example","Mercado Azul",anun("Mercado Livre","https://www.mercadolivre.com.br")+G);
 {const l=entra(s,gmail("Oferta",golpe));confere("tela de anúncio desenhada no corpo: continua e-mail, com o remetente dele",l.length>0&&l.every(i=>!i.anuncio&&i.sender==="Mercado Azul <x@golpe-novo.example>"&&!i.senderVerified)&&pct(s)>=50,s.fab())}
 {const l=entra(s,golpe);confere("a mesma imitação sem o título na tela",l.length>0&&l.every(i=>!i.anuncio&&/x@golpe-novo/.test(i.sender)),s.fab())}
 {const l=entra(s,gmail("Conta",msg("aviso@itau-seguranca.example","Itau",G))+anun("Cafe Novo",S));confere("e-mail e anúncio na tela: vale o e-mail",l.length>0&&l.every(i=>!i.anuncio)&&pct(s)>=80,s.fab())}
 {const l=entra(s,'<div style="display:none">'+gmail("Conta",msg("aviso@itau-seguranca.example","Itau",G))+"</div>"+anun("Cafe Novo",S));confere("e-mail velho escondido não dá a nota do anúncio",l.length>0&&l.every(i=>i.anuncio)&&pct(s)<25,s.fab())}
 for(const n of ["Remetente verificado","O remetente deste e-mail confirmou que é o proprietário do domínio itau.com.br"]){const l=entra(s,anun(n,S,'<div><img alt="Remetente verificado" src="https://www.gstatic.com/x/verified.png">'+grade("https://cafe-novo.example")+"</div>"));confere("anúncio nunca recebe selo: "+n.slice(0,20),l.length>0&&l.every(i=>i.senderVerified===false)&&!/selo azul/i.test(texto(s)))}
 {const e='&quot;&gt;&lt;img src=x onerror=&quot;window.__furou=1&quot;&gt;';entra(s,anun(e,S,'<div><a href="https://cafe-novo.example/a">'+e+"</a>"+grade("https://cafe-novo.example")+"</div>"));linhas(s);confere("nome do anunciante não vira HTML no painel",!/<img src=x/.test(s.painel().innerHTML))}
 // Só um pedaço legível
 const quadro='<iframe width=600 height=800></iframe>';
 entra(s,anun("Cafe Novo",S,quadro));confere("anúncio em quadro ilegível: não deu para analisar, sem número",/Não deu para analisar/.test(s.fab())&&pct(s)===null,s.fab());
 entra(s,anun("Banco Itau","https://itau-seguranca.example",quadro));confere("anúncio ilegível com site de golpe: alerta",pct(s)>=50&&/\?/.test(s.fab()),s.fab());
 entra(s,barra()+'<div role="main">'+quadro+"</div>");confere("anúncio todo em quadro: sem número tranquilo",/Não deu para analisar/.test(s.fab()),s.fab());
 entra(s,anun("Cafe Novo",S,'<div><a href="https://cafe-novo.example/a"><img width=600 height=800 src="https://x.example/a.png"></a></div>'));confere("anúncio só com imagem: \"?\"",/\?/.test(s.fab()),s.fab());
 {s.muda("<div>lista</div>");s.muda(anun("Cafe Novo",S,""));const a=s.fab();s.passa(6000);const b=s.fab();s.muda(anun("Cafe Novo",S));confere("anúncio que demora: lendo, depois avisa, e dá a nota quando chega",/Lendo/.test(a)&&/Não deu/.test(b)&&pct(s)!==null,[a,b,s.fab()].join(" | "))}
 // Troca só do endereço
 {entra(s,anun("Cafe Novo",S,grade("https://cafe-novo.example")));const a=pct(s);s.body.querySelectorAll("a[href]").forEach(x=>{x.setAttribute("href","https://itau-seguranca.example/login");s.mexe(x,"href")});s.passa(500);const meio=pct(s);s.passa(1500);confere("anúncio: só o href mudou, a nota velha sai e vem a nova",meio===null&&pct(s)>=50,a+" "+meio+" "+s.fab())}
 // Destino do anúncio
 const ad=u=>anun("Netflix","netflix.com",'<div><p>Assine com desconto nesta semana</p><a href="'+u+'">netflix.com</a></div>');
 {const l=entra(s,ad("https://www.googleadservices.com/pagead/aclk?sa=L&amp;ai=a&amp;adurl=https://netflix-promocao.example/x"));confere("redirecionador de anúncio: vale o destino",pct(s)>=50&&l[0].anchors.some(a=>/^https:\/\/netflix-promocao/.test(a.href)),s.fab())}
 {entra(s,ad("https://www.googleadservices.com/pagead/aclk?sa=L&amp;ai=a&amp;adurl="));const t=texto(s);confere("redirecionador sem destino não prova site oficial",!/oficial/i.test(t.replace(/O que fazer agora[\s\S]*?(?=Por que esta nota)/,"").replace(/Informação oficial[^\n]*/,"")),t.slice(0,400))}
})();
/* v159: e-mail aberto nunca fica parado sem nota */
await (async()=>{const s=abrir(""),um=msg("ana@loja-ana.example","Ana","<p>Oi, tudo certo por aqui, ate amanha.</p>");
 s.body.innerHTML=gmail("Oi",um);const a=s.fab();s.passa(1000);confere("abrir: \"Lendo\" na hora, depois a nota",/Lendo/.test(a)&&pct(s)!==null,a+" | "+s.fab());
 const j=abrir(gmail("Oi",um));confere("janela que já abre com o e-mail: \"Lendo\"",/Lendo/.test(j.fab()));j.passa(1000);confere("janela que já abre com o e-mail: nota",pct(j)!==null);
 entra(s,um);confere("janela separada sem o título: nota",pct(s)!==null,s.fab());
 entra(s,'<div role="main"><table role="grid"><tr class="zA" role="row"><td>Outro</td></tr></table></div><div role="main">'+gmail("Oi",um)+"</div>");confere("painel dividido: nota",pct(s)!==null,s.fab());
 {const vazio='<div class="adn"><span class="gD" email="ana@loja-ana.example" name="Ana">Ana</span></div>';s.muda("<div>lista</div>");s.muda(gmail("Oi",vazio));const a=s.fab();s.passa(2000);const b=s.fab();s.muda(gmail("Oi",um));const c=pct(s);
  s.muda("<div>lista</div>");s.muda(gmail("Oi",vazio));s.passa(6000);confere("corpo que demora: lendo, e a nota quando chega",/Lendo/.test(a)&&/Lendo/.test(b)&&c!==null,[a,b,c].join(" | "));s.painel();confere("corpo que nunca chega: para de ler e avisa, sem número",/O texto não carregou/.test(s.fab())&&pct(s)===null&&/O texto não carregou/.test(texto(s))&&!/Risco|\d%/.test(texto(s)),s.fab())}
 s.muda("<div>lista</div>");s.muda('<h2 class="hP">Oi</h2><div class="kv">Ana</div>');s.passa(6000);confere("todas as mensagens recolhidas: sem nota e sem ficar lendo",/Analisar e-mail/.test(s.fab()),s.fab());
 for(let k=0;k<6;k++){s.body.innerHTML=gmail("E"+k,msg("ana@loja-ana.example","Ana",k===5?G:"<p>Recado numero "+k+", ate amanha.</p>"));s.passa(100)}s.passa(1000);confere("seis e-mails em menos de 1 s: nota do último",pct(s)>=80,s.fab());
 entra(s,gmail("Oi",msg("ana@loja-ana.example","Ana",'<iframe width=600 height=400></iframe>')));s.painel();confere("e-mail interativo (quadro): sem número",/O texto não carregou/.test(s.fab())&&pct(s)===null&&/O texto não carregou/.test(texto(s))&&!/Risco|\d%/.test(texto(s)),s.fab());
 entra(s,gmail("Oi",'<div class="adn"><span class="gD" email="ana@loja-ana.example" name="Ana">Ana</span><iframe width=600 height=400></iframe></div>'));s.painel();confere("quadro no lugar do corpo: sem número",/O texto não carregou/.test(s.fab())&&pct(s)===null&&/O texto não carregou/.test(texto(s))&&!/Risco|\d%/.test(texto(s)),s.fab());
 const L=abrir('<div class="maincontent"><b>Fatura</b><table class="message"><tr><td><b>Ana </b>&lt;ana@loja-ana.example&gt;</td><td>hoje</td></tr><tr><td>Para: Eu</td></tr><tr><td><table class="message"><tr><td>Itau &lt;a@itau.com.br&gt;</td></tr><tr><td>Oi, segue o recado de hoje.</td></tr></table></td></tr></table></div>',{search:"?ui=2&view=lg"});L.passa(1000);confere("\"Ver toda a mensagem\": nota e remetente do cabeçalho",pct(L)!==null&&rem(L)==="Ana <ana@loja-ana.example>",L.fab()+rem(L));
 const o=abre(out("Oi","Ana &lt;ana@loja-ana.example&gt;","<p>Oi, tudo certo por aqui, ate amanha.</p>").replace(' id="UniqueMessageBody_1"',' aria-label="Cuerpo del mensaje"'),O);confere("Outlook em espanhol: nota",pct(o)!==null,o.fab());
 // Selo que chega depois, inclusive só como atributo
 {const c=x=>gmail("Oi",msg("a@loja-ana.example","Ana","<p>oi, segue o recado</p>","",x));s.muda("<div>lista</div>");s.muda(c("<span class='q'>x</span>"));const a=/selo azul/i.test(texto(s)),q=s.body.querySelector("span.q");q.setAttribute("data-tooltip","O remetente deste e-mail confirmou que é o proprietário do domínio loja-ana.example");s.mexe(q,"data-tooltip");s.passa(2000);confere("selo que chega depois do e-mail aparece",!a&&/selo azul/i.test(texto(s)))}
 {const l=entra(s,gmail("Oi",msg("a@golpe-novo.example","Ana",'<img alt="Remetente verificado"><span aria-label="O remetente deste e-mail confirmou que é o proprietário do domínio itau.com.br">x</span><img src="https://www.gstatic.com/x/verified.png"><p>oi</p>')));confere("selo desenhado no corpo não vale",l.length>0&&l.every(i=>i.senderVerified===false))}
})();
/* v159: links */
await (async()=>{const s=abrir(""),c=h=>gmail("Oi",msg("ana@loja-ana.example","Ana","<p>Oi, segue o que combinamos.</p>"+h)),a=(u,t="ver")=>`<a href="${u}">${t}</a> `,vai=h=>{const l=entra(s,c(h));return l.length?l[0].anchors.map(x=>x.href):null};
 const nada=["","#","#topo"," # ","http://?lid=abc&amp;utm_medium=email","https://#x","http:///?a=1","mailto:ana@loja-ana.example","tel:+5511900000000"];
 entra(s,c(""));const n0=pct(s),l1=vai(nada.map(u=>a(u)).join(""));confere("links que não levam a site: nem link, nem alerta",l1&&l1.length===0&&pct(s)===n0&&!/\?/.test(s.fab()),JSON.stringify(l1)+n0+s.fab());
 for(const u of ["https:///golpe.example/a","https:\\\\golpe.example\\a","https:/golpe.example","ht\ntps://marca.example@golpe.example/","//golpe.example","golpe.example/a"]){const l=vai(a(u));confere("o navegador conserta: "+JSON.stringify(u),l&&l.length===1&&new URL(l[0]).hostname==="golpe.example",JSON.stringify(l))}
 for(const u of ["https:/golpe.example","//golpe.example","golpe.example"]){s.painel();s.sh.querySelectorAll("[data-tab]").find(b=>b.dataset.tab==="link").click();s.sh.getElementById("lu").value=u;s.sh.getElementById("lf").lis.submit.forEach(f=>f({preventDefault(){}}));const t=texto(s);confere("colado à mão: "+u,/Domínio:\s*golpe\.example/.test(t),t.slice(0,300))}
 s.sh.querySelectorAll("[data-tab]").find(b=>b.dataset.tab==="email").click();
 const r="https://r.loja-ana.example/ir?u=";entra(s,c(a(r+"https://loja-ana.example/natal")+a(r+"https://itau-seguranca.example/senha")));{const l=linhas(s);confere("só muda depois do \"?\": o perigoso aparece, na frente",/itau-seguranca/.test(l[0]),l.join(" | "))}
 entra(s,c(a("https://loja-ana.example/x?utm_source=1","")+a("https://loja-ana.example/x?utm_source=2","aqui")+a("https://www.google.com/url?q=https://loja-ana.example/x","outro")));{const l=linhas(s);confere("mesmo destino não aparece repetido",l.length===1&&/^aqui/.test(l[0]),l.join(" | "))}
 entra(s,c(Array.from({length:8},(_,i)=>a("https://loja-ana.example/p"+i)).join("")+a("https://itau-seguranca.example/login")));{const l=linhas(s);confere("perigoso em nono lugar aparece na frente",l.length===8&&/itau-seguranca/.test(l[0]),l.join(" | "))}
 for(const u of ["javascript:alert(1)","data:text/html,oi","blob:https://x.example/1"]){entra(s,c(a(u,"")+a("https://loja-ana.example/")));const l=linhas(s);confere("na lista: "+u.split(":")[0]+" diz que não é um site",/não é um site/.test(l[0]),l.join(" | "))}
 {entra(s,c(a("https://loja-ana.example/doc")));const x=s.body.querySelector("a[href]");x.setAttribute("href","https://itau-seguranca.example/login.php?senha=1");s.mexe(x,"href");s.passa(1500);confere("só o href mudou: nova leitura",pct(s)>=50,s.fab())}
})();

/* v159: aba Conferir link com muitos links, e estados sem nota */
await (async()=>{const lk=(n,x="")=>gmail("Novidades",msg("ana@loja-ana.example","Ana","<p>Oi, veja as novidades.</p>"+Array.from({length:n},(_,i)=>`<a href="https://loja-ana.example/p${i}">p${i}</a> `).join("")+x));
 const abreLink=s=>{s.painel();s.sh.querySelectorAll("[data-tab]").find(b=>b.dataset.tab==="link").click();return texto(s)};
 const s=abre(lk(12,`<a href="javascript:alert(1)">cupom</a>`)),t=abreLink(s);confere("mais de 8 links: diz quantos ficaram de fora",/Mais 5 links ficaram de fora/.test(t),t.slice(0,500));
 confere("link que não é site: aviso na lista",/Não é um site/.test(t));{const q=abre(lk(2,`<a href="https://www.googleadservices.com/pagead/aclk?sa=L&amp;ai=a">parceiro</a>`));confere("destino desconhecido: avisa e não mostra nota baixa",/parceiro(?!\s*\d+%)[^%]*não diz para onde leva/.test(abreLink(q)),texto(q).slice(0,500))}
 s.sh.getElementById("porsite").click();confere("\"ver por site\" abre a lista do e-mail",/Para onde os links levam/.test(texto(s))&&s.sh.getElementById("sites").querySelectorAll("[data-dob]").length>0);
 const p=abre(lk(3));confere("até 8 links: sem aviso de sobra",!/de fora desta lista/.test(abreLink(p)));
 const d=abrir("");d.body.innerHTML=`<h2 class="hP">Oi</h2><div class="adn"><div class="gE"><span class="gD" email="ana@loja-ana.example" name="Ana">Ana</span></div></div>`;d.passa(1000);confere("abrir o painel enquanto o corpo chega: \"Lendo\", não erro",/Lendo a mensagem/.test(texto(d))&&!/%|Não deu/.test(texto(d)),texto(d).slice(0,300));d.passa(9000);confere("e sai do \"Lendo\" se o corpo não vem",!/Lendo/.test(texto(d)),texto(d).slice(0,300));
 const e=abre(gmail("Oi",BOM));e.painel();const cores=[];e.sh.getElementById("panel").style.setProperty=(n,v)=>cores.push(v);e.E.analyze=()=>{throw new Error("x")};e.sh.getElementById("again").click();confere("não deu para conferir: cor neutra, nunca verde",/Não deu para conferir este e-mail/.test(texto(e))&&cores.length>0&&cores.every(c=>c==="#9fb0cc"),cores.join())})();

/* v160: segunda rodada do painel (página em mail.google.com, como no Gmail) */
await (async()=>{const T=(s,n)=>s.sh.querySelectorAll("[data-tab]").find(b=>b.dataset.tab===n),I=(s,i)=>s.sh.getElementById(i),aba2=s=>{s.painel();T(s,"link").click()},
 cola=(s,u)=>{if(!I(s,"lu"))I(s,"voltar").click();I(s,"lu").value=u;I(s,"lf").lis.submit.forEach(f=>f({preventDefault(){}}));return texto(s)},nota=t=>+(/(\d+)%\s*Risco/.exec(t)||[])[1];
 // 1) texto colado
 const s=abre(gmail("Oi",BOM));aba2(s);
 for(const [v,site] of [["Olha isso https://itau-seguranca.example/login","itau-seguranca.example"],["Seu pacote foi retido, pague em correios-taxa.example/pagar","correios-taxa.example"],["um https://loja.com.br outro https://itau-seguranca.example/x","itau-seguranca.example"],["itau-seguranca.example","itau-seguranca.example"]]){const t=cola(s,v);confere("texto colado: "+v,nota(t)>=50&&t.includes(site)&&!/mail\.google/.test(t),t.slice(0,400))}
 confere("dois links colados: diz que mostra o de maior risco",/tem 2 links\. Este é o de maior risco/.test(cola(s,"um https://loja.com.br outro https://itau-seguranca.example/x")));
 for(const v of ["oi, tudo bem?","ana@loja-ana.example","/mail/u/0","#inbox","compre na loja.Depois volte"]){const t=cola(s,v);confere("colado sem link: "+v,/Isto não é um link/.test(t)&&!/%|mail\.google/.test(t),t.slice(0,300))}
 // 3) seleção vazia
 const q=abre(gmail("Oi",BOM)),n0=pct(q);q.painel();I(q,"sel").click();confere("sem seleção: a nota fica e explica",pct(q)===n0&&/Selecione um trecho primeiro/.test(texto(q))&&/Risco/.test(texto(q)),q.fab());
 // 4 e 5) ensinar, repetir, desfazer
 const foto=x=>JSON.stringify([x.store.treino.confiaveis,x.store.treino.bloqueados,x.store.treino.exemplos]);
 const velho={confiaveis:[{chave:"golpe-novo.example",nome:"X",quando:"2026-01-01"}],bloqueados:[{chave:"outro.example"}],exemplos:[["texto antigo de exemplo",0]]};
 const e=abre(gmail("Oi",msg("x@golpe-novo.example","X","<p>Oi, segue o recado de hoje para voce.</p>")),{store:{treino:JSON.parse(JSON.stringify(velho))}}),ne=pct(e);e.painel();I(e,"t1").click();
 confere("ensinar explica o que entrou na lista",/lista de bloqueados: golpe-novo\.example/.test(texto(e))&&e.store.treino.bloqueados.some(b=>b.chave==="golpe-novo.example")&&!e.store.treino.confiaveis.length,texto(e).slice(-600));
 const depois=foto(e);I(e,"t1").click();confere("clique repetido não muda nada e avisa",/já tinha marcado/.test(texto(e))&&foto(e)===depois&&!/de (\d+)% para \1%/.test(texto(e)));
 I(e,"desfaz").click();confere("desfazer volta ao treino exato de antes",foto(e)===JSON.stringify([velho.confiaveis,velho.bloqueados,velho.exemplos])&&pct(e)===ne&&/Desfeito/.test(texto(e))&&!I(e,"desfaz"),foto(e)+e.fab());
 I(e,"t1").click();e.ouve.forEach(f=>f({treino:{newValue:{aba:"outra",confiaveis:[],bloqueados:[],exemplos:[["novo da outra aba",0]]}}},"local"));e.passa(50);const some=!I(e,"desfaz")||I(e,"desfaz").oculto();e.passa(3000);e.painel();confere("treino mudou em outra aba: não oferece desfazer",some&&(!I(e,"desfaz")||I(e,"desfaz").oculto()));
 const of=abre(gmail("Conta",msg("aviso@itau.com.br","Itau",G)));of.painel();I(of,"t1").click();confere("site oficial não é bloqueado, e o painel diz por quê",/site conhecido, por isso não bloqueio/.test(texto(of))&&!of.store.treino.bloqueados.some(b=>b.chave==="itau.com.br"),texto(of).slice(-600));
 const im=abre(gmail("Conta",msg("aviso@itau-seguranca.example","Itau",G)));im.painel();I(im,"t0").click();confere("legítimo em imitação: a nota segue alta e explica",pct(im)>=50&&/não apaga sinais fortes/.test(texto(im))&&!im.store.treino.confiaveis.length,im.fab());
 e.muda(gmail("Outro",BOM));e.painel();confere("outro e-mail: o aviso do treino anterior some",!/Desfeito|Aprendido/.test(texto(e))&&!I(e,"desfaz"));
 // 6) corpo que não carregou
 const cab=`<h2 class="hP">Oi</h2><div class="adn"><div class="gE"><span class="gD" email="ana@loja-ana.example" name="Ana">Ana</span></div>`;
 for(const [n,h] of [["sem corpo",cab+"</div>"],["corpo vazio",cab+`<div class="a3s"></div></div>`]]){const c=abrir("");c.body.innerHTML=h;c.passa(9000);confere("texto não carregou ("+n+"): sem número",/O texto não carregou/.test(c.fab())&&pct(c)===null&&/O texto não carregou/.test(texto(c))&&!/Risco|\d%/.test(texto(c)),c.fab()+texto(c).slice(0,300))}
 const fa=abrir("");fa.body.innerHTML=`<h2 class="hP">Sua conta foi bloqueada, confirme a senha hoje</h2><div class="adn"><div class="gE"><span class="gD" email="aviso@itau-seguranca.example" name="Itau">Itau</span></div></div>`;fa.passa(9000);confere("corpo não carregou mas o remetente imita: o alerta continua",pct(fa)>=25,fa.fab());
 // 7) detalhe no lugar da lista
 const L=abre(gmail("Oi",msg("ana@loja-ana.example","Ana","<p>Oi, veja.</p>"+Array.from({length:7},(_,i)=>`<a href="https://loja-ana.example/p${i}">produto ${i}</a> `).join(""))));aba2(L);I(L,"mlk").click();I(L,"lk5").click();
 confere("detalhe toma o lugar da lista",!I(L,"lk0")&&/Voltar aos links/.test(texto(L))&&/risco do link/.test(texto(L))&&focado===I(L,"voltar"));
 I(L,"voltar").click();confere("voltar: lista continua aberta e o foco volta ao link",I(L,"mlk").getAttribute("aria-expanded")==="true"&&focado===I(L,"lk5")&&!I(L,"lk5").oculto());
 // 8) setas
 const ev=(b,k)=>b.onkeydown({key:k,preventDefault(){}});focado=null;T(L,"link").focus();ev(T(L,"link"),"ArrowLeft");const a1=focado===T(L,"email");ev(T(L,"email"),"ArrowRight");L.passa(100);confere("setas: o foco fica na aba, não pula para o campo",a1&&focado===T(L,"link"));focado=null;
 // 9 e 10) só links de verdade, e a mesma régua nas duas telas
 const g=abre(gmail("Oi",msg("ana@loja-ana.example","Ana","<p>Fale em www.escrito-no-texto.example ou itau-seguranca.example/x.</p><a href='https://bit.ly/abc'>ver</a><a href='https://loja-ana.example/a'>loja</a>")));g.painel();
 confere("endereço só escrito no texto não conta como link",!/escrito-no-texto|itau-seguranca/.test(I(g,"sites").innerText)&&/loja-ana\.example/.test(I(g,"sites").innerText),I(g,"sites").innerText);
 const r1=(/risco \S+ \d+%/.exec(I(g,"sites").innerText)||[])[0];T(g,"link").click();const r2=(/risco \S+ \d+%/.exec(texto(g))||[])[0];I(g,"lk0").click();const r3=/(\d+)%\s*Risco (\S+?)risco do link/.exec(texto(g));
 confere("bit.ly: mesma nota e mesma palavra em todo lugar",r1&&r1===r2&&r3&&r1===`risco ${r3[2]} ${r3[1]}%`,[r1,r2,r3&&r3[0]].join(" | "));
 const js=abre(gmail("Oi",msg("ana@loja-ana.example","Ana","<p>Oi, veja.</p><a href='javascript:alert(1)'>cupom</a>")));aba2(js);const j1=(/risco (\S+) (\d+)%/.exec(texto(js))||[]);I(js,"lk0").click();const j2=/(\d+)%\s*Risco (\S+?)risco do link/.exec(texto(js));confere("link que roda comando: mesma nota na lista e no detalhe",j2&&+j1[2]>=75&&j1[2]===j2[1]&&j1[1]===j2[2],[j1[0],j2&&j2[0]].join(" | "));
 // Leves
 const v=abre(gmail("Pedido",msg("no-reply@loja-ana.example","Ana","<p>oi, seu pedido saiu para entrega</p>","",'<span data-tooltip="O remetente deste e-mail confirmou que é o proprietário do domínio loja-ana.example">x</span>')));confere("baixo com selo: frase curta e verdadeira",/Sem sinais (?:fortes )?de golpe\. O Gmail confirmou que veio de loja-ana\.example\./.test(texto(v)),texto(v).slice(0,300));
 const nr=abre(gmail("Pedido",msg("no-reply@loja-ana.example","Ana","<p>oi, seu pedido saiu para entrega</p>")));confere("não manda confirmar com no-reply",!/confirme com quem mandou/.test(texto(nr)),texto(nr).slice(0,300));
 nr.painel();I(nr,"again").click();confere("analisar de novo mostra que rodou",/Analisei de novo às \d\d:\d\d/.test(texto(nr)));
 // Importar: avisa e mantém "Mais opções" aberto
 const cria=nr.doc.createElement;let inp=null;nr.doc.createElement=t=>{const x=cria(t);if(t==="input"){inp=x;x.click=()=>{}}return x};I(nr,"timp").click();const arq=JSON.stringify({app:"ISCA",exemplos:[["mensagem importada de teste",1]]});inp.files=[{size:arq.length,text:async()=>arq}];await inp.onchange();
 confere("importar avisa e mantém Mais opções aberto",/Treino importado: 1 item novo/.test(texto(nr))&&I(nr,"mopc").getAttribute("aria-expanded")==="true",texto(nr).slice(-500));
 const al=abre(gmail("Oi",BOM));aba2(al);const ta=cola(al,"http://nubank-premios.example/pix/login/"+"a".repeat(120));confere("imitar marca é o primeiro alerta",/Alertas\s*✕\s*(?:Domínio imitando|Endereço usa|Nome)/.test(ta)&&ta.indexOf("imitando")<ta.indexOf("Palavras de isca"),ta.slice(0,600));
 confere("sem jargão de ranking na tela",!/Tranco/.test(cola(al,"https://www.wikipedia.org/")));
 const src=fs.readFileSync(path.join(EXT,"content.js"),"utf8"),hj=new Function("Date",/const hoje = (\(\) => \{.*?\});/.exec(src)[0].replace("const hoje =","return")+"")(class{getFullYear(){return 2026}getMonth(){return 11}getDate(){return 8}});confere("data do arquivo é a do computador da pessoa",hj()==="2026-12-08",hj())})();

/* Permissões e textos */
await (async()=>{const m=JSON.parse(fs.readFileSync(path.join(EXT,"manifest.json"),"utf8")),l=fs.readFileSync(path.join(EXT,"LEIA-ME.md"),"utf8");
 confere("permissões não aumentaram",m.permissions.slice().sort().join()==="alarms,storage"&&m.host_permissions.length===3&&!m.externally_connectable&&!m.web_accessible_resources);
 for(const d of ["raw.githubusercontent.com","rdap.registro.br","rdap.org","s0.wp.com","browserling.com","48 horas"])confere("LEIA-ME cita "+d,l.includes(d))})();

console.log(falhas?`\n${falhas} falha(s).`:"\nTudo certo.");
process.exit(falhas?1:0);
})();
