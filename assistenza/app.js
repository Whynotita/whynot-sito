"use strict";
/* WHY NOT · Assistenza · app unica per due accessi separati.
   Le pagine /assistenza/ (clienti) e /staff/ (staff) impostano window.APP_MODE e caricano questo file. */
const MODE = window.APP_MODE === "staff" ? "staff" : "client";
const BASE = window.APP_BASE || "/assistenza/";
const CFG = window.ASSISTENZA_CONFIG || {};
const DEMO = !(CFG.url && CFG.anonKey);
const CATS = {social:"Social",ads:"Pubblicità (ADV)",sito:"Sito web",grafica:"Grafica",video:"Video",altro:"Altro"};
const STATI = {nuovo:"Nuovo",in_carico:"In carico",in_attesa:"In attesa del cliente",chiuso:"Chiuso"};
const ACCEPT = "image/*,video/mp4,video/quicktime,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv";
const MAX_MB = 25, MAX_FILES = 5;
const STAFF_DOMAIN = "@whynotdigitalagency.com";
const isStaffMail = m => (m||"").trim().toLowerCase().endsWith(STAFF_DOMAIN) && (m.match(/@/g)||[]).length===1;
const RECOVERY = /type=recovery/.test(location.hash);
let LASTMAIL = "";
const $app = document.getElementById("app");

/* ---------- elementi ---------- */
function h(tag, attrs, ...kids){
  const e = document.createElement(tag);
  for (const [k,v] of Object.entries(attrs||{})) {
    if (k==="class") e.className=v; else if (k.startsWith("on")) e.addEventListener(k.slice(2),v);
    else if (v!==false && v!=null) e.setAttribute(k,v===true?"":v);
  }
  for (const c of kids.flat()) if (c!=null && c!==false) e.append(c.nodeType?c:document.createTextNode(c));
  return e;
}
const fmt = d => new Date(d).toLocaleString("it-IT",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"});
const kb = n => n>=1048576 ? (n/1048576).toFixed(1)+" MB" : Math.max(1,Math.round(n/1024))+" KB";
const safe = n => n.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^\w.\-]+/g,"_").slice(-80);
const okTipo = f => /^(image\/|video\/mp4|video\/quicktime|application\/pdf|text\/)/.test(f.type) || /\.(pdf|docx?|xlsx?|pptx?|txt|csv|heic|heif|jpe?g|png|webp|mp4|mov)$/i.test(f.name);

/* ---------- allegati: scelta file ---------- */
function filePicker(){
  const inp = h("input",{type:"file",multiple:true,accept:ACCEPT});
  const info = h("div",{class:"flist"}), err = h("div",{class:"err"});
  let files = [];
  inp.addEventListener("change",()=>{
    err.textContent=""; const buoni=[], scartati=[];
    for (const f of Array.from(inp.files)) {
      if (!okTipo(f)) scartati.push(f.name+" (tipo non accettato)");
      else if (f.size>MAX_MB*1048576) scartati.push(f.name+" (oltre "+MAX_MB+" MB)");
      else buoni.push(f);
    }
    if (buoni.length>MAX_FILES) { scartati.push("al massimo "+MAX_FILES+" file per volta"); buoni.length=MAX_FILES; }
    files = buoni;
    info.textContent = files.length ? files.map(f=>f.name+" · "+kb(f.size)).join("  |  ") : "";
    if (scartati.length) err.textContent = "Non aggiunti: "+scartati.join(", ");
    if (!buoni.length) inp.value="";
  });
  const box = h("div",{class:"filebox"}, h("small",{class:"note"},"Foto, video, PDF o documenti: massimo "+MAX_FILES+" file da "+MAX_MB+" MB."), h("br"), inp, info, err);
  return { el: box, get files(){return files}, reset(){files=[];inp.value="";info.textContent="";err.textContent=""}, disable(v){inp.disabled=v;box.style.opacity=v?.5:1} };
}
function attList(list){
  if (!list||!list.length) return null;
  return h("div",{class:"att"}, list.map(a=>h("a",{href:a.url||"#",target:"_blank",rel:"noopener"},
    /^image\//.test(a.mime||"")&&a.url?h("img",{src:a.url,alt:""}):null,
    h("span",{}, a.name, h("small",{}, kb(a.size||0))))));
}

/* ---------- app installabile ---------- */
let invito=null;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();invito=e;});
function installBox(){
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  if (standalone) return null;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (ios) return h("div",{class:"inst"},"Per averla come app sul telefono: tocca ", h("b",{},"Condividi"), " (il quadrato con la freccia) e poi ", h("b",{},"Aggiungi alla schermata Home"), ".");
  const b = h("div",{class:"inst hide"},"Puoi installarla come app sul telefono.", h("button",{class:"btn",onclick:async()=>{if(!invito)return;invito.prompt();await invito.userChoice;invito=null;b.classList.add("hide")}},"Installa"));
  const t = setInterval(()=>{ if(invito){b.classList.remove("hide");clearInterval(t)} },500); setTimeout(()=>clearInterval(t),8000);
  return b;
}
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(()=>{});
if ("serviceWorker" in navigator && window.APP_SW) navigator.serviceWorker.register(window.APP_SW).catch(()=>{});

/* ---------- dati: demo ---------- */
function demoApi(){
  const staff = MODE==="staff";
  const me = staff ? {role:"staff",name:"Matteo",client_id:null,client_name:null}
                   : {role:"client",name:"Claudia",client_id:"c1",client_name:"Claudia Ferraro"};
  let n=10; const now=()=>new Date().toISOString();
  const T=[
    {id:"t1",client_id:"c1",client_name:"Claudia Ferraro",subject:"Cambiare la foto di copertina",body:"Possiamo mettere la foto nuova di dicembre?",category:"social",urgency:"normale",status:"in_carico",assignee:"Matteo",created_at:now(),updated_at:now()},
    {id:"t2",client_id:"c2",client_name:"Tenuta Matteraia",subject:"Il sito non carica le foto",body:"Da ieri sera le foto della home sono vuote.",category:"sito",urgency:"urgente",status:"nuovo",assignee:null,created_at:now(),updated_at:now()}];
  const M=[{id:"m1",ticket_id:"t1",author_role:"client",body:"Possiamo mettere la foto nuova di dicembre?",internal:false,created_at:now()},
           {id:"m2",ticket_id:"t1",author_role:"staff",body:"Certo, la prepariamo oggi.",internal:false,created_at:now()},
           {id:"m3",ticket_id:"t1",author_role:"staff",body:"Nota per noi: chiedere a Sara il file.",internal:true,created_at:now()}];
  const A=[];
  const up=(tid,mid,files)=>{for(const f of files)A.push({id:"a"+(++n),ticket_id:tid,message_id:mid,name:f.name,mime:f.type,size:f.size,url:URL.createObjectURL(f)})};
  return {
    async session(){return true}, async signIn(){}, async verify(){}, async signInPw(){}, async signUp(){return {session:false}}, async reset(){}, async setPassword(){}, async userEmail(){return "demo@esempio.it"}, async registerClient(){}, async claimStaff(){}, async signOut(){location.reload()}, async quietOut(){}, async me(){return me},
    async listTickets(){return T.filter(t=>staff||t.client_id==="c1").map(x=>({...x}))},
    async createTicket(t,files){const id="t"+(++n);T.unshift({id,client_id:"c1",client_name:"Claudia Ferraro",status:"nuovo",assignee:null,created_at:now(),updated_at:now(),subject:t.subject,body:t.body,category:t.category,urgency:t.urgency});up(id,null,files||[])},
    async thread(id){return M.filter(m=>m.ticket_id===id&&(staff||!m.internal))},
    async attachments(id){return A.filter(a=>a.ticket_id===id)},
    async addMessage(id,body,internal,files){const mid="m"+(++n);M.push({id:mid,ticket_id:id,author_role:staff?"staff":"client",body,internal:!!internal,created_at:now()});up(id,mid,files||[])},
    async updateTicket(id,p){Object.assign(T.find(t=>t.id===id),p,{updated_at:now()})},
    watch(cb){return setInterval(cb,15000)}
  };
}

/* ---------- dati: Supabase ---------- */
function supaApi(){
  /* sessioni separate: chi entra come staff non entra anche come cliente */
  const sb = supabase.createClient(CFG.url, CFG.anonKey, {auth:{storageKey:"wn-assistenza-"+MODE, persistSession:true, autoRefreshToken:true, detectSessionInUrl:true}});
  const need = r => { if (r.error) throw new Error(r.error.message); return r.data; };
  const upload = async (ticketId,messageId,files)=>{
    for (const f of files) {
      const path = ticketId+"/"+crypto.randomUUID()+"-"+safe(f.name);
      need(await sb.storage.from("allegati").upload(path,f,{contentType:f.type||"application/octet-stream",upsert:false}));
      need(await sb.from("attachments").insert({ticket_id:ticketId,message_id:messageId,path,name:f.name,mime:f.type||null,size:f.size}));
    }
  };
  return {
    async session(){ return (await sb.auth.getSession()).data.session },
    async signIn(email){ need(await sb.auth.signInWithOtp({email, options:{shouldCreateUser:false, emailRedirectTo:location.origin+location.pathname}})) },
    async verify(email,token){ need(await sb.auth.verifyOtp({email, token, type:"email"})) },
    async signInPw(email,password){ need(await sb.auth.signInWithPassword({email, password})) },
    async signUp(email,password){ const d=need(await sb.auth.signUp({email, password, options:{emailRedirectTo:location.origin+location.pathname}})); return {session:!!d.session} },
    async reset(email){ need(await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname})) },
    async setPassword(password){ need(await sb.auth.updateUser({password})) },
    async userEmail(){ return (await sb.auth.getUser()).data.user.email },
    async claimStaff(){ need(await sb.rpc("claim_staff")) },
    async registerClient(d){ need(await sb.rpc("register_client",{p_name:d.name,p_legal:d.legal,p_email:d.email,p_phone:d.phone,p_vat:d.vat,p_sdi:d.sdi})) },
    async signOut(){ await sb.auth.signOut(); location.reload() },
    async quietOut(){ await sb.auth.signOut() },
    async me(){
      const uid=(await sb.auth.getUser()).data.user.id;
      const p=need(await sb.from("profiles").select("role,client_id,display_name,clients(name)").eq("user_id",uid).maybeSingle());
      if(!p) return null;
      return {role:p.role,name:p.display_name||"",client_id:p.client_id,client_name:p.clients&&p.clients.name};
    },
    async listTickets(){
      const d=need(await sb.from("tickets").select("*,clients(name,legal_name,contact_email,phone,vat,sdi)").order("updated_at",{ascending:false}));
      return d.map(t=>({...t,client_name:t.clients&&t.clients.name,client_info:t.clients||null}));
    },
    async createTicket(t,files){
      const me=await this.me();
      const r=need(await sb.from("tickets").insert({client_id:me.client_id,subject:t.subject,body:t.body,category:t.category,urgency:t.urgency}).select("id").single());
      if (files&&files.length) await upload(r.id,null,files);
    },
    async thread(id){ return need(await sb.from("messages").select("*").eq("ticket_id",id).order("created_at")) },
    async attachments(id){
      const rows=need(await sb.from("attachments").select("*").eq("ticket_id",id).order("created_at"));
      if(!rows.length) return [];
      const s=need(await sb.storage.from("allegati").createSignedUrls(rows.map(r=>r.path),3600));
      const m={}; s.forEach(x=>{m[x.path]=x.signedUrl});
      return rows.map(r=>({...r,url:m[r.path]}));
    },
    async addMessage(id,body,internal,files){
      const me=await this.me();
      const r=need(await sb.from("messages").insert({ticket_id:id,body,author_role:me.role,internal:me.role==="staff"&&!!internal}).select("id").single());
      if (files&&files.length) await upload(id,r.id,files);
    },
    async updateTicket(id,p){ need(await sb.from("tickets").update(p).eq("id",id)) },
    watch(cb){ const ch=sb.channel("ass").on("postgres_changes",{event:"*",schema:"public"},cb).subscribe(); return {ch} }
  };
}

const api = DEMO ? demoApi() : supaApi();
let ME=null, FILTRO="attivi", CLI="", APERTO=null, LISTA=[];
const STAFF = MODE==="staff";

/* ---------- schermate ---------- */
function topbar(){
  return h("header",{}, h("img",{src:BASE+"logo-nero.png",alt:"WHY NOT"}),
    h("div",{}, h("b",{},STAFF?"Area staff":"Assistenza"), h("br"), h("small",{}, STAFF?"WHY NOT Digital Agency":ME.client_name)),
    h("span",{class:"sp"}), h("button",{class:"btn ghost",onclick:()=>api.signOut()},"Esci"));
}
function login(msg, vista){
  vista = vista || "pw";
  const em=h("input",{type:"email",placeholder:"la tua email",autocomplete:"email",required:true,value:LASTMAIL});
  em.addEventListener("input",()=>{LASTMAIL=em.value});
  const pw=h("input",{type:"password",placeholder:"password",autocomplete:vista==="crea"?"new-password":"current-password",required:true,minlength:vista==="crea"?8:1});
  const pw2=h("input",{type:"password",placeholder:"ripeti la password",autocomplete:"new-password",required:true,minlength:8});
  const out=h("p",{class:msg?"err":"note"},msg||"");
  const say=(t,err)=>{out.className=err?"err":"note";out.textContent=t};
  const inst=installBox();
  let titolo=STAFF?"Area staff":"Assistenza clienti", sotto="", corpo, extra=[];
  if (vista==="pw") {
    sotto = STAFF?"Accesso riservato a chi lavora in WHY NOT.":"Entra con la tua email e la tua password. Resti collegato su questo dispositivo.";
    const go=h("button",{class:"btn",type:"submit"},"Entra");
    corpo=h("form",{onsubmit:async e=>{e.preventDefault();go.disabled=true;
      try{await api.signInPw(em.value.trim(),pw.value);location.reload();}
      catch(x){say("Email o password non corrette, oppure l'email non è ancora confermata.",true);go.disabled=false;}}}, em, pw, h("p",{},go), out);
    extra=[ h("p",{class:"alt"}, h("button",{type:"button",class:"lnk",onclick:()=>login("","reset")},"Password dimenticata o primo accesso?")),
            h("p",{class:"alt"}, h("button",{type:"button",class:"lnk",onclick:()=>login("","link")},"Entra con un link o un codice via email")),
            h("p",{class:"alt"},STAFF?"Sei dello staff e non hai ancora un account? ":"Non hai ancora un account? ", h("button",{type:"button",class:"lnk",onclick:()=>login("","crea")},"Crea account")) ];
  } else if (vista==="crea") {
    sotto=STAFF?"Crea il tuo account con la tua email WHY NOT e una password. Dopo aver confermato l'email entri automaticamente e resti collegato.":"Crea il tuo account con email e password. Subito dopo ti chiediamo i dati della tua attività.";
    const go=h("button",{class:"btn",type:"submit"},"Crea account");
    corpo=h("form",{onsubmit:async e=>{e.preventDefault();
      if(STAFF && !isStaffMail(em.value)){say("Per lo staff serve un indirizzo "+STAFF_DOMAIN+".",true);return;}
      if(pw.value!==pw2.value){say("Le due password non coincidono.",true);return;}
      if(pw.value.length<8){say("La password deve avere almeno 8 caratteri.",true);return;}
      go.disabled=true;
      try{const r=await api.signUp(em.value.trim(),pw.value); if(r&&r.session){location.reload();return;}
        say("Ti abbiamo scritto per confermare l'email. Apri la mail, premi il pulsante, poi torna qui ed entra con la password.");}
      catch(x){say("Non è stato possibile creare l'account. Controlla i dati e riprova.",true);go.disabled=false;}}}, em, pw, pw2, h("p",{},go), out);
    extra=[ h("p",{class:"alt"},"Hai già un account? ", h("button",{type:"button",class:"lnk",onclick:()=>login("","pw")},"Entra")) ];
  } else if (vista==="reset") {
    sotto="Scrivi la tua email: ti mandiamo un link per scegliere la password. Vale anche se è la prima volta che entri.";
    const go=h("button",{class:"btn",type:"submit"},"Inviami il link");
    corpo=h("form",{onsubmit:async e=>{e.preventDefault();go.disabled=true;
      try{await api.reset(em.value.trim());say("Se l'indirizzo è registrato, ti è arrivata una mail per scegliere la password. Controlla anche lo spam.");}
      catch(x){say("Qualcosa non ha funzionato. Riprova tra poco.",true);}
      go.disabled=false;}}, em, h("p",{},go), out);
    extra=[ h("p",{class:"alt"}, h("button",{type:"button",class:"lnk",onclick:()=>login("","pw")},"← Torna all'accesso")) ];
  } else { // link o codice
    sotto="Scrivi la tua email: ti mandiamo un link per entrare, senza password.";
    const code=h("input",{inputmode:"numeric",autocomplete:"one-time-code",maxlength:8,placeholder:"codice della mail"});
    const cbtn=h("button",{class:"btn",type:"submit"},"Entra con il codice");
    const cform=h("form",{class:"hide",style:"margin-top:14px",onsubmit:async e=>{e.preventDefault();cbtn.disabled=true;
      try{await api.verify(em.value.trim(),code.value.replace(/\s+/g,""));location.reload();}
      catch(x){say("Codice non valido o scaduto. Richiedi un nuovo link.",true);cbtn.disabled=false;}}},
      h("label",{},"Se sei nell'app installata, scrivi qui il codice che trovi nella mail"), code, h("p",{},cbtn));
    const go=h("button",{class:"btn",type:"submit"},"Inviami il link");
    corpo=h("div",{}, h("form",{onsubmit:async e=>{e.preventDefault();go.disabled=true;
      try{await api.signIn(em.value.trim());say("Se l'indirizzo è registrato, ti è arrivata una mail con il link e con un codice. Controlla anche lo spam.");cform.classList.remove("hide");code.focus();}
      catch(x){say("Qualcosa non ha funzionato. Riprova tra poco.",true);}
      go.disabled=false;}}, em, h("p",{},go), out), cform);
    extra=[ h("p",{class:"alt"}, h("button",{type:"button",class:"lnk",onclick:()=>login("","pw")},"← Torna all'accesso con password")) ];
  }
  $app.replaceChildren(h("main",{}, h("div",{class:"login"}, h("img",{src:BASE+"logo-nero.png",alt:"WHY NOT"}),
    h("h1",{},titolo), h("p",{class:"sub"},sotto), corpo, extra, inst,
    h("p",{class:"note",style:"font-size:13px;margin-top:18px"},"Usiamo la tua email e i contenuti che ci invii solo per gestire le tue richieste. ", h("a",{href:BASE+"privacy.html",target:"_blank",rel:"noopener"},"Informativa privacy")))));
}
/* nuova password (dopo il link "password dimenticata") */
function nuovaPassword(){
  const pw=h("input",{type:"password",placeholder:"nuova password (almeno 8 caratteri)",autocomplete:"new-password",required:true,minlength:8});
  const pw2=h("input",{type:"password",placeholder:"ripeti la password",autocomplete:"new-password",required:true,minlength:8});
  const out=h("p",{class:"note"}), go=h("button",{class:"btn",type:"submit"},"Salva la password");
  $app.replaceChildren(h("main",{}, h("div",{class:"login"}, h("img",{src:BASE+"logo-nero.png",alt:"WHY NOT"}),
    h("h1",{},"Scegli la tua password"), h("p",{class:"sub"},"Almeno 8 caratteri. Da ora entri con email e password."),
    h("form",{onsubmit:async e=>{e.preventDefault();
      if(pw.value!==pw2.value){out.className="err";out.textContent="Le due password non coincidono.";return;}
      go.disabled=true;
      try{await api.setPassword(pw.value);history.replaceState(null,"",location.pathname);location.reload();}
      catch(x){out.className="err";out.textContent="Non è stato possibile salvarla. Controlla che abbia almeno 8 caratteri e riprova.";go.disabled=false;}}}, pw, pw2, h("p",{},go), out))));
}
/* prima volta di un cliente: i dati dell'attività */
async function registra(){
  const mail=await api.userEmail();
  const f=(ph,opt)=>h("input",Object.assign({placeholder:ph,required:true},opt||{}));
  const nome=f("Es. Hotel Bellavista",{maxlength:120,autocomplete:"organization"});
  const rag=f("Es. Bellavista S.r.l.",{maxlength:160});
  const email=f("email dell'attività",{type:"email",value:mail,maxlength:160,autocomplete:"email"});
  const tel=f("Es. 055 1234567",{type:"tel",maxlength:25,autocomplete:"tel"});
  const iva=f("11 cifre",{inputmode:"numeric",maxlength:14});
  const sdi=f("7 caratteri o 0000000",{maxlength:10,style:"text-transform:uppercase"});
  const out=h("p",{class:"err"}), go=h("button",{class:"btn",type:"submit"},"Salva e continua");
  $app.replaceChildren(topbarMin(), h("main",{}, h("h1",{},"Registra la tua attività"),
    h("p",{class:"sub"},"Ci servono questi dati una volta sola, per gestire richieste e fatturazione."),
    h("form",{class:"card",onsubmit:async e=>{e.preventDefault();out.textContent="";go.disabled=true;
      try{await api.registerClient({name:nome.value,legal:rag.value,email:email.value,phone:tel.value,vat:iva.value,sdi:sdi.value});location.reload();}
      catch(x){out.textContent=(x.message||"Non è stato possibile salvare.").replace(/^.*?:\s*/,"");go.disabled=false;}}},
      h("label",{},"Nome dell'azienda"),nome, h("label",{},"Ragione sociale"),rag, h("label",{},"Email"),email,
      h("label",{},"Telefono"),tel, h("label",{},"Partita IVA"),iva, h("label",{},"Codice SDI"),sdi,
      h("p",{class:"note"},"Usiamo questi dati solo per gestire il rapporto con te. ", h("a",{href:BASE+"privacy.html",target:"_blank",rel:"noopener"},"Informativa privacy")),
      h("p",{},go), out)));
}
function topbarMin(){
  return h("header",{}, h("img",{src:BASE+"logo-nero.png",alt:"WHY NOT"}), h("div",{}, h("b",{},"Assistenza"), h("br"), h("small",{},"Nuovo account")),
    h("span",{class:"sp"}), h("button",{class:"btn ghost",onclick:()=>api.signOut()},"Esci"));
}
async function home(){
  LISTA = await api.listTickets();
  const ok=t=>(FILTRO==="tutti"||(FILTRO==="attivi"?t.status!=="chiuso":t.status===FILTRO)) && (!CLI||t.client_name===CLI);
  const filtri=STAFF?[["attivi","Da seguire"],["nuovo","Nuovi"],["in_carico","In carico"],["in_attesa","In attesa"],["chiuso","Chiusi"],["tutti","Tutti"]]
                    :[["attivi","Aperti"],["chiuso","Chiusi"],["tutti","Tutti"]];
  const nuovi=LISTA.filter(t=>t.status==="nuovo").length;
  const clienti=[...new Set(LISTA.map(t=>t.client_name).filter(Boolean))].sort();
  const inst=installBox();
  $app.replaceChildren(topbar(), h("main",{}, inst,
    h("h1",{}, STAFF?"Ticket dei clienti":"Le tue richieste"),
    h("p",{class:"sub"}, STAFF?`${nuovi} da prendere in carico`:"Scrivici cosa ti serve: ti rispondiamo qui."),
    STAFF?null:h("p",{}, h("button",{class:"btn",onclick:nuovo},"+ Nuova richiesta")),
    STAFF&&clienti.length>1?h("select",{class:"fil",onchange:e=>{CLI=e.target.value;home()}}, h("option",{value:""},"Tutti i clienti"), clienti.map(c=>h("option",{value:c,selected:CLI===c},c))):null,
    h("div",{class:"tabs"}, filtri.map(([k,l])=>h("button",{class:FILTRO===k?"on":"",onclick:()=>{FILTRO=k;home()}},l))),
    LISTA.filter(ok).map(t=>h("div",{class:"card tk",onclick:()=>apri(t.id)},
      h("div",{class:"row"}, h("span",{class:"chip "+t.status},STATI[t.status]), t.urgency==="urgente"?h("span",{class:"chip urg"},"Urgente"):null,
        h("span",{class:"sp"}), h("span",{class:"m"},fmt(t.updated_at))),
      h("div",{class:"t"},t.subject),
      h("div",{class:"m"}, (STAFF?t.client_name+" · ":"")+CATS[t.category]+(t.assignee?" · in carico a "+t.assignee:"")))),
    LISTA.filter(ok).length?null:h("p",{class:"note"},"Niente qui.")));
}
function nuovo(){
  const s=h("input",{required:true,maxlength:140,minlength:3,placeholder:"Es. Cambiare la foto di copertina"});
  const c=h("select",{}, Object.entries(CATS).map(([k,v])=>h("option",{value:k},v)));
  const b=h("textarea",{required:true,maxlength:4000,placeholder:"Spiegaci cosa serve, anche con i dettagli."});
  const u=h("select",{}, h("option",{value:"normale"},"Normale"), h("option",{value:"urgente"},"Urgente: blocca il mio lavoro"));
  const fp=filePicker();
  const err=h("p",{class:"err"}), go=h("button",{class:"btn",type:"submit"},"Invia la richiesta");
  $app.replaceChildren(topbar(), h("main",{}, h("h1",{},"Nuova richiesta"),
    h("form",{class:"card",onsubmit:async e=>{e.preventDefault();go.disabled=true;go.textContent="Invio in corso…";
      try{await api.createTicket({subject:s.value.trim(),body:b.value.trim(),category:c.value,urgency:u.value},fp.files);FILTRO="attivi";home();}
      catch(x){err.textContent="Non è partita (controlla i file e riprova).";go.disabled=false;go.textContent="Invia la richiesta";}}},
      h("label",{},"Titolo"),s,h("label",{},"Di cosa si tratta"),c,h("label",{},"Cosa ti serve"),b,
      h("label",{},"Foto, video o documenti (facoltativo)"),fp.el,
      h("label",{},"Urgenza"),u,
      h("p",{class:"note"},"Non inviare dati sulla salute o altri dati delicati. ", h("a",{href:BASE+"privacy.html",target:"_blank",rel:"noopener"},"Informativa privacy")),
      h("p",{},go," ",h("button",{class:"btn ghost",type:"button",onclick:home},"Annulla")),err)));
}
async function apri(id){
  APERTO=id; const t=LISTA.find(x=>x.id===id)||(await api.listTickets()).find(x=>x.id===id);
  const msgs=await api.thread(id), allegati=await api.attachments(id);
  const tx=h("textarea",{maxlength:4000,placeholder:"Scrivi un messaggio"}); const int=h("input",{type:"checkbox"});
  const fp=filePicker(); const err=h("p",{class:"err"});
  if (STAFF) int.addEventListener("change",()=>fp.disable(int.checked));
  const send=h("button",{class:"btn",onclick:async()=>{
    const v=tx.value.trim(); const files=int.checked?[]:fp.files; if(!v&&!files.length)return;
    send.disabled=true; send.textContent="Invio…";
    try{await api.addMessage(id,v||"(allegati)",int.checked,files);apri(id)}
    catch(x){err.textContent="Non è partito (controlla i file e riprova).";send.disabled=false;send.textContent="Invia"}}},"Invia");
  const st=h("select",{onchange:async()=>{await api.updateTicket(id,{status:st.value});apri(id)}}, Object.entries(STATI).map(([k,v])=>h("option",{value:k,selected:t.status===k},v)));
  $app.replaceChildren(topbar(), h("main",{},
    h("p",{}, h("button",{class:"btn ghost",onclick:()=>{APERTO=null;home()}},"← Indietro")),
    h("div",{class:"row"}, h("span",{class:"chip "+t.status},STATI[t.status]), t.urgency==="urgente"?h("span",{class:"chip urg"},"Urgente"):null),
    h("h1",{},t.subject),
    h("p",{class:"note"}, (STAFF?t.client_name+" · ":"")+CATS[t.category]+" · aperto il "+fmt(t.created_at)+(t.assignee?" · in carico a "+t.assignee:"")),
    STAFF&&t.client_info&&(t.client_info.vat||t.client_info.phone)?h("div",{class:"card note"}, h("b",{},"Dati del cliente"), h("br"),
      (t.client_info.legal_name||t.client_info.name)+" · P.IVA "+(t.client_info.vat||"—")+" · SDI "+(t.client_info.sdi||"—"), h("br"),
      (t.client_info.contact_email||"")+" · "+(t.client_info.phone||"")):null,
    STAFF?h("div",{class:"card"}, h("div",{class:"row"},
      t.status==="nuovo"?h("button",{class:"btn",onclick:async()=>{await api.updateTicket(id,{status:"in_carico",assignee:ME.name||"Staff"});apri(id)}},"Prendo in carico"):null,
      h("span",{class:"sp"}), h("label",{style:"margin:0"},"Stato"), st)):null,
    h("div",{}, h("div",{class:"msg client"}, h("small",{},"Richiesta iniziale"), t.body, attList(allegati.filter(a=>!a.message_id))),
      msgs.filter(m=>m.body!==t.body||m.author_role!=="client").map(m=>h("div",{class:"msg "+(m.internal?"internal":m.author_role)},
        h("small",{},(m.internal?"Nota interna · ":m.author_role==="staff"?"WHY NOT · ":(STAFF?"Cliente · ":"Tu · "))+fmt(m.created_at)), m.body,
        attList(allegati.filter(a=>a.message_id===m.id))))),
    t.status==="chiuso"&&!STAFF?h("p",{class:"note"},"Richiesta chiusa. Per un nuovo tema apri una nuova richiesta."):
    h("div",{class:"card"}, tx, h("label",{},"Allega foto, video o documenti (facoltativo)"), fp.el,
      STAFF?h("label",{},int," Nota interna (il cliente non la vede)"):null, h("p",{},send), err)));
}

/* ---------- avvio ---------- */
(async()=>{
  if(DEMO) document.getElementById("demo").classList.remove("hide");
  try{
    if(!(await api.session())) return login();
    if (RECOVERY) return nuovaPassword();
    ME=await api.me();
    if(!ME) {
      if (!STAFF) return registra();
      let mail=""; try{ mail=await api.userEmail(); }catch(e){}
      if (isStaffMail(mail)) {
        try { await api.claimStaff(); location.reload(); return; }
        catch(e){ await api.quietOut(); return login("Conferma prima l'email dal link che ti abbiamo mandato, poi entra di nuovo."); }
      }
      await api.quietOut(); return login("Questo indirizzo non è abilitato come staff.");
    }
    if (STAFF && ME.role!=="staff") { await api.quietOut(); return login("Questo accesso è riservato allo staff WHY NOT. I clienti entrano da whynotdigitalagency.com/assistenza."); }
    if (!STAFF && ME.role==="staff") { await api.quietOut(); return login("Sei dello staff: usa l'accesso staff di WHY NOT."); }
    await home();
    api.watch(()=>{ if(!APERTO && document.activeElement.tagName!=="TEXTAREA" && document.activeElement.tagName!=="SELECT") home(); });
  }catch(e){ login("Non riesco a collegarmi. Riprova tra poco."); }
})();
