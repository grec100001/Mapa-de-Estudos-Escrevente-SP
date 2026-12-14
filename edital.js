(()=>{
'use strict';
let pdfModule;
function loadPdfScripts(){
  if(!pdfModule){
    pdfModule=import('./pdfjs/pdf.min.mjs').then(pdf=>{
      pdf.GlobalWorkerOptions.workerSrc=new URL('./pdfjs/pdf.worker.min.mjs',document.baseURI).href;
      return pdf;
    }).catch(()=>{
      pdfModule=null;
      throw new Error('Não foi possível abrir o leitor de PDF. Confira a pasta pdfjs da aplicação.');
    });
  }
  return pdfModule;
}
async function readLines(file) {
  const pdf=await loadPdfScripts();
  const loading = pdf.getDocument({data: new Uint8Array(await file.arrayBuffer()), isEvalSupported:false, useSystemFonts:true, useWasm:false});
  try {
    const doc = await loading.promise;
    const lines=[];
    for (let page=1;page<=doc.numPages;page++) {
      const sheet=await doc.getPage(page);
      const content=await sheet.getTextContent();
      let line='', lastY=0;
      function flush(){ if (line.trim()) lines.push({text:line.trim(),page}); line=''; }
      for(const item of content.items) {
        if (item.str===undefined) continue;
        const y=item.transform[5];
        if(line && Math.abs(y-lastY)>2) flush();
        line+=item.str; lastY=y;
        if(item.hasEOL) flush();
      }
      flush(); sheet.cleanup();
    }
    if (!lines.length) throw new Error('O PDF não tem texto selecionável. Envie o programa com texto ou uma cópia com OCR.');
    return lines;
  } finally { await loading.destroy(); }
}

const menu=document.getElementById('pdf-menu');
const dialog=document.getElementById('import-dialog');
const picker=document.getElementById('new-pdf');
const message=document.getElementById('import-message');
const yearForm=document.getElementById('year-form');
let draft=null, revision=null, database=null;
let changes;
try { if(typeof BroadcastChannel==='function') changes=new BroadcastChannel('tjsp-escrevente-edital'); } catch {}

function openDatabase() {
  if (!database) database=new Promise((resolve,reject)=>{
    const request=indexedDB.open('mapa-tjsp-escrevente-editais',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('programa');
    request.onerror=()=>reject(request.error);
    request.onsuccess=()=>{
      const db=request.result;
      db.onversionchange=()=>{db.close(); database=null;};
      resolve(db);
    };
  }).catch(error=>{database=null; throw error;});
  return database;
}

async function loadEdition() {
  const atStart=revision;
  const db=await openDatabase();
  const edition=await new Promise((resolve,reject)=>{
    const request=db.transaction('programa').objectStore('programa').get('atual');
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
  if (edition && revision===atStart && edition.revision!==revision) {
    installEdition(edition);
    revision=edition.revision;
  }
}

async function storeEdition(edition,expected) {
  const db=await openDatabase();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('programa','readwrite');
    const store=tx.objectStore('programa');
    const request=store.get('atual');
    let conflict=false;
    request.onsuccess=()=>{
      if ((request.result?.revision ?? null)!==expected) {
        conflict=true;
        tx.abort();
      } else store.put(edition,'atual');
    };
    tx.oncomplete=resolve;
    tx.onabort=()=>reject(new Error(conflict ? 'Outra aba atualizou o edital. Selecione o PDF novamente.' : 'O navegador não conseguiu salvar o PDF. Confira o espaço disponível e tente novamente.'));
  });
}

const ready=loadEdition().catch(()=>{});
changes?.addEventListener('message',()=>loadEdition().catch(()=>{}));
window.addEventListener('pageshow',event=>{if(event.persisted) loadEdition().catch(()=>{});});
window.addEventListener('focus',()=>loadEdition().catch(()=>{}));

document.getElementById('update-pdf').addEventListener('click',()=>{
  menu.open=false;
  dialog.showModal();
});
document.getElementById('current-pdf').addEventListener('click',()=>{menu.open=false;});
document.addEventListener('pointerdown',event=>{if (!menu.contains(event.target)) menu.open=false;});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && menu.open) {menu.open=false; menu.querySelector('summary').focus();}
});
document.getElementById('import-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>{menu.querySelector('summary').focus();});

async function apply(year) {
  const {file,grid,expected,number}=draft;
  const edition={year,number,subjects:grid,pdf:file.slice(0,file.size,'application/pdf'),revision:typeof crypto.randomUUID==='function'?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')};
  await storeEdition(edition,expected);
  installEdition(edition);
  revision=edition.revision;
  changes?.postMessage(revision);
  yearForm.hidden=true;
  draft=null;
  const studies=grid.flatMap(subject=>subject.groups.flatMap(group=>group.items));
  const retained=studies.filter(item=>checked.has(item.id)).length;
  message.textContent='Edital '+year+' atualizado. '+studies.length+' tópicos, '+retained+(retained===1?' já concluído.':' já concluídos.');
}

function explain(error) {
  if(error?.name==='PasswordException') return 'O PDF está protegido por senha. Selecione uma cópia que permita a leitura.';
  if(error?.name==='InvalidPDFException') return 'Não foi possível ler o PDF. Escolha um arquivo PDF válido.';
  if(error?.name==='QuotaExceededError') return 'Espaço insuficiente no navegador para salvar o novo edital.';
  if(error?.message && /^[A-ZÀ-Ú].*(?:edital|PDF|programa|navegador|aba)/i.test(error.message)) return error.message;
  return 'Não foi possível atualizar o edital. Verifique se o PDF contém o programa em texto e se o navegador permite salvar arquivos.';
}

function busy(value) {
  picker.disabled=value;
  document.querySelector('#year-form button').disabled=value;
}
picker.addEventListener('change',async()=>{
  const file=picker.files[0];
  if(!file) return;
  picker.value='';
  yearForm.hidden=true;
  draft=null;
  busy(true);
  message.textContent='Lendo o programa e comparando os tópicos…';
  try {
    await ready;
    await loadEdition();
    const expected=revision;
    const lines=await readLines(file);
    const grid=parseTJSP(lines);
    const firstPage=lines.filter(line=>line.page===1).map(line=>line.text).join(' ');
    const editionNumber=firstPage.match(/EDITAL DE ABERTURA\s+N[^0-9]{0,8}(\d+)\s*\/\s*(20\d{2})/i);
    const year=editionNumber?Number(editionNumber[2]):null;
    const text=lines.map(line=>line.text).join(' ').replace(/\s+/g,' ');
    const evidence=[
      [/duração máxima de 5 \(cinco\) horas/i,'duração conjunta de 5 h'],
      [/Todas as questões possuem o mesmo peso/i,'peso igual dos itens'],
      [/prova objetiva será avaliada na escala de 0 \(zero\) a 10 \(dez\)/i,'escala objetiva de 0 a 10'],
      [/50% das questões de cada bloco/i,'mínimo de 50% em cada bloco eliminatório'],
      [/igual ou superior a 5 \(cinco\) pontos no conjunto/i,'mínimo de 5 na objetiva'],
      [/avaliada na escala de 0 \(zero\) a 40 \(quarenta\)/i,'escala da redação de 0 a 40'],
      [/igual ou superior a 24 \(vinte e quatro\) pontos/i,'mínimo geral da redação'],
      [/igual ou superior a 19,2/i,'mínimo da redação nas vagas reservadas']
    ];
    const missing=evidence.filter(([pattern])=>!pattern.test(text)).map(([,label])=>label);
    if(missing.length) throw new Error('Confira os capítulos de prova e julgamento do edital. Regras a verificar: '+missing.join(', ')+'.');
    draft={file,grid,expected,number:editionNumber?.[1]};
    if(year) await apply(year);
    else {
      yearForm.hidden=false;
      document.getElementById('import-year').value='';
      message.textContent='Identifiquei as matérias. Informe o ano da edição para concluir.';
      document.getElementById('import-year').focus();
    }
  } catch(error) {
    draft=null;
    message.textContent=explain(error)+' O mapa anterior foi preservado.';
  } finally { busy(false); }
});

yearForm.addEventListener('submit',async event=>{
  event.preventDefault();
  if(!draft || !yearForm.reportValidity()) return;
  busy(true);
  try { await apply(Number(document.getElementById('import-year').value)); }
  catch(error) {message.textContent=explain(error)+' O mapa anterior foi preservado.';}
  finally {busy(false);}
});

})();

;(() => {
  const menu = document.getElementById('pdf-menu');
  if (!menu) return;
  function positionHints() {
    if (!menu.open) return;
    const box = menu.querySelector('.pdf-options').getBoundingClientRect();
    const needed = Math.min(box.width, 16 * parseFloat(getComputedStyle(document.documentElement).fontSize)) + 20;
    const side = document.documentElement.clientWidth - box.right >= needed ? 'right'
      : box.left >= needed ? 'left' : 'below';
    for (const item of menu.querySelectorAll('.option-help')) item.dataset.side = side;
  }
  menu.addEventListener('toggle', positionHints);
  window.addEventListener('resize', positionHints);
  positionHints();
})();
