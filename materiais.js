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
    if(!rows.length)return;
    const heading=document.createElement('h3');heading.textContent='Arquivos complementares';panel.append(heading);
    for(const row of rows){
      const link=document.createElement('a');
      link.href=URL.createObjectURL(row.file);materialUrls.push(link.href);
      link.download=row.file.name;link.textContent=row.file.name;panel.append(link);
    }
  }catch{if(view===materialsView)panel.textContent='Não foi possível carregar os arquivos complementares.';}
}
