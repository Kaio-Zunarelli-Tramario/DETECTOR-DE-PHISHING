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
  getBoundingClientRect(){return{width:+this.attrs.width||100,height:regra(this,"height")==="0"?0:+this.attrs.height||20,right:200,left:100,top:100,bottom:120}} get offsetHeight(){return 60}
  get innerText(){if(this.oculto())return"";let o="";const v=n=>{for(const c of n.childNodes){if(c.nodeType===8)continue;if(c.nodeType===3){o+=c.nodeValue;continue}if(/display:\s*none/.test(c.attrs.style||""))continue;if(c.tag==="br"){o+="\n";continue}const b=BLOCO.test(c.tag);if(b&&o&&!o.endsWith("\n"))o+="\n";v(c);if(b&&!o.endsWith("\n"))o+="\n"}};v(this);return o.trim()}
  set innerHTML(h){this._html=h;this.childNodes=[];parse(h,this);mutou(this)} get innerHTML(){return this._html||""}
  contains(e){for(;e;e=e.parentElement)if(e===this)return true;return false}
  todos(){const o=[];const v=n=>{for(const c of n.childNodes)if(c instanceof El){o.push(c);v(c)}};v(this);return o}
  matches(s){return casa(this,s)} closest(s){for(let e=this;e;e=e.parentElement)if(casa(e,s))return e;return null}
  querySelectorAll(s){return this.todos().filter(e=>casa(e,s))} querySelector(s){return this.querySelectorAll(s)[0]||null}
  getElementById(i){return this.todos().find(e=>e.attrs.id===i)||null}
  addEventListener(t,f){(this.lis[t]=this.lis[t]||[]).push(f)} removeEventListener(){}
  click(){(this.lis.click||[]).forEach(f=>f({preventDefault(){}}));if(this.onclick)this.onclick({preventDefault(){}})}
  focus(){} attachShadow(){return this.sombra=new El("shadow")}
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
function abrir(html,{host="mail.google.com",store={}}={}){
  const doc=new El("html"),body=new El("body");doc.appendChild(body);doc.documentElement=doc;doc.body=body;doc.createElement=t=>new El(t);doc.hidden=false;
  const timers=new Map();let n=0,agora=0,obs=null;const msgs=[],gravou=[],ouve=[];
  const g={document:doc,location:{hostname:host,href:"https://"+host+"/mail/",search:""},console,URL,Blob,innerWidth:1200,
    setTimeout:(f,ms=0)=>{timers.set(++n,{f,t:agora+ms});return n},clearTimeout:i=>timers.delete(i),
    getComputedStyle:e=>{const herda=(n,p)=>{for(let x=e;x;x=x.parentElement){const v=regra(x,n);if(v)return v}return p};return{opacity:regra(e,"opacity")||"1",display:regra(e,"display")||(BLOCO.test(e.tag)?"block":"inline"),overflow:regra(e,"overflow")||"visible",fontSize:herda("font-size","14px"),visibility:herda("visibility","visible"),color:cor(herda("color","#000")),backgroundColor:cor(regra(e,"background")||(e.tag==="body"?"#fff":"transparent")),backgroundImage:regra(e,"background-image")||"none"}},
    getSelection:()=>"",MutationObserver:class{constructor(f){obs=f}observe(){}},performance,TextDecoder,TextEncoder,atob,btoa,
    chrome:{storage:{local:{get:(k,cb)=>cb(store),set:(o,cb)=>{Object.assign(store,o);gravou.push(Object.keys(o).join());if(cb)cb()}},onChanged:{addListener:f=>ouve.push(f)}},runtime:{sendMessage:(m,cb)=>{msgs.push(m)}}}};
  g.window=g;g.self=g;g.globalThis=g;vm.createContext(g);
  body.innerHTML=html;vigias.set(doc,e=>{if(obs&&body.contains(e))obs()});
  for(const f of ["isca/knowledge.js","isca/datasets.js","isca/corpus-br.js","isca/engine.js","isca/links.js","content.js"])(prontos[f]=prontos[f]||new vm.Script(fs.readFileSync(path.join(EXT,f),"utf8"),{filename:f})).runInContext(g);
  const passa=ms=>{const fim=agora+ms;for(;;){let k=null;for(const [i,x] of timers)if(x.t<=fim&&(!k||x.t<timers.get(k).t))k=i;if(!k)break;const x=timers.get(k);timers.delete(k);agora=x.t;x.f()}agora=fim};
  const sh=doc.children.find(e=>e.attrs.id==="isca-ext-root").sombra;
  return{doc,body,sh,g,msgs,store,passa,gravou,ouve,E:g.ISCA.engine,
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
const confere=(n,certo,extra="")=>{console.log((certo?"ok   ":"FALHA ")+n+(certo||extra===""?"":" -> "+extra));if(!certo)falhas++};
const pct=s=>{const m=/(\d+)%/.exec(s.fab());return m?+m[1]:null};
const abre=(h,o)=>{const s=abrir(h,o);s.passa(1000);return s};
// Só a nota: reaproveita uma aba (carregar o motor é a parte lenta), sempre passando pela lista entre dois e-mails
const abas={};
const nota=(h,o)=>{if(o&&o.store)return pct(abre(h,o));const k=(o&&o.host)||"gmail",s=abas[k]=abas[k]||abrir("",o);s.muda("<div>lista</div>");if(pct(s)!==null)throw new Error("nota presa");s.muda(h);return pct(s)};
const texto=s=>s.painel().innerText;
const rem=s=>{let v="";const f=s.E.analyze;s.E.analyze=i=>{v=i.sender;return f(i)};s.painel();s.sh.getElementById("again").click();s.E.analyze=f;return v};
const G="<p>Detectamos acesso suspeito. Digite sua senha e o token agora ou a conta sera bloqueada.</p><p><a href='https://itau-seguranca.example/login'>Acessar itau.com.br</a></p>";
const BOM=msg("ana@loja-ana.example","Ana","<p>Oi, tudo certo por aqui, ate amanha.</p>");

(async()=>{
/* E1: remetente e selo só do cabeçalho */
{const an=n=>`<div class="hq gt"><button aria-label="Baixar o anexo ${n}">x</button><span aria-label="${n}">y</span></div>`;
 const f="<p>Prezado cliente, sua fatura esta em aberto. Pague hoje o boleto por Pix para evitar a suspensao do servico. Informe seu CPF e senha em <a href='https://cobranca-azul.example/fatura'>ver fatura</a></p>",l="<p>Sua encomenda chegou. Confirme o endereco em <a href='https://cobranca-azul.example/e'>confirmar</a></p>";
 for(const [n,c] of [["golpe",f],["leve",l]]){const base=nota(gmail("Fatura",msg("contato@cobranca-azul.example","Cobranca Azul",c,an("fatura.pdf"))));
  for(const a of ["remetente verificado.pdf","Remetente verificado","O remetente deste e-mail confirmou que e o proprietario do dominio itau.com.br"]){const s=abre(gmail("Fatura",msg("contato@cobranca-azul.example","Cobranca Azul",c,an(a))));confere(`anexo "${a.slice(0,30)}" não vira selo (${n}, ${base}%)`,pct(s)===base&&!/selo azul/.test(texto(s)),s.fab())}
  const falso=abre(gmail("Fatura",msg("contato@cobranca-azul.example","Remetente verificado",c,"",'<img alt="Remetente verificado">')));confere("nome \"Remetente verificado\" não vira selo ("+n+")",!/selo azul/.test(texto(falso)));
  const para=abre(gmail("Fatura",msg("contato@cobranca-azul.example","Azul",c,"",'<span class="g2" email="x@y.example" aria-label="Remetente verificado">x</span>')));confere("destinatário não vira selo ("+n+")",!/selo azul/.test(texto(para)));}
 const v=abre(gmail("Oi",msg("a@loja-ana.example","Ana","<p>oi, segue o recado</p>","",'<span data-tooltip="O remetente deste e-mail confirmou que é o proprietário do domínio loja-ana.example">x</span>')));confere("selo verdadeiro continua valendo",/selo azul/.test(texto(v)),texto(v).slice(0,200));
 const dentro=abre(gmail("Oi",`<div class="adn"><div class="a3s"><p>Pague</p><span class="gD" email="seguranca@itau.com.br" name="Itau">Itau</span></div></div>`));confere("remetente escrito no corpo não vale",!/itau/i.test(rem(dentro)))}
{const c="<p>Ola, temos uma atualizacao do seu cadastro. Confirme seus dados em <a href='https://www.itau.com.br/x'>nosso site</a> ou responda este e-mail com seu CPF.</p>",de="Golpista &lt;x@golpe-novo.example&gt;",base=nota(out("Atualizacao",de,c),O);
 for(const a of ["seguranca@itau.com.br","Itau &lt;seguranca@itau.com.br&gt;","RE: Itau &lt;seguranca@itau.com.br&gt;"]){const s=abre(out(a,de,c),O);confere(`Outlook: assunto "${a.replace(/&lt;/,"<").replace(/&gt;/,">")}" não vira remetente`,rem(s)==="Golpista <x@golpe-novo.example>"&&pct(s)>=base,s.fab()+" | "+rem(s))}
 const d=abre(out("Oi","<span>Itau &lt;seguranca@itau.com.br&gt;</span> <span>&lt;x@golpe-novo.example&gt;</span>",c),O);confere("Outlook: nome com endereço falso: vale o último endereço",/<x@golpe-novo\.example>$/.test(rem(d)),rem(d));
 const p=abre(out("Oi","x@golpe-novo.example</span></div><div><span>Para: Eu &lt;eu@empresa.example&gt;",c),O);confere("Outlook: destinatário não vira remetente, e avisa que faltou",rem(p)===""&&/endereço de quem enviou/.test(texto(p)),rem(p));
 const x=abre(out("Oi","x@golpe-novo.example</span></div><div role='listbox'><span>Itau &lt;seguranca@itau.com.br&gt;",c),O);confere("Outlook: nome de anexo não vira remetente",rem(x)==="",rem(x));
 const e9=abre(out("Pagamento",de,c,"<div><span>Itau &lt;contato@itau.com.br&gt;</span></div><div id='UniqueMessageBody_0'><p>oi</p></div>"),O);const pares=[],fa=e9.E.analyze;e9.E.analyze=i=>{pares.push(i.sender+" = "+i.body.slice(0,3));return fa(i)};e9.painel();e9.sh.getElementById("again").click();e9.E.analyze=fa;
 confere("Outlook: cada corpo com o seu remetente",[...new Set(pares)].sort().join(" | ")==="Golpista <x@golpe-novo.example> = Ola | Itau <contato@itau.com.br> = oi",pares.join(" | "));
 const corpo=abre(out("Oi",de,c+"<div aria-label='Message body'><p>oi</p></div>"),O);confere("Outlook: corpo falso dentro do corpo não esconde o golpe",pct(corpo)>=base-5,corpo.fab())}

/* E2: a nota de um e-mail nunca aparece em outro */
{const c=u=>gmail("Documento",msg("ana@loja-ana.example","Ana",`<p>Ola, o documento combinado esta aqui: <a href='${u}'>abrir documento</a></p>`)),mau=c("https://itau-seguranca.example/login.php?senha=1");
 const s=abre(c("https://loja-ana.example/doc")),a=pct(s);s.muda(mau);confere(`mesmo tamanho, outro link: ${a}% -> ${pct(s)}%`,pct(s)===nota(mau)&&pct(s)>=60,s.fab());
 const d=t=>gmail("Recado",msg("ana@loja-ana.example","Ana",`<p>${t.padEnd(70,".")}</p>`)),m2=d("Digite a senha e o token do Itau agora ou sera preso");
 const t=abre(d("Oi, segue o recado de hoje. Obrigada e ate logo mais!")),b=pct(t);t.muda(m2);confere(`mesmo tamanho, outro texto: ${b}% -> ${pct(t)}%`,pct(t)===nota(m2)&&pct(t)>=80,t.fab());
 const r=abre(gmail("Oi",BOM));r.painel();const antes=pct(r);r.body.innerHTML=gmail("Conta",msg("aviso@itau-seguranca.example","Itau",G));
 confere("trocou o e-mail: o número some na hora, no botão e no painel",antes!==null&&/Lendo/.test(r.fab())&&pct(r)===null&&!/%/.test(texto(r).replace(/Conferir.*/,"")),r.fab()+" | "+texto(r));
 for(let i=0;i<5;i++){r.body.appendChild(r.doc.createElement("i"));r.passa(500)}confere("tela mudando sem parar: nota nova em até 2,5 s",pct(r)>=80,r.fab());
 const L=abre(gmail("Oi",BOM));L.muda("<div>lista</div>");confere("voltou para a lista: sem nota",/sem nota/.test(L.fab()),L.fab());
 const k=abre(gmail("Oi",BOM)),kp=pct(k);k.body.querySelector("div.a3s").appendChild(k.doc.createElement("b"));k.passa(1000);confere("mudança sem efeito devolve a mesma nota",pct(k)===kp,k.fab())}
{const s=abre(gmail("Oi",BOM)),f=s.E.analyze;s.painel();
 for(const [n,e] of [["exceção",()=>{throw new Error("x")}],["sem número",()=>({level:{id:"low",label:"BAIXO"},percent:NaN})],["vazio",()=>null]]){s.E.analyze=e;s.muda(gmail("Golpe "+n,msg("x@g.example","X","<p>senha "+n+"</p>")));
  confere("erro no motor ("+n+"): sem número e sem \"baixo\"",/Não deu para analisar/.test(s.fab())&&pct(s)===null&&/Trate como suspeito/.test(texto(s))&&!/BAIXO|\d%/.test(texto(s)),s.fab()+" | "+texto(s))}
 s.E.analyze=f;s.sh.getElementById("again").click();confere("tentar de novo funciona",pct(s)!==null,s.fab());
 const l=s.g.ISCA.links.analyzeLink;s.sh.querySelectorAll("[data-tab]").find(b=>b.dataset.tab==="link").click();
 const cola=u=>{const c=s.sh.getElementById("lu");c.value=u;s.sh.getElementById("lf").lis.submit.forEach(f=>f({preventDefault(){}}))};
 cola("https://loja-ana.example/a");const ok1=/risco do link/.test(texto(s));s.g.ISCA.links.analyzeLink=()=>{throw new Error("x")};cola("https://golpe.example/");confere("erro ao conferir link: some a nota do link anterior",ok1&&!/risco do link/.test(texto(s))&&/Trate como suspeito/.test(texto(s)));s.g.ISCA.links.analyzeLink=l;
 const q=abre(gmail("Conta",BOM,msg("x@g.example","X","<p>oi</p>"))),fq=q.E.analyze;let n=0;q.E.analyze=i=>{if(n++%2)throw new Error("x");return fq(i)};q.muda(gmail("Conta 2",BOM,msg("x@g.example","X","<p>oi</p>")));confere("uma mensagem da conversa deu erro: não mostra nota boa",pct(q)===null,q.fab())}

/* E3: o que não foi lido */
for(const n of [30,80,150,299]){const v=nota(gmail("Novidades",msg("ana@loja-ana.example","Ana",`<p>Veja as novidades.</p>${Array.from({length:n},(_,i)=>`<a href='https://loja-ana.example/p${i}'>item ${i}</a> `).join("")}<p><a href='https://itau-seguranca.example/login'>ver mais</a></p>`)));confere(`golpe depois de ${n} links: ${v}%`,v>=50)}
{const muitos=(n,h)=>gmail("Novidades",msg("ana@loja-ana.example","Ana",`<p>Veja as novidades.</p>${Array.from({length:n},(_,i)=>`<a href='${h}${i}'>item ${i}</a> `).join("")}<p><a href='https://itau-seguranca.example/login'>ver mais</a></p>`));
 confere("golpe depois de 900 links do Google",nota(muitos(900,"https://www.google.com/p"))>=50);
 const s=abre(muitos(400,"https://loja-ana.example/p"));confere("mais de 300 links: \"?\" e aviso",/\?/.test(s.fab())&&/links demais/.test(texto(s)),s.fab())}
{const s=abre(gmail("Conta",msg("aviso@itau-seguranca.example","Itau Falso",G),BOM));confere(`conversa: vale a pior (${pct(s)}%) e diz de quem`,pct(s)>=90&&/mensagem de Itau Falso/.test(texto(s)),s.fab());
 const m=abre(gmail("Conta",...Array.from({length:7},()=>BOM)));confere("mais de 5 mensagens abertas: aviso",/\?/.test(m.fab())&&/muitas mensagens/.test(texto(m)),m.fab());
 const c="<p>"+"Noticias da semana da loja. ".repeat(50)+"</p>";
 for(const [n,h] of [["no corpo",msg("ana@loja-ana.example","Ana",c+"<div>[Mensagem cortada] <a href='https://mail.google.com/mail/u/0?view=lg'>Ver toda a mensagem</a></div>")],["fora do corpo",msg("ana@loja-ana.example","Ana",c,"<div class='iX'>[Mensagem cortada] <a>Ver toda a mensagem</a></div>")]]){const x=abre(gmail("Informativo",h));confere("mensagem cortada "+n+": aviso",/\?/.test(x.fab())&&/cortado/.test(texto(x))&&!/Nenhum sinal suspeito/.test(texto(x)),x.fab())}
 const im=abre(gmail("Aviso",msg("ana@loja-ana.example","Ana","<a href='https://loja-ana.example/x'><img src='https://x.example/a.png'></a>")));confere("só imagem: aviso e sem \"nenhum sinal\"",/\?/.test(im.fab())&&/imagem/.test(texto(im))&&!/Nenhum sinal suspeito/.test(texto(im)),im.fab());
 const px=abre(gmail("Oi",msg("ana@loja-ana.example","Ana","<p>Oi, tudo certo.</p><img width='1' height='1' src='https://x.example/p.gif'>")));confere("mensagem curta com pontinho de rastreio: sem aviso",!/\?/.test(px.fab()),px.fab());
 confere("e-mail comum: sem \"?\"",!/\?/.test(abre(gmail("Oi",BOM)).fab()));
 let inc=null;const z=abre(gmail("Oi",BOM)),fz=z.E.analyze;z.E.analyze=i=>{inc=i.incompleto;const r=fz(i);r.meta=Object.assign({},r.meta,{incompleto:["anexo"]});return r};z.muda(gmail("Aviso",msg("ana@loja-ana.example","Ana","<img src='https://x.example/a.png'>")));confere("conversa com o motor: envia e recebe \"incompleto\"",inc&&inc.includes("imagem")&&/Não li os anexos/.test(texto(z)),JSON.stringify(inc))}

/* E4: texto que a tela não mostra */
{const enche="Obrigada pela reuniao de ontem, a ata do projeto segue em anexo e o cafe da equipe sera na sexta. ".repeat(60),fraco="<p>Oi, troquei de numero. Me faz um Pix de 800 reais? Amanha te devolvo.</p>",h=c=>gmail("Aviso",msg("x@aviso-novo.example","Aviso",c)),base=nota(h(fraco));
 for(const e of ["font-size:1px","color:#fff","color:#fdfdfd","color:transparent","opacity:0","display:none","visibility:hidden","height:0;overflow:hidden","color:#222;background:#222"]){const v=nota(h(fraco+`<div style='${e}'>${enche}</div>`));confere(`texto invisível (${e}): ${base}% continua ${v}%`,v>=base-1)}
 const vp=nota(h(fraco+`<div style='opacity:0'><div><span>${enche}</span></div></div>`));confere("invisível pelo bloco de fora",vp>=base-1,vp);
 const picado=nota(h(fraco+enche.split(" ").slice(0,600).map(w=>`<span style='font-size:1px'>${w} </span>`).join("")));confere("invisível em 600 pedaços",picado>=base-1,picado);
 const letra=nota(h("<p>Oi, troquei de numero. Me faz um P<span style='font-size:0px'>qq</span>ix de 800 re<span style='font-size:0px'>zz</span>ais? Amanha te devolvo.</p>"));confere("letras escondidas no meio da palavra",letra>=base-3,letra);
 const claro=nota(h("<div style='background:#036'><p style='color:#fff'>Oi, troquei de numero. Me faz um Pix de 800 reais? Amanha te devolvo.</p></div>"));confere("texto branco em fundo escuro é lido",claro>=base-1,claro);
 const sobre=nota(h("<div style='color:#fff'>Oi, troquei de numero. Me faz um Pix de 800 reais? Amanha te devolvo.</div><p>Bom dia, segue o combinado de ontem.</p>"));confere("golpe escrito na cor do fundo também conta (engano nosso não esconde)",sobre>=50,sobre);
 const s=abrir("");s.body.innerHTML=h(fraco+"<i style='font-size:1px'>ab </i>".repeat(20000));const t=Date.now();s.passa(1000);confere("20 mil pedaços escondidos: rápido e avisa",Date.now()-t<3000&&/\?/.test(s.fab()),(Date.now()-t)+" ms "+s.fab())}

/* E5: treino */
{const clinica=gmail("Consulta confirmada",msg("contato@clinica-vizinha.example","Clinica","<p>Sua consulta esta confirmada para terca, 10h. <a href='https://clinica-vizinha.example/agenda'>Ver agenda</a></p>")),antes=nota(clinica);
 const s=abre(gmail("Conta",msg("x@golpe-novo.example","X","<p>Digite sua senha <a href='https://golpe-novo.example/a'>aqui</a> <a href='https://clinica-vizinha.example/'>clinica</a> <a href='https://www.google.com/x'>g</a></p>")));s.painel();s.gravou.length=0;s.sh.getElementById("t1").click();
 confere("era golpe: bloqueia só o golpista",s.store.treino.bloqueados.map(x=>x.chave).join()==="golpe-novo.example",JSON.stringify(s.store.treino.bloqueados.map(x=>x.chave)));
 confere("treino gravado uma vez",s.gravou.filter(x=>x==="treino").length===1);
 let n=0;const rt=s.E.retrain;s.E.retrain=x=>{n++;rt(x)};s.ouve[0]({treino:{newValue:s.store.treino}},"local");s.passa(10);confere("a aba que gravou não treina de novo",n===0);
 s.doc.hidden=true;s.ouve[0]({treino:{newValue:{...s.store.treino,aba:"outra"}}},"local");s.passa(10);const esc=n;s.doc.hidden=false;s.doc.lis.visibilitychange[0]();confere("outra aba só treina quando está à vista",esc===0&&n===1,esc+","+n);
 const store={treino:s.store.treino},dep=nota(clinica,{store});confere(`clínica citada no golpe: ${antes}% -> ${dep}%`,dep===antes);
 // importar
 const imp=async d=>{const x=abre(gmail("Oi",BOM));let aviso="";x.g.alert=m=>aviso=m;x.painel();const cria=x.doc.createElement;let inp;x.doc.createElement=t=>{const e=cria(t);if(t==="input")inp=e;return e};x.sh.getElementById("timp").click();const j=typeof d==="string"?d:JSON.stringify(d);inp.files=[{size:j.length,text:async()=>j}];await inp.onchange();return{aviso,t:x.store.treino}};
 const ex=(k,l=20)=>Array.from({length:k},(_,i)=>[("exemplo "+i+" ").padEnd(l,"a "),i%2]);
 for(const [n,d] of [["1 MB",{app:"ISCA",exemplos:[["a".repeat(1100000),1]]}],["501 exemplos",{app:"ISCA",exemplos:ex(501)}],["exemplo de 1.501 letras",{app:"ISCA",exemplos:ex(1,1501)}],["501 endereços",{app:"ISCA",confiaveis:Array.from({length:501},(_,i)=>"a"+i+".example")}],["exemplos que não são lista",{app:"ISCA",exemplos:{a:1}}],["um exemplo ruim no meio",{app:"ISCA",exemplos:[["bom exemplo",1],[5,1]],bloqueados:["golpe.example"]}],["endereço ruim",{app:"ISCA",bloqueados:[null]}],["não é JSON","{"],["outro app",{app:"X",exemplos:[]}]]){const r=await imp(d);confere("importar recusa sem mudar nada: "+n,/não consegui importar/.test(r.aviso)&&!r.t,r.aviso)}
 {const r=await imp({app:"ISCA",exemplos:ex(3),confiaveis:["amiga.example"],bloqueados:[{chave:"golpe.example"},{chave:"google.com"}]});confere("importar arquivo bom",!r.aviso&&r.t.exemplos.length===3&&r.t.confiaveis.length===1&&r.t.bloqueados.map(x=>x.chave).join()==="golpe.example",r.aviso)}
 let k=7;const al=m=>(k=(k*1103515245+12345)%2147483648)%m,frase=l=>{let o="";while(o.length<l)o+="pal"+al(8000).toString(36)+" ";return o.slice(0,l)};
 const cheio={treino:{confiaveis:[],bloqueados:[],exemplos:Array.from({length:2000},(_,i)=>[frase(4000),i%2,"x",null,{}])}},t=Date.now();abrir("",{store:cheio});const ms=Date.now()-t;confere(`carga com treino antigo de 8 MB: ${ms} ms`,ms<(process.env.CI?6000:4000))}

/* Injeção de HTML no painel */
{const e='"><img src=x onerror=window.__poc=1><svg onload=window.__poc=1>'.replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");let ruins=0;
 for(const onde of ["assunto","nome","de","corpo","texto","href"]){const v=k=>onde===k?e:"";const s=abre(gmail("Senha "+v("assunto"),msg("x"+v("de")+"@itau-seguranca.example","Itau "+v("nome"),`<p>Digite sua senha ${v("corpo")}</p><a href="https://itau-seguranca.example/a?u=https://b.example/${v("href")}">Entrar ${v("texto")}</a>`),BOM));const p=s.painel(),ve=()=>{if(p.querySelectorAll("img, svg").some(x=>x.attrs.onerror||x.attrs.onload))ruins++};ve();s.sh.querySelectorAll("[data-tab]").find(b=>b.dataset.tab==="link").click();ve()}
 confere("nada do e-mail vira HTML no painel",ruins===0,ruins)}

/* E6 e E7: background.js */
{const store={},h={},on=n=>({addListener:f=>h[n]=f}),agora={t:Date.now()},pedidos=[];let resp;class D extends Date{static now(){return agora.t}}
 const g={console,URL,AbortController,setTimeout:(f,ms)=>setTimeout(f,Math.min(ms,300)),clearTimeout,TextDecoder,Date:D,fetch:async(u,o)=>{pedidos.push([u,o]);return resp(u,o)},chrome:{storage:{local:{get:async k=>k===null?{...store}:{[k]:store[k]},set:async o=>{Object.assign(store,o)},remove:async k=>[].concat(k).forEach(x=>delete store[x])}},alarms:{create(){},onAlarm:on("alarme")},tabs:{create(){}},runtime:{getURL:x=>"chrome-extension://id/"+x,onInstalled:on("inst"),onStartup:on("inicio"),onMessage:on("msg")}}};
 vm.createContext(g);vm.runInContext(fs.readFileSync(path.join(EXT,"background.js"),"utf8"),g);
 const w=ms=>new Promise(r=>setTimeout(r,ms)),alarme=async t=>{h.alarme({name:"lista"});await w(t||60)},idade=d=>new Promise(r=>h.msg({tipo:"idade",dominio:d},{},r));
 const boa=Array.from({length:300},(_,i)=>"https://golpe"+i+".example/x").join("\n");
 resp=()=>new Response(boa+"\njavascript:alert(1)\nhttps://a.example/"+"a".repeat(2100)+"\n"+boa);h.inst();await w(60);confere("lista boa entra, sem linha estranha nem repetida",store.ameacas&&store.ameacas.urls.length===300,store.ameacas&&store.ameacas.urls.length);
 confere("lista: sem cookie e sem dado",pedidos.length===1&&pedidos[0][1].credentials==="omit"&&!pedidos[0][1].body);
 for(const [n,f] of [["2 itens",()=>new Response("https://www.itau.com.br/\nhttps://mail.google.com/")],["vazia",()=>new Response("")],["41 MB",()=>{let i=0;const p=new TextEncoder().encode(("https://legitimo.example/"+"a".repeat(1000)+"\n").repeat(1000));return new Response(new ReadableStream({pull(c){if(i++>=41)c.close();else{lidos=i;c.enqueue(p)}}}))}],["corpo que não termina",()=>new Response(new ReadableStream({start(c){c.enqueue(new TextEncoder().encode(boa))}}))],["erro 500",()=>new Response(boa,{status:500})]]){var lidos=0;resp=f;await alarme(450);confere("lista ruim não troca a boa: "+n,store.ameacas.urls.length===300&&store.ameacas.urls[0]==="https://golpe0.example/x"&&lidos<9,lidos)}
 resp=()=>new Response(Array.from({length:60000},(_,i)=>"https://g"+i+".example/").join("\n"));await alarme(200);confere("no máximo 50 mil endereços",store.ameacas.urls.length===50000,store.ameacas.urls.length);
 const rdap=()=>new Response(JSON.stringify({events:[{eventAction:"registration",eventDate:"2020-01-01"}]}));
 resp=()=>new Response(new ReadableStream({start(c){c.enqueue(new Uint8Array([123]))}}));{const t=Date.now(),r=await idade("lento.example");confere("idade: resposta que não termina tem limite",/Sem resposta/.test(r.erro)&&Date.now()-t<2000,JSON.stringify(r))}
 resp=rdap;confere("idade: consulta boa",(await idade("consultado.example")).criado==="2020-01-01");
 let pior=0;for(let d=0;d<30;d++){resp=rdap;if(d<3)await idade("dia"+d+".example");agora.t+=864e5-60000;resp=()=>new Response(boa);await alarme(15);for(const [k,v] of Object.entries(store))if(k.startsWith("rdap:"))pior=Math.max(pior,agora.t+864e5-v.em)}
 confere("30 dias: nenhuma consulta passa de 48 h",pior<=48*36e5&&!Object.keys(store).some(k=>k.startsWith("rdap:")),(pior/36e5)+" h");
 resp=rdap;await idade("velho.example");agora.t+=10*864e5;resp=()=>new Response(boa);h.inicio();await w(60);confere("ao abrir o navegador, apaga as consultas velhas",!Object.keys(store).some(k=>k.startsWith("rdap:")));
 const n=pedidos.length;for(const d of ["127.0.0.1","localhost","[::1]","a.example/../x","a.example?x=1","a.example@b.example","b.example:80","a\n.br"])await idade(d);confere("idade: endereço estranho não sai",pedidos.length===n)}

/* E8: prévia (mesma tabela do site, tests/seg-entrada.js) */
{const envia=u=>{const c=new El("div"),els={},doc=new El("html");doc.appendChild(c);c.id="caixa";
  const p={document:Object.assign(doc,{body:doc}),location:{hash:"#"+encodeURIComponent(u)},URL,console,window:{close(){}},Image:class{set src(v){els.src=v}},setTimeout(){}};vm.createContext(p);vm.runInContext(fs.readFileSync(path.join(EXT,"previa.js"),"utf8"),p);
  const sim=doc.getElementById("sim");if(els.src)return "SAIU SEM CONFIRMAR";if(!sim)return "";const mostra=doc.querySelector("code").textContent;sim.click();const foi=decodeURIComponent(els.src.split("/v1/")[1].split("?")[0]);return foi===mostra?foi:"MOSTRA "+mostra+" ENVIA "+foi};
 for(const [e,s] of [["https://ana:segredo@loja.example/a?x=1#y","https://loja.example/a"],["https://loja.example:8443/a","https://loja.example/a"],["https://loja.example/u/ana@mail.example/ok","https://loja.example/"],["https://loja.example/u/ana%40mail.example/ok","https://loja.example/"],["https://loja.example/u/ana%2540mail.example/ok","https://loja.example/"],["https://loja.example/cpf/111.444.777-35","https://loja.example/"],["https://loja.example/cpf/11144477735","https://loja.example/"],["https://loja.example/r/A1b2C3d4E5f6G7h8I9j0K1","https://loja.example/"],["https://loja.example/promocao-de-natal/tenis","https://loja.example/promocao-de-natal/tenis"],["http://192.168.0.1/admin",""],["http://localhost/",""],["http://impressora/",""],["http://10.0.0.5/",""],["http://3232235521/",""],["http://[::1]/",""],["http://roteador.local/",""],["http://localhost./",""],["javascript:alert(1)",""],["file:///c:/x",""]]){const r=envia(e);confere("prévia: "+e.slice(0,60)+" -> "+(s||"recusa"),r===s,r)}}

/* Permissões e textos */
{const m=JSON.parse(fs.readFileSync(path.join(EXT,"manifest.json"),"utf8")),l=fs.readFileSync(path.join(EXT,"LEIA-ME.md"),"utf8");
 confere("permissões não aumentaram",m.permissions.slice().sort().join()==="alarms,storage"&&m.host_permissions.length===3&&!m.externally_connectable&&!m.web_accessible_resources);
 for(const d of ["raw.githubusercontent.com","rdap.registro.br","rdap.org","s0.wp.com","browserling.com","48 horas"])confere("LEIA-ME cita "+d,l.includes(d))}

console.log(falhas?`\n${falhas} falha(s).`:"\nTudo certo.");
process.exit(falhas?1:0);
})();
