/* Native web-app installation when the browser exposes it, guidance otherwise. */
(function(){
  let promptEvent=null,busy=false,installed=navigator.standalone===true;
  const modes=[matchMedia('(display-mode: standalone)'),matchMedia('(display-mode: fullscreen)')];
  function update(){
    const button=document.getElementById('install-app');
    if(!button)return;
    const active=installed||modes.some(m=>m.matches);
    button.disabled=busy||active;
    button.textContent=active?'Aplicativo instalado':busy?'Abrindo instalação…':'Instalar aplicativo';
  }
  window.addEventListener('beforeinstallprompt',event=>{
    event.preventDefault();promptEvent=event;update();
  });
  window.addEventListener('appinstalled',()=>{installed=true;promptEvent=null;update();});
  modes.forEach(media=>media.addEventListener('change',update));
  function setup(){
    const button=document.getElementById('install-app'),dialog=document.getElementById('install-dialog');
    button.addEventListener('click',async()=>{
      document.getElementById('pdf-menu').open=false;
      if(busy||installed||modes.some(m=>m.matches))return;
      if(promptEvent){
        const prompt=promptEvent;promptEvent=null;busy=true;update();
        try{await prompt.prompt();return;}catch{}finally{busy=false;update();}
      }else if(typeof navigator.install==='function'){
        busy=true;update();
        try{await navigator.install();installed=true;return;}catch(error){if(error?.name==='AbortError')return;}finally{busy=false;update();}
      }
      dialog.showModal();
    });
    dialog.addEventListener('close',()=>document.querySelector('#pdf-menu summary').focus());
    update();
    if('serviceWorker' in navigator){
      navigator.serviceWorker.register('./sw.js').catch(()=>{ /* Online use remains available. */ });
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup,{once:true});else setup();
})();
