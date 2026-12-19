/* Reset only the categories confirmed by the user. */
function prepareProgressReset(storage,namespace,selected){
  const updates=new Map();
  const practiceId=id=>/^treino-\d+-(redacao|objetiva)(?:$|-)/.test(id);
  for(const key of Object.keys(storage)){
    if(key.startsWith(namespace+'p:')){
      const id=key.slice((namespace+'p:').length);
      if(selected.marks || (selected.practice && practiceId(id))){
        // Explicit zero also preserves custom AFN subtopic definitions and prevents legacy inheritance.
        updates.set(key,'0');
      }else if(selected.activity && /^1@\d{4}-\d{2}-\d{2}$/.test(storage.getItem(key))){
        // Keep the checkmark but remove the date used by the frequency chart and dated reports.
        updates.set(key,'1');
      }
    }else if(selected.practice && key.startsWith(namespace+'pratica:') && practiceId(key.slice((namespace+'pratica:').length))){
      // An empty field also masks legacy AFN essay scores; the AFN title score is not a mock exam.
      updates.set(key,'');
    }
  }
  return updates;
}
function applyProgressReset(storage,updates){
  const before=new Map();
  try {
    for(const [key,value] of updates){
      before.set(key,storage.getItem(key));
      storage.setItem(key,value);
    }
  } catch(error){
    for(const [key,value] of before){
      if(value===null)storage.removeItem(key);else storage.setItem(key,value);
    }
    throw error;
  }
}
(function(){
  const dialog=$('reset-progress-dialog'),form=$('reset-progress-form'),status=$('reset-progress-status');
  const boxes=[...form.querySelectorAll('input[type="checkbox"]')],submit=$('reset-progress-confirm');
  const names={marks:'Marcações de estudo e frequência',practice:'Simulados e redações',activity:'Frequência de estudo'};
  const marks=boxes.find(b=>b.value==='marks'),activity=boxes.find(b=>b.value==='activity');
  const update=()=>{
    if(marks.checked)activity.checked=true;
    activity.disabled=marks.checked;
    submit.disabled=!boxes.some(b=>b.checked);status.textContent='';
  };
  $('reset-progress-open').addEventListener('click',()=>{
    $('pdf-menu').open=false;
    form.reset();update();dialog.showModal();
  });
  form.addEventListener('change',update);
  $('reset-progress-cancel').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>$('pdf-menu').querySelector('summary').focus());
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const selected=Object.fromEntries(boxes.map(b=>[b.value,b.checked]));
    const labels=boxes.filter(b=>b.checked && !(b===activity&&marks.checked)).map(b=>names[b.value]);
    if(!labels.length)return;
    if(!confirm('Confirma resetar: '+labels.join(', ')+'? Este procedimento é irreversível. Os dados selecionados serão apagados e a alteração poderá ser sincronizada com a nuvem.'))return;
    try{
      const updates=prepareProgressReset(localStorage,prefix,selected);
      applyProgressReset(localStorage,updates);
    }catch{status.textContent='Não foi possível concluir o reset. Verifique o armazenamento do navegador.';return;}
    dialog.close();
    restoreProgress();renderStats();renderGroups();
    if(!$('performance').hidden)drawCharts();
    $('announce').textContent='Progresso selecionado resetado.';
    form.dispatchEvent(new Event('change',{bubbles:true}));
    alert('Os dados selecionados foram resetados.');
  });
})();
