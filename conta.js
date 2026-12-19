// Same origin and storage key on both GitHub Pages sites. Public settings only.
const projetoAFN = { url: 'https://inpgivqtczajzwblonfu.supabase.co', publishableKey: 'sb_publishable_uJQI16uBpsY6p3JkN0AVRw_108fYIxB' };

async function iniciarConta({app, snapshot, apply, describe, home}) {
  if (!projetoAFN.url || !projetoAFN.publishableKey) return;
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(projetoAFN.url) ||
      !projetoAFN.publishableKey.startsWith('sb_publishable_')) return;
  const panel = document.createElement('dialog');
  panel.style.cssText='margin:auto;padding:20px;width:min(520px,calc(100% - 28px));max-width:100%;max-height:calc(100dvh - 28px);overflow-y:auto;border-radius:14px;background:white;color:#152a31;line-height:1.5';
  panel.setAttribute('aria-label','Conta e sincronização');
  document.body.append(panel);
  const note=document.createElement('p');
  note.setAttribute('role','status');
  function button(label,action){
    const b=document.createElement('button');
    b.type='button';
    b.textContent=label;
    b.style.cssText='cursor:pointer;margin:6px 6px 6px 0;padding:8px 12px;background:#16534f;color:white;border-radius:8px';
    b.onclick=async()=>{
      b.disabled=true;
      try {await action();}
      catch {note.textContent='Operação interrompida. Verifique a conexão e confira as versões antes de tentar novamente.';}
      finally {b.disabled=false;}
    };
    return b;
  }
  function showLoginHeader(heading='Salve seu progresso na nuvem'){
    const ns='http://www.w3.org/2000/svg';
    const cloud=document.createElementNS(ns,'svg');
    for(const [key,value] of Object.entries({'aria-hidden':'true',width:'46',height:'46',viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.7','stroke-linecap':'round','stroke-linejoin':'round'}))cloud.setAttribute(key,value);
    cloud.style.cssText='display:block;margin-bottom:12px;color:inherit';
    const path=document.createElementNS(ns,'path');
    path.setAttribute('d','M6 18a5 5 0 0 1-1-9.9A7 7 0 0 1 18.5 10 4 4 0 0 1 18 18M12 21V11m-4 4 4-4 4 4');
    cloud.append(path);
    const title=document.createElement('h2');
    title.textContent=heading;
    title.style.cssText='font-size:1.5rem;line-height:1.2;font-weight:700;margin:0 0 12px';
    panel.prepend(cloud,title);
  }
  const close=button('Fechar',()=>panel.close());
  const script=document.createElement('script');
  script.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.95.3/dist/umd/supabase.js';
  script.crossOrigin='anonymous';
  script.integrity='sha384-g8TQpKstPpyDTjwOLNQvGR++9KAGGvtxWv+P5XmDd3QZQx1jie8r1hx0gVpD+cdb';
  const ready=new Promise(resolve=>{
    script.onload=()=>resolve(window.supabase.createClient(projetoAFN.url,projetoAFN.publishableKey,{
      auth:{storageKey:'tjsp-escrevente-auth-v1',flowType:'pkce'}
    }));
    script.onerror=()=>resolve(null);
  });
  document.head.append(script);
  const checkedResult=({data,error})=>{if(error)throw error;return data};
  const status=document.getElementById('afn-sync');
  const account=document.getElementById('conta-afn');
  const baseKey='afn-sync-base:'+app;
  let active=null, busy=false, last='', retry=0;
  let syncMessage='';
  function show(message){
    syncMessage=message;
    if(!status || status.dataset.localStorageError==='true')return;
    const text=message || 'Salvo neste navegador';
    if(status.textContent!==text)status.textContent=text;
  }
  function checkLocal(){
    if(!active || retry===Infinity)return;
    try{
      if(JSON.stringify(snapshot())!==last && syncMessage!=='Salvando…'){
        show('Envio pendente · nova tentativa automática');
      }
    }catch{show('Envio pendente · nova tentativa automática');}
  }
  for(const event of ['change','input','storage']){
    window.addEventListener(event,()=>queueMicrotask(checkLocal),true);
  }
  function remember(uid,revision,data){
    localStorage.setItem(baseKey,JSON.stringify({uid,revision}));
    last=JSON.stringify(data);
    retry=0;
    show(JSON.stringify(snapshot())===last?'Salvo na nuvem':'Envio pendente · nova tentativa automática');
  }
  function conflict(){
    retry=Infinity;
    show('Sincronização pausada · comparar versões');
  }
  async function save(db){
    const uid=active;
    if(!uid || busy || Date.now()<retry)return;
    busy=true;
    try {
      const data=snapshot(), encoded=JSON.stringify(data);
      if(encoded===last){
        if(syncMessage==='Salvando…'||syncMessage.startsWith('Envio pendente')){
          show(data.length?'Salvo na nuvem':'Salvamento automático ativo');
        }
        return;
      }
      const base=JSON.parse(localStorage.getItem(baseKey)||'null');
      if(base && base.uid!==uid)return conflict();
      show('Salvando…');
      const remote=checkedResult(await db.from('estudos_afn').select('payload,revision')
        .eq('owner',uid).eq('app',app).maybeSingle());
      if(active!==uid || JSON.stringify(snapshot())!==encoded)return;
      if(remote && JSON.stringify(remote.payload)===encoded){
        remember(uid,remote.revision,data);
        return;
      }
      if((remote?.revision??0)!==(base?.revision??0) || (remote && !data.length))return conflict();
      if(!remote && !data.length){
        last=encoded;
        show('Salvamento automático ativo');
        return;
      }
      if(checkedResult(await db.auth.getSession()).session?.user.id!==uid ||
         active!==uid || JSON.stringify(snapshot())!==encoded)return;
      const table=db.from('estudos_afn');
      const change=remote?table.update({payload:data,revision:remote.revision+1})
        .eq('owner',uid).eq('app',app).eq('revision',remote.revision)
        :table.insert({owner:uid,app,payload:data});
      const saved=checkedResult(await change.select('revision').single());
      if(active===uid)remember(uid,saved.revision,data);
    } catch {
      if(active===uid){
        retry=Date.now()+15000;
        show('Envio pendente · nova tentativa automática');
      }
    } finally {busy=false;}
  }
  ready.then(db=>{
    if(!db)return;
    let timer;
    function schedule(){
      clearTimeout(timer);
      timer=setTimeout(()=>save(db),600);
    }
    document.addEventListener('click',schedule,true);
    document.addEventListener('change',schedule,true);
    document.addEventListener('input',schedule,true);
    document.addEventListener('visibilitychange',()=>save(db));
    window.addEventListener('online',()=>{if(retry!==Infinity)retry=0; schedule();});
    setInterval(()=>{if(active && !document.hidden)save(db);},4000);
  });
  async function loginGoogle(db){
        const redirectTo=new URL(home,location.origin);

        checkedResult(await db.auth.signInWithOAuth({provider:'google',options:{redirectTo:redirectTo.href}}));
  }
  const dailyKey='tjsp:escrevente:boas-vindas-v1';
  let welcomeDay='';
  function showWelcome(db,session){
    const now=new Date();
    const today=[now.getFullYear(),now.getMonth()+1,now.getDate()].join('-');
    if(welcomeDay===today || document.querySelector('dialog[open]'))return;
    try{if(localStorage.getItem(dailyKey)===today)return;}catch{}
    const name=session?.user.user_metadata?.full_name;
    const first=(typeof name==='string'?name.trim().split(/\\s+/)[0]:'')||session?.user.email?.split('@')[0]||'';
    const welcomeNote=document.createElement('p');
    welcomeNote.textContent=session?'Seu progresso é salvo automaticamente e sincronizado com outros dispositivos quando há conexão.':'Faça login para salvar seu progresso automaticamente e sincronizá-lo com outros dispositivos.';
    panel.replaceChildren(welcomeNote);
    showLoginHeader(first?'Bem-vindo, '+first.toLocaleUpperCase('pt-BR')+'!':'Bem-vindo!');
    if(!/Mac|iPhone|iPad|iPod/.test(navigator.platform||'') && matchMedia('(min-width: 768px)').matches){
      const hint=document.createElement('p');
      hint.style.cssText='font-size:.8rem;line-height:1.5;margin-top:16px;padding-top:10px;border-top:1px solid var(--line);color:inherit';
      hint.textContent='Para melhor visualização em tela cheia, pressione F11.';
      panel.append(hint);
    }
    const actions=document.createElement('div');
    actions.style.cssText='display:flex;flex-wrap:wrap;justify-content:flex-end;gap:6px;margin-top:14px';
    if(!session){
      const google=button('Entrar com Google',async()=>{
        if(!db){welcomeNote.textContent='Conta indisponível. Você pode continuar estudando localmente.';return;}
        try{await loginGoogle(db);}catch{welcomeNote.textContent='Não foi possível entrar. Verifique a conexão.';}
      });
      actions.append(google);
    }
    actions.append(button('Começar',()=>panel.close()));
    panel.append(actions);
    panel.showModal();
    welcomeDay=today;
    try{localStorage.setItem(dailyKey,today);}catch{}
  }
  async function open(){
    panel.replaceChildren(note,close);
    if(!panel.open)panel.showModal();
    note.textContent='Consultando conta…';
    const db=await ready;
    if(!db){note.textContent='Conta indisponível. Você pode continuar estudando localmente.';return;}
    const session=checkedResult(await db.auth.getSession()).session;
    if(!session){
      showLoginHeader();
      note.textContent='Faça login para salvar seu progresso automaticamente e sincronizá-lo com outros dispositivos.';
      panel.insertBefore(button('Entrar com Google',()=>loginGoogle(db)),close);
      return;
    }
    const uid=session.user.id;
    const label=session.user.email||'Conta Google';

    const query=()=>db.from('estudos_afn').select('payload,revision').eq('owner',uid).eq('app',app).maybeSingle();
    const remote=checkedResult(await query());
    const local=snapshot();
    if(active!==uid || !panel.open)return;
    const info=document.createElement('div');
    info.className='afn-info';
    function summary(title,data){
      const box=document.createElement('section');
      const heading=document.createElement('h3');
      heading.textContent=title;
      box.append(heading);
      if(!data)box.append('Sem cópia');
      else {
        const points=data.filter(([k,v])=>k.startsWith(prefix+'p:')&&!k.includes('~')&&isComplete(v)).length;
        for(const [name,total] of [['Pontos concluídos',points],['Registros totais',data.length]]){
          const row=document.createElement('div'), value=document.createElement('strong');
          value.textContent=String(total);
          row.append(name,value);
          box.append(row);
        }
      }
      info.append(box);
    }
    summary('Neste aparelho',local);
    summary('Na nuvem',remote?.payload);
    const hint=document.createElement('small');
    hint.textContent='Inclui questões e treinos. Os PDFs ficam neste aparelho.';
    info.append(hint);
    panel.prepend(info);
    note.textContent=retry===Infinity?'Escolha qual versão manter.':status.textContent;
    const unchanged=async()=>{
      if(checkedResult(await db.auth.getSession()).session?.user.id!==uid ||
         JSON.stringify(snapshot())!==JSON.stringify(local))throw Error('Atualize a comparação');
    };
    const send=button('Manter versão deste aparelho',async()=>{
      if(!confirm('Enviar '+describe(local)+' para '+label+'? '+(remote?'Isso substitui a cópia na nuvem.':'')))return;
      await unchanged();
      const table=db.from('estudos_afn');
      const change=remote?table.update({payload:local,revision:remote.revision+1})
        .eq('owner',uid).eq('app',app).eq('revision',remote.revision)
        :table.insert({owner:uid,app,payload:local});
      const saved=checkedResult(await change.select('revision').single());
      remember(uid,saved.revision,local);
      panel.replaceChildren(note,close);
      note.textContent='Cópia enviada. No outro aparelho, clique no status de sincronização e escolha “Receber neste aparelho”.';
    });
    if(retry===Infinity)panel.insertBefore(send,close);
    if(remote && JSON.stringify(remote.payload)!==JSON.stringify(local))panel.insertBefore(button('Receber neste aparelho',async()=>{
      if(!confirm('Substituir os dados locais deste aplicativo pelos da conta '+label+'? Uma cópia anterior ficará neste navegador.'))return;
      if(checkedResult(await query())?.revision!==remote.revision)throw Error('Versão alterada');
      await unchanged();
      localStorage.setItem('afn-anterior-'+app,JSON.stringify(local));
      apply(remote.payload);
      remember(uid,remote.revision,remote.payload);
      location.reload();
    }),close);
  }
  const menu=document.getElementById('afn-menu');
  const leave=document.getElementById('afn-leave');
  function toggleMenu(visible){
    menu.hidden=!visible;
    if(active)account.setAttribute('aria-expanded',String(visible));
    else account.removeAttribute('aria-expanded');
  }
  function showDetails(){
    toggleMenu(false);
    open().catch(()=>note.textContent='Não foi possível consultar a conta. Verifique a conexão.');
  }
  if(status){
    status.title='Ver detalhes da sincronização';
    status.onclick=showDetails;
  }
  account.hidden=false;
  account.onclick=()=>{
    document.getElementById('pdf-menu')?.removeAttribute('open');
    if(active)toggleMenu(menu.hidden);
    else showDetails();
  };
  document.addEventListener('click',e=>{
    if(!menu.hidden && !account.parentElement.contains(e.target))toggleMenu(false);
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && !menu.hidden){toggleMenu(false);account.focus();}
  });
  account.parentElement.addEventListener('focusout',e=>{
    if(e.relatedTarget && !account.parentElement.contains(e.relatedTarget))toggleMenu(false);
  });
  leave.onclick=async()=>{
    leave.disabled=true;
    try{
      const db=await ready;
      await save(db);
      if((busy || JSON.stringify(snapshot())!==last) &&
        !confirm('Há alterações sem confirmação na nuvem. Sair e manter a cópia local neste navegador?'))return;
      checkedResult(await db.auth.signOut({scope:'local'}));
      toggleMenu(false);
      account.focus();
    }catch{show('Não foi possível sair. Tente novamente.');}
    finally{leave.disabled=false;}
  };
  ready.then(db=>db?.auth.onAuthStateChange((event,session)=>{
    const uid=session?.user.id||null;
    if(uid!==active){
      active=uid;
      toggleMenu(false);
      if(panel.open)panel.close();
      retry=0;
      last='';
      show(uid?'Verificando progresso…':'');
      if(uid)setTimeout(()=>save(db),0);
    }
    if(account){
      const name=session?.user.user_metadata?.full_name?.trim().split(/\s+/)[0];
      account.textContent=uid?(name||session.user.email?.split('@')[0]||'Conta').toLocaleUpperCase('pt-BR'):'Login';
      account.title=uid?'Menu da conta':'Entrar com Google';
      if(uid)account.removeAttribute('aria-haspopup');
      else account.setAttribute('aria-haspopup','dialog');
    }
    if(event==='INITIAL_SESSION')setTimeout(()=>showWelcome(db,session),0);
  }));
  ready.then(db=>{if(!db)showWelcome(null,null);});
}

const localAFN=key=>key.startsWith(prefix+'p:')||key.startsWith(prefix+'pratica:');
function exportAFN(){
  return Object.keys(localStorage).filter(localAFN).sort().map(k=>[k,localStorage.getItem(k)]);
}
function importAFN(data){
  if(!Array.isArray(data)||!data.every(pair=>Array.isArray(pair)&&pair.length===2&&
    typeof pair[0]==='string'&&localAFN(pair[0])&&typeof pair[1]==='string'))throw Error();
  const before=exportAFN();
  function write(entries){
    for(const [key] of exportAFN())localStorage.removeItem(key);
    for(const [key,value] of entries)localStorage.setItem(key,value);
  }
  try {write(data);}catch(error){write(before);throw error;}
}
iniciarConta({app:'tjsp-escrevente',home:'/Mapa-de-Estudos-Escrevente-SP/',snapshot:exportAFN,apply:importAFN,
  describe:data=>data.filter(([k,v])=>k.startsWith(prefix+'p:')&&!k.includes('~')&&isComplete(v)).length+
    ' pontos completos, '+data.length+' registros (inclui questões e treinos, sem PDFs)'});
