/* Links to Studia Cards use its existing afn/tema protocol. The tjsp~
   namespace keeps this map's topics and descendants separate from QOAM-AFN. */
function studiaTopicSegment(value){
  const encoded=encodeURIComponent(String(value)).replace(/~/g,'%7E');
  if(encoded.length<=500)return encoded;
  // Keep identifiers bounded and reproducible even for very long imported topics.
  let hash=14695981039346656037n;
  for(const char of encoded)hash=BigInt.asUintN(64,(hash^BigInt(char.charCodeAt(0)))*1099511628211n);
  return encoded.slice(0,475)+'-'+hash.toString(16).padStart(16,'0');
}
function buildStudiaTopic(subject,group,item,part){
  const parent='tjsp~'+studiaTopicSegment(item.id);
  const leaf=part?(String(part.id).startsWith(item.id+'~')?String(part.id).slice(item.id.length+1):String(part.id)):'';
  const id=part?parent+'~'+studiaTopicSegment(leaf):parent;
  let label=[subject.name,group.title,item.text,part?.text].filter(Boolean)
    .map(text=>String(text).replace(/[\x00-\x1F]/g,' ').replace(/\s+/g,' ').trim()).filter(Boolean).join(' › ');
  if(label.length>700)label=label.slice(0,345)+' … '+label.slice(-345);
  const url=new URL('https://grec100001.github.io/Studia-Cards-app/');
  url.searchParams.set('afn',id);
  url.searchParams.set('tema',label);
  return {id,label,url:url.href};
}
function studiaCardLink(subject,group,item,part){
  const topic=buildStudiaTopic(subject,group,item,part);
  const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  return '<a class="tj-card-link" href="'+escape(topic.url)+'" target="_blank" rel="noopener noreferrer" aria-label="Criar flashcard de '+escape(topic.label)+'">+ Card</a>';
}
