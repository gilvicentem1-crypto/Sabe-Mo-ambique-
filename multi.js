// Multijogador: mesmo telemóvel, torneio presencial (offline) e torneio online
// Servidor público de TESTE. Para eventos importantes, troque por um servidor próprio.
const BROKER="wss://broker.emqx.io:8084/mqtt";

// ---------- cliente MQTT mínimo ----------
function mqtt(topico,aoReceber,aoEstado){
  let ws,ping,fechado=false;const enc=new TextEncoder(),dec=new TextDecoder();
  const txt=s=>{const b=enc.encode(s);return[b.length>>8,b.length&255,...b]};
  const pacote=(tipo,corpo)=>{let n=corpo.length,len=[];do{let d=n%128;n=n/128|0;len.push(n?d|128:d)}while(n);return new Uint8Array([tipo,...len,...corpo])};
  function ligar(){
    let buf=[];ws=new WebSocket(BROKER,"mqtt");ws.binaryType="arraybuffer";
    ws.onopen=()=>ws.send(pacote(0x10,[...txt("MQTT"),4,2,0,30,...txt("smz"+Math.random().toString(36).slice(2,12))]));
    ws.onmessage=e=>{
      for(const b of new Uint8Array(e.data))buf.push(b);
      for(;;){
        let n=0,m=1,i=1,d;do{if(i>=buf.length)return;d=buf[i++];n+=(d&127)*m;m*=128}while(d&128);
        if(buf.length<i+n)return;
        const tipo=buf[0]>>4,corpo=buf.slice(i,i+n);buf=buf.slice(i+n);
        if(tipo===2){ws.send(pacote(0x82,[0,1,...txt(topico),0]));clearInterval(ping);ping=setInterval(()=>ws.send(new Uint8Array([0xc0,0])),20000)}
        else if(tipo===9)aoEstado(true);
        else if(tipo===3){const l=corpo[0]*256+corpo[1];try{aoReceber(JSON.parse(dec.decode(new Uint8Array(corpo.slice(2+l)))))}catch(x){}}
      }
    };
    ws.onclose=()=>{clearInterval(ping);if(!fechado){aoEstado(false);setTimeout(()=>{if(!fechado)ligar()},2000)}};
  }
  ligar();
  return{enviar(t,obj){if(ws.readyState===1)ws.send(pacote(0x30,[...txt(t),...enc.encode(JSON.stringify(obj))]))},fechar(){fechado=true;clearInterval(ping);ws.close()}};
}

// ---------- utilidades ----------
let rede,relogio,M={};
const LETRAS="ABCD";
function sairMulti(){rede?.fechar();rede=null;clearInterval(relogio);M={};S={ecra:"menu",timer:S.timer};desenhar()}
function ir(ecra){S={ecra,cat:S.cat||"mix",timer:S.timer};desenhar()}
function campo(dica,valor,max,tipo){const i=el(tipo||"input");if(!tipo)i.type="text";i.placeholder=dica;i.setAttribute("aria-label",dica);i.value=valor||"";if(max)i.maxLength=max;return i}
function escolha(rotulo,opcoes,valor){
  el("p",rotulo,"sub");const s=document.createElement("select");s.className="sel";
  for(const[v,t]of opcoes)s.add(new Option(t,v,false,v==valor));app.append(s);return s;
}
const temas=()=>Object.keys(NOMES).map(k=>[k,NOMES[k][0]]);
function sortear(cat,n){
  if(cat!=="mix")return tirar(cat,n);
  const todas=Object.keys(Q),r=[];for(let i=0;i<n;i++)r.push(["hist","geo","hist","geo","geral","mat","agua","port","ing","desp","conc","cien"][i%12]);
  return baralhar(todas.flatMap(k=>tirar(k,r.filter(x=>x===k).length)));
}
const preparar=lista=>lista.map(q=>({q:q[0],c:q[1],o:baralhar(q.slice(1,5)),x:q[5]||""}));
function lerNomes(t){return[...new Set(t.split(/[\n,;]+/).map(n=>n.trim().slice(0,20)).filter(Boolean))].slice(0,12)}
function placar(lista){const ol=el("ol");for(const j of[...lista].sort((a,b)=>b.pts-a.pts)){const li=document.createElement("li");li.textContent=j.nome+" — "+j.pts+" pts";ol.append(li)}}

function menuMulti(){
  el("h2","Com amigos");
  el("button","👥 Vários jogadores, um telemóvel","",()=>ir("m-local"));
  el("button","📋 Torneio presencial (sem internet)","",()=>ir("m-pres"));
  el("button","🌍 Organizar torneio online","",()=>ir("m-criar"));
  el("button","🙋 Entrar num torneio online","",()=>ir("m-entrar"));
}

function desenharMulti(){
  const e=S.ecra;
  // ----- mesmo telemóvel -----
  if(e==="m-local"||e==="m-pres"){
    const pres=e==="m-pres";
    el("h1",pres?"Torneio presencial":"Um telemóvel");
    el("p",pres?"Só o organizador olha para o ecrã. Lê a pergunta em voz alta e marca quem acertou.":"Cada jogador responde na sua vez e passa o telemóvel.","sub");
    const t=campo("Nomes (um por linha)","",300,"textarea");t.rows=4;
    const tema=escolha("Tema",temas(),"mix"),n=escolha(pres?"Número de perguntas":"Perguntas por jogador",pres?[[10,"10"],[20,"20"],[30,"30"]]:[[3,"3"],[5,"5"],[10,"10"]],pres?10:5);
    el("button","Começar","go",()=>{
      const nomes=lerNomes(t.value);if(nomes.length<2){alerta("Escreva pelo menos 2 nomes diferentes.");return}
      ligarAudio();M={j:nomes.map(nome=>({nome,pts:0})),p:preparar(sortear(tema.value,pres?+n.value:n.value*nomes.length)),i:0,certos:new Set()};
      S.cat=tema.value;ir(pres?"m-ler":"m-vez");
    });
    el("button","Voltar","",sairMulti);
  }else if(e==="m-vez"){
    const j=M.j[M.i%M.j.length];el("h1","Vez de "+j.nome);el("p","Passe o telemóvel. Pergunta "+(M.i+1)+" de "+M.p.length,"sub");
    el("button","Sou "+j.nome+", mostrar pergunta","go",()=>{M.esc=undefined;ir("m-resp")});el("button","Terminar","",()=>ir("m-fim"));
  }else if(e==="m-resp"){
    const q=M.p[M.i],j=M.j[M.i%M.j.length],feito=M.esc!==undefined;
    el("p",j.nome+" · "+j.pts+" pts","sub");el("h2",q.q);
    for(const o of q.o)el("button",o,!feito?"":o===q.c?"certa":o===M.esc?"errada":"",()=>{if(M.esc!==undefined)return;M.esc=o;if(o===q.c){j.pts++;somCerto()}else somErro();desenhar()}).disabled=feito;
    if(feito){el("p",q.x);el("button","Continuar","go",()=>{ir(++M.i<M.p.length?"m-vez":"m-fim")})}
  }else if(e==="m-ler"){
    const q=M.p[M.i];el("p","Pergunta "+(M.i+1)+" de "+M.p.length+" · só para o organizador","sub");el("h2",q.q);
    q.o.forEach((o,k)=>el("div",LETRAS[k]+") "+o+(o===q.c?"  ✓":""),"rev"+(o===q.c?" certa":"")));
    el("p",q.x);el("h2","Quem acertou?");
    M.j.forEach((j,k)=>el("button",(M.certos.has(k)?"✓ ":"")+j.nome+" · "+j.pts+" pts",M.certos.has(k)?"certa":"",()=>{M.certos.has(k)?M.certos.delete(k):M.certos.add(k);desenhar()}));
    el("button","Confirmar e avançar","go",()=>{M.certos.forEach(k=>M.j[k].pts++);M.certos.clear();ir(++M.i<M.p.length?"m-ler":"m-fim")});
    el("button","Terminar","",()=>ir("m-fim"));
  }else if(e==="m-fim"){
    el("h1","🏆 Classificação");placar(M.j);el("button","Voltar ao menu","go",sairMulti);
  }
  // ----- online: organizador -----
  else if(e==="m-criar"){
    el("h1","Organizar torneio");el("p","Precisa de internet. Não feche a aplicação durante o torneio.","sub");
    const tema=escolha("Tema",temas(),"mix"),n=escolha("Número de perguntas",[[5,"5"],[10,"10"],[20,"20"],[30,"30"]],10),
      tempo=escolha("Tempo por pergunta",[[20,"20 segundos"],[30,"30 segundos"],[60,"60 segundos"]],30),
      ver=escolha("Os jogadores vêem",[[1,"A pergunta e as opções (sem a resposta)"],[0,"Só os botões A, B, C, D"]],1);
    el("p","Perguntas próprias (opcional), uma por linha:\npergunta | resposta certa | errada | errada | errada","sub").style.whiteSpace="pre-line";
    const meu=campo("Deixe vazio para usar as do jogo","",20000,"textarea");meu.rows=4;
    el("button","Criar sala","go",()=>{
      let lista;const linhas=meu.value.split("\n").map(l=>l.trim()).filter(Boolean);
      if(linhas.length){lista=linhas.map(l=>l.split("|").map(x=>x.trim().slice(0,200)));
        const mau=lista.findIndex(q=>q.length<5||q.slice(0,5).some(x=>!x)||new Set(q.slice(1,5)).size<4);
        if(mau>=0){alerta("Linha "+(mau+1)+": são precisas a pergunta e 4 respostas diferentes, separadas por |");return}
      }else lista=sortear(tema.value,+n.value);
      ligarAudio();
      M={sala:String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000),p:preparar(lista),i:0,j:{},fase:"espera",tempo:+tempo.value,ver:!!+ver.value,resp:{},ligado:false};
      rede=mqtt("sabemz/"+M.sala+"/org",receberOrg,ok=>{M.ligado=ok;desenhar()});
      relogio=setInterval(tiqueOrg,1000);ir("m-org");
    });
    el("button","Voltar","",sairMulti);
  }else if(e==="m-org"){
    const js=Object.entries(M.j),q=M.p[M.i];
    el("p",(M.ligado?"🟢 Ligado":"🟡 A ligar…")+" · Sala","sub");el("div",M.sala,"nota");
    if(M.fase==="espera"){
      el("p","Os jogadores escolhem «Entrar num torneio online» e escrevem este código.","sub");el("h2","Jogadores: "+js.length);
      for(const[,j]of js)el("div",j.nome,"rev");
      el("button","Começar torneio","go",()=>{if(!js.length){alerta("Espere que entre pelo menos um jogador.");return}abrirPergunta()});
    }else if(M.fase==="fim"){el("h2","🏆 Classificação final");placar(Object.values(M.j))}
    else{
      el("p","Pergunta "+(M.i+1)+" de "+M.p.length+(M.fase==="aberta"?" · ⏱ "+M.resta+" s":"")+" · responderam "+Object.keys(M.resp).length+"/"+js.length,"sub");el("h2",q.q);
      q.o.forEach((o,k)=>el("div",LETRAS[k]+") "+o+(o===q.c?"  ✓":"")+" · "+Object.values(M.resp).filter(r=>r===k).length,"rev"+(o===q.c?" certa":"")));
      if(M.fase==="aberta")el("button","Fechar e mostrar resposta","go",revelarOrg);
      else{el("p",q.x);placar(Object.values(M.j));el("button",M.i+1<M.p.length?"Próxima pergunta":"Ver classificação final","go",()=>{if(++M.i<M.p.length)abrirPergunta();else{M.i--;M.fase="fim";difundir();desenhar()}})}
    }
    el("button","Encerrar sala","",()=>{if(!M.confirma){M.confirma=true;alerta("Toque outra vez em «Encerrar sala» para confirmar.");return}rede.enviar("sabemz/"+M.sala+"/jog",{fase:"fechada"});sairMulti()});
  }
  // ----- online: jogador -----
  else if(e==="m-entrar"){
    el("h1","Entrar no torneio");let nome="";try{nome=localStorage.getItem("quiz-mz-nome")||""}catch(x){}
    const sala=campo("Código da sala (6 números)","",6);sala.inputMode="numeric";const nm=campo("O seu nome",nome,20);
    el("button","Entrar","go",()=>{
      const c=sala.value.trim(),n=nm.value.trim().slice(0,20);
      if(!/^\d{6}$/.test(c)||!n){alerta("Escreva os 6 números e o seu nome.");return}
      try{localStorage.setItem("quiz-mz-nome",n)}catch(x){}
      let id="";try{id=localStorage.getItem("quiz-mz-id")||""}catch(x){}
      if(!id){id=Math.random().toString(36).slice(2,10);try{localStorage.setItem("quiz-mz-id",id)}catch(x){}}
      ligarAudio();M={sala:c,nome:n,id,est:null,ligado:false,esc:null};
      rede=mqtt("sabemz/"+c+"/jog",receberJog,ok=>{M.ligado=ok;desenhar()});
      relogio=setInterval(tiqueJog,2000);ir("m-jog");
    });
    el("button","Voltar","",sairMulti);
  }else if(e==="m-jog"){
    const s=M.est,eu=s?.jog?.[M.id];
    el("p",(M.ligado?"🟢 ":"🟡 A ligar… ")+M.nome+" · Sala "+M.sala+(eu?" · "+eu.pts+" pts":""),"sub");
    if(!s)el("h2","À procura da sala… confirme o código.");
    else if(s.fase==="fechada")el("h2","O organizador encerrou a sala.");
    else if(!eu)el("h2","A entrar…");
    else if(s.fase==="espera")el("h2","Está dentro! Espere pelo organizador.");
    else if(s.fase==="fim"){el("h1","🏆 Classificação");placar(Object.values(s.jog))}
    else{
      const aberta=s.fase==="aberta";
      el("h2",s.q?s.q:"Pergunta "+(s.i+1)+": ouça o organizador");
      for(let k=0;k<4;k++){
        const cls=!aberta?(k===s.certa?"certa":k===M.esc?"errada":""):(k===M.esc?"escolhida":"");
        el("button",LETRAS[k]+(s.o?") "+s.o[k]:""),cls,()=>{if(M.esc!==null||M.est.fase!=="aberta")return;M.esc=k;enviarResposta();desenhar()}).disabled=!aberta||M.esc!==null;
      }
      el("p",aberta?(M.esc===null?"Responda antes que o tempo acabe.":"Resposta enviada. Aguarde…"):M.esc===s.certa?"✅ Certo!":"❌ Não foi desta.");
    }
    el("button","Sair","",sairMulti);
  }
}
function alerta(t){app.querySelector(".aviso")?.remove();const p=el("p",t,"aviso rev errada");p.scrollIntoView({block:"nearest"})}

// ---------- lógica do organizador (é ele que decide tudo) ----------
function estado(){
  const q=M.p[M.i],s={fase:M.fase,i:M.i,jog:M.j,resp:Object.keys(M.resp)};
  if(M.fase==="aberta"||M.fase==="revelada"){if(M.ver){s.q=q.q;s.o=q.o}if(M.fase==="revelada")s.certa=q.o.indexOf(q.c)}
  return s;
}
const difundir=()=>rede?.enviar("sabemz/"+M.sala+"/jog",estado());
function abrirPergunta(){M.fase="aberta";M.resp={};M.tempos={};M.resta=M.tempo;M.ini=Date.now();difundir();desenhar()}
function revelarOrg(){
  if(M.fase!=="aberta")return;M.fase="revelada";const q=M.p[M.i],certa=q.o.indexOf(q.c);
  for(const[id,k]of Object.entries(M.resp))if(k===certa)M.j[id].pts+=100+Math.max(0,Math.round(50*(1-M.tempos[id]/(M.tempo*1000))));
  difundir();desenhar();
}
function receberOrg(m){
  if(!M.j||typeof m.id!=="string"||!/^[a-z0-9]{4,12}$/.test(m.id))return;
  if(m.t==="entrar"){
    if(!Object.hasOwn(M.j,m.id)){
      if(M.fase==="fim"||Object.keys(M.j).length>=40)return;
      let nome=String(m.nome||"Jogador").slice(0,20);if(Object.values(M.j).some(j=>j.nome===nome))nome+=" ("+m.id.slice(0,3)+")";
      M.j[m.id]={nome,pts:0};desenhar();
    }
    difundir();
  }else if(m.t==="resp"&&M.fase==="aberta"&&m.i===M.i&&Object.hasOwn(M.j,m.id)&&!Object.hasOwn(M.resp,m.id)&&[0,1,2,3].includes(m.k)){
    M.resp[m.id]=m.k;M.tempos[m.id]=Date.now()-M.ini;
    if(Object.keys(M.resp).length===Object.keys(M.j).length)revelarOrg();else{difundir();desenhar()}
  }
}
function tiqueOrg(){
  if(M.fase==="aberta"){M.resta=Math.max(0,M.tempo-Math.floor((Date.now()-M.ini)/1000));if(!M.resta)return revelarOrg();desenhar()}
  difundir();
}

// ---------- lógica do jogador ----------
const enviarResposta=()=>rede.enviar("sabemz/"+M.sala+"/org",{t:"resp",id:M.id,i:M.est.i,k:M.esc});
function tiqueJog(){
  if(!M.est||!M.est.jog?.[M.id])rede.enviar("sabemz/"+M.sala+"/org",{t:"entrar",id:M.id,nome:M.nome});
  else if(M.est.fase==="aberta"&&M.esc!==null&&!M.est.resp.includes(M.id))enviarResposta();
}
function receberJog(s){
  if(!s||!s.fase||S.ecra!=="m-jog")return;
  const antes=M.est;
  if(!antes||antes.i!==s.i||(s.fase==="aberta"&&antes.fase!=="aberta"))M.esc=null;
  if(antes&&antes.fase==="aberta"&&s.fase==="revelada"&&M.esc!==null)(M.esc===s.certa?somCerto:somErro)();
  M.est=s;
  if(JSON.stringify(antes)!==JSON.stringify(s))desenhar();
  if(!s.jog?.[M.id])tiqueJog();
}
