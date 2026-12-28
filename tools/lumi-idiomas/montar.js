// Junta as traduções de src/ em js/lumi-en.js e js/lumi-es.js
const fs=require("fs"),path=require("path");const repo=path.join(__dirname,"../..");
const K=require("./ctx.js")(repo,["lumi-idiomas"]),I=K.lumiIdiomas;const S="\u0001";
const le=f=>{const p=path.join(__dirname,"src",f);return fs.existsSync(p)?fs.readFileSync(p,"utf8").replace(/\r/g,""):""};
const itens=le("itens.txt").trim().split("\n").map(l=>l.split("|"));
const erros=[];
/* Textos de crise: vêm de src/crise.md, aprovado pelo dono palavra por palavra. O programa só devolve o negrito e os links que o
   português tem no mesmo trecho; não corta, junta nem troca nada. */
function crise(l){
 const L=l.toUpperCase(),secoes=new Map();le("crise.md").split(/^## /m).slice(1).forEach(x=>{const n=x.indexOf("\n");secoes.set((x.slice(0,n).match(/^\w+$/)||x.slice(0,n).match(/OUVIR|foto_intima/)||[""])[0],x.slice(n+1))});
 const linhas=k=>{const t=secoes.get(k)||"",um=t.match(new RegExp("^- \\*\\*"+L+"\\*\\* (.+)$","m"));if(um)return um[1].split(" / ");
  const m=t.match(new RegExp("^\\*\\*"+L+"\\*\\*(?:: (.+))?\\n((?:- .+\\n?)+)","m"));return m?[...(m[1]?[m[1]]:[]),...m[2].trim().split("\n").map(x=>x.slice(2).replace(/^Linha extra para montagem: /,""))]:[]};
 const saida=[];
 for(const [k,blocos] of I.crise()){
  if(k==="criseLingua")continue;
  const tr=linhas(k);if(tr.length!==blocos.length){erros.push(l+" crise "+k+": "+blocos.length+" blocos, "+tr.length+" linhas aprovadas");continue}
  blocos.forEach((pt,i)=>{const ancoras=[...pt.matchAll(/(<a [^>]*>)<b>([^<]+)<\/b><\/a>/g)];let h=tr[i];
   if(/[<>&"]/.test(h))erros.push(l+" crise "+k+": sinal que precisa de cuidado: "+h);
   h=h.replace(/\*\*([^*]+)\*\*/g,(m,t)=>{const j=ancoras.findIndex(a=>a[2]===t);return j<0?"<b>"+t+"</b>":ancoras.splice(j,1)[0][1]+"<b>"+t+"</b></a>"});
   if(ancoras.length)erros.push(l+" crise "+k+": link sem lugar: "+ancoras.map(a=>a[2]));if(h.includes("**"))erros.push(l+" crise "+k+": negrito aberto");
   saida.push(h)});}
 return [I.marcaCrise(),...saida];
}
for(const [ix,l] of [[1,"en"],[2,"es"]]){
 const it=new Map(itens.map(x=>[x[0],x[ix]]));
 const kb={},passos={};
 for(const m of (le(l+"-cartoes1.txt")+"\n"+le(l+"-cartoes2.txt")).matchAll(/^@(\w+)\|(.+)\n(.+)$/gm))kb[m[1]]=[m[2].trim(),...I.blocos(m[3].trim())];
 for(const m of le(l+"-passos.txt").matchAll(/^@(\w+)\|(.+)\n([\s\S]*?)\n=(.+)$/gm))passos[m[1]]={t:m[2],p:m[3].split("\n"),fim:m[4]};
 const d={kb:{},passos:{}};
 for(const c of K.LUMI_KB){const pt=I.partes.kb(c),t=kb[c.id];if(c.id==="foto_intima")continue;if(!t){erros.push(l+" falta "+c.id);continue}
  if(t.length!==pt.length)erros.push(l+" "+c.id+" blocos "+pt.length+"≠"+t.length);
  pt.forEach((b,i)=>{const a=I.pecas(b),x=I.pecas(t[i]||"");if(a.length!==x.length||a.some((y,j)=>!!y.trim()!==!!(x[j]||"").trim()))erros.push(l+" "+c.id+" pedaços:\n  "+b+"\n  "+t[i]);
   const h=s=>(s.match(/<[^>]+>/g)||[]).join("");if(h(b)!==h(t[i]||""))erros.push(l+" "+c.id+" marcas:\n  "+b+"\n  "+t[i]);});
  d.kb[c.id]=[I.marca(pt.join(S)),...t];}
 for(const g of K.LUMI_PASSOS){const t=passos[g.id];if(!t||t.p.length!==g.passos.length){erros.push(l+" guia "+g.id);continue}
  const pt=I.partes.passos(g),tr=[t.t,...t.p.map((x,i)=>"<b>"+(i+1)+".</b> "+x),...I.blocos(t.fim)];
  pt.forEach((b,i)=>{if(I.pecas(b).length!==I.pecas(tr[i]||"").length)erros.push(l+" guia "+g.id+":\n  "+b+"\n  "+tr[i])});
  // textos curtos das telinhas vão uma vez só em txt
  d.passos[g.id]=[I.marca(pt.join(S)),...tr];g.passos.forEach(p=>[p.app,p.tela,...p.itens].forEach(x=>{if(!it.has(x)&&/[a-zà-ú]/i.test(x)&&!/^(WhatsApp|Instagram|Telegram|ISCA|CPF|gov\.br|[\w.]+\.\w+(\/[\w-]+)?)$/.test(x))erros.push(l+" item "+x)}));}
 const g=fs.existsSync(path.join(__dirname,"src/gerais.js"))?require("./src/gerais.js"):[];
 g.forEach(x=>{const a=I.pecas(x[0]),b=I.pecas(x[ix]||"");if(a.length!==b.length||a.some((y,j)=>!!y.trim()!==!!(b[j]||"").trim()))erros.push(l+" geral:\n  "+x[0]+"\n  "+x[ix]);
  const v=s=>(s.match(/[#$@]\d/g)||[]).sort().join();if(v(x[0])!==v(x[ix]||""))erros.push(l+" marcador: "+x[0]);});
 d.crise=crise(l);
 d.txt=[...g.map(x=>[x[0],x[ix]]),...itens.map(x=>[x[0],x[ix]])];
 if(fs.existsSync(path.join(__dirname,"src/temas-"+l+".txt"))){d.temas={};const T=K.lumiImg.TEMAS;for(const m of le("temas-"+l+".txt").matchAll(/^@(\w+)\|(.+)$/gm))d.temas[m[1]]=m[2].split("|");
  for(const t of T){const x=d.temas[t.id];if(!x){erros.push(l+" tema "+t.id);continue}const pt=I.partes.tema(t);if(pt.length!==x.length)erros.push(l+" tema "+t.id+" "+pt.length+"≠"+x.length);x.unshift(I.marca(pt.join(S)));}}
 const linha=o=>Object.entries(o).map(([k,v])=>"    "+k+": "+JSON.stringify(v)).join(",\n");
 const fala=Object.assign({},require("./src/dialogo.js")[l]);
 fala.assuntos=le("assuntos.txt").trim().split("\n").map(x=>x.split(" ## ")).map(x=>[x[0],x[1],x[ix+1]]);
 fala.perguntas=le("perguntas.txt").split("\n").filter(x=>x&&!/^# /.test(x)).map(x=>x.split(" ## ")).map(x=>[x[ix].trim(),x[0]]);
 const extra="  // O que a pessoa escreve: expressões sobre o texto em minúsculas e sem acento\n  D."+l+".fala = {\n"+Object.entries(fala).map(([k,v])=>"    "+k+": "+(Array.isArray(v)?"[\n"+v.map(y=>"      "+JSON.stringify(y)).join(",\n")+"\n    ]":JSON.stringify(v))).join(",\n")+"\n  };\n";
 const out=`/* ISCA — Lumi em ${l==="en"?"inglês":"espanhol"}: textos e perguntas. Só é baixado com o site em ${l==="en"?"inglês":"espanhol"} (ver js/lumi-idiomas.js).
   O primeiro item de cada cartão, guia e cartaz é a impressão do texto em português de onde a tradução saiu.
   "crise" traz os textos de crise e de ameaça, aprovados pelo dono palavra por palavra (tools/lumi-idiomas/src/crise.md). */
(function (K) {
  "use strict";
  const D = K.lumiDados = K.lumiDados || {};
  D.${l} = {
  kb: {
${linha(d.kb)}
  },
  passos: {
${linha(d.passos)}
  },
${d.temas?"  temas: {\n"+linha(d.temas)+"\n  },\n":""}  crise: [
${d.crise.map(x=>"    "+JSON.stringify(x)).join(",\n")}
  ],
  txt: [
${d.txt.map(x=>"    "+JSON.stringify(x)).join(",\n")}
  ]
  };
${extra}})(window.ISCA = window.ISCA || {});
`;
 fs.writeFileSync(path.join(repo,"js/lumi-"+l+".js"),out.replace(/\n/g,"\r\n"));
 console.log(l,Buffer.byteLength(out),"gzip",require("zlib").gzipSync(out).length);
}
console.log(erros.length+" erros");console.log(erros.slice(0,+process.argv[2]||40).join("\n"));
