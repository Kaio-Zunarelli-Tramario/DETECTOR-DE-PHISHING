// Junta as traduções de src/ em js/lumi-en.js e js/lumi-es.js
const fs=require("fs"),path=require("path");const repo=path.join(__dirname,"../..");
const K=require("./ctx.js")(repo,["lumi-idiomas"]),I=K.lumiIdiomas;const S="\u0001";
const le=f=>{const p=path.join(__dirname,"src",f);return fs.existsSync(p)?fs.readFileSync(p,"utf8").replace(/\r/g,""):""};
const itens=le("itens.txt").trim().split("\n").map(l=>l.split("|"));
const erros=[];
for(const [ix,l] of [[1,"en"],[2,"es"]]){
 const it=new Map(itens.map(x=>[x[0],x[ix]]));
 const kb={},passos={};
 for(const m of (le(l+"-cartoes1.txt")+"\n"+le(l+"-cartoes2.txt")).matchAll(/^@(\w+)\|(.+)\n(.+)$/gm))kb[m[1]]=[m[2].trim(),...I.blocos(m[3].trim())];
 for(const m of le(l+"-passos.txt").matchAll(/^@(\w+)\|(.+)\n([\s\S]*?)\n=(.+)$/gm))passos[m[1]]={t:m[2],p:m[3].split("\n"),fim:m[4]};
 const d={kb:{},passos:{}};
 for(const c of K.LUMI_KB){const pt=I.partes.kb(c),t=kb[c.id];if(!t){if(c.id!=="foto_intima")erros.push(l+" falta "+c.id);continue}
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
   Os cartões de crise e de ameaça ficam em português até o dono aprovar a tradução. */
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
${d.temas?"  temas: {\n"+linha(d.temas)+"\n  },\n":""}  txt: [
${d.txt.map(x=>"    "+JSON.stringify(x)).join(",\n")}
  ]
  };
${extra}})(window.ISCA = window.ISCA || {});
`;
 fs.writeFileSync(path.join(repo,"js/lumi-"+l+".js"),out.replace(/\n/g,"\r\n"));
 console.log(l,Buffer.byteLength(out),"gzip",require("zlib").gzipSync(out).length);
}
console.log(erros.length+" erros");console.log(erros.slice(0,+process.argv[2]||40).join("\n"));
