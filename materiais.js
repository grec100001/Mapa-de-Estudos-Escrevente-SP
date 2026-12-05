let materialsDB;
function materialsStore() {
  if (!materialsDB) materialsDB = new Promise((resolve,reject)=>{
    const req=indexedDB.open('mapa-tjsp-escrevente-materiais',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('arquivos',{keyPath:'id'}).createIndex('materia','subjects',{multiEntry:true});
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  }).catch(error=>{materialsDB=null;throw error;});
  return materialsDB;
}
let materialsView=0;
let materialUrls=[];
async function renderMaterials(subject) {
  const view=++materialsView;
  const panel=document.getElementById('materials-list');
  materialUrls.forEach(url=>URL.revokeObjectURL(url));
  materialUrls=[];
  panel.replaceChildren();
  try {
    const db=await materialsStore();
    const rows=await new Promise((resolve,reject)=>{
      const req=db.transaction('arquivos').objectStore('arquivos').index('materia').getAll(subject.id);
      req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
    });
    if(view!==materialsView)return;
    if(!rows.length && subject.id!=='redacao')return;
    const heading=document.createElement('h3');heading.textContent='Arquivos complementares';panel.append(heading);
    if(!rows.length)panel.append('Adicione seu primeiro material pelo menu Opções.');
    for(const row of rows){
      const link=document.createElement('a');
      link.href=URL.createObjectURL(row.file);materialUrls.push(link.href);
      link.download=row.file.name;link.textContent=row.file.name;panel.append(link);
    }
  }catch{if(view===materialsView)panel.textContent='Não foi possível carregar os arquivos complementares.';}
}
document.addEventListener('DOMContentLoaded',()=>{
  const dialog=$('materials-dialog'),form=$('materials-form'),choices=$('materials-subjects');
  $('materials-open').onclick=()=>{
    $('pdf-menu').open=false;form.reset();
    choices.querySelectorAll('label').forEach(label=>label.remove());
    for(const subject of subjects){
      const label=document.createElement('label'),box=document.createElement('input');
      box.type='checkbox';box.value=subject.id;box.checked=subject.id===current().id;
      label.append(box,' '+subject.name);choices.append(label);
    }
    $('materials-status').textContent='';dialog.showModal();
  };
  $('materials-close').onclick=()=>dialog.close();
  form.onsubmit=async event=>{
    event.preventDefault();
    const ids=Array.from(choices.querySelectorAll(':checked'),box=>box.value);
    if(!ids.length){$('materials-status').textContent='Selecione pelo menos uma matéria.';return;}
    const files=Array.from($('materials-files').files);
    const submit=form.querySelector('.review-primary');
    if(submit.disabled)return;
    submit.disabled=true;
    try{
      const db=await materialsStore();
      await new Promise((resolve,reject)=>{
        const tx=db.transaction('arquivos','readwrite');
        tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
        for(const file of files)tx.objectStore('arquivos').add({id:crypto.randomUUID(),subjects:ids,file});
      });
      form.reset();dialog.close();renderMaterials(current());
    }catch{$('materials-status').textContent='Não foi possível salvar os arquivos neste navegador.';}
    finally{submit.disabled=false;}
  };
});
