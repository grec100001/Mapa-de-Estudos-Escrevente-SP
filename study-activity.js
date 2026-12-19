/* Frequência de estudo baseada nas datas registradas no checklist. */
function studyDateKey(date){
  return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}
function validStudyDay(value){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value||''))return false;
  const date=new Date(value+'T12:00:00');
  return Number.isFinite(date.getTime()) && studyDateKey(date)===value;
}
function studyActivityData(records,now=new Date(),weekCount=16){
  const today=studyDateKey(now);
  const monday=new Date(now);
  monday.setHours(12,0,0,0);
  monday.setDate(monday.getDate()-(monday.getDay()+6)%7);
  const start=new Date(monday);
  start.setDate(start.getDate()-(weekCount-1)*7);
  const days=new Map();
  let undated=0;
  for(const record of new Map(records.map(r=>[r.id,r])).values()){
    if(!validStudyDay(record.day)){undated++;continue;}
    if(record.day>today || record.day<studyDateKey(start))continue;
    if(!days.has(record.day))days.set(record.day,{count:0,subjects:new Map()});
    const entry=days.get(record.day);
    entry.count++;
    entry.subjects.set(record.subject,(entry.subjects.get(record.subject)||0)+1);
  }
  const weeks=Array.from({length:weekCount},(_,w)=>{
    const cells=Array.from({length:7},(_,d)=>{
      const date=new Date(start);
      date.setDate(start.getDate()+w*7+d);
      const key=studyDateKey(date);
      const entry=days.get(key);
      return {key,count:entry?.count||0,subjects:[...(entry?.subjects||[])],future:key>today};
    });
    return {cells,total:cells.reduce((sum,cell)=>sum+cell.count,0)};
  });
  const total=weeks.reduce((sum,week)=>sum+week.total,0);
  return {weeks,total,average:total/weekCount,activeDays:days.size,currentWeek:weeks.at(-1).total,bestWeek:Math.max(...weeks.map(w=>w.total)),undated,today};
}
function studyHeatLevel(count){return count===0?0:count<=2?1:count<=5?2:count<=9?3:4;}
function renderStudyActivity(container,records){
  const data=studyActivityData(records);
  const localNumber=n=>n.toLocaleString('pt-BR',{maximumFractionDigits:1});
  const shortDate=day=>day.slice(8)+'/'+day.slice(5,7);
  const fullDate=day=>day.split('-').reverse().join('/');
  const create=(tag,cls,content)=>{const element=document.createElement(tag);if(cls)element.className=cls;if(content!==undefined)element.textContent=content;return element};
  const section=create('section','study-activity');
  section.setAttribute('aria-label','Frequência de estudo');
  const heading=create('div','study-activity-head');
  heading.append(create('h3','','Frequência de estudo'),create('span','study-muted',data.total+' pontos nas últimas '+data.weeks.length+' semanas'));
  section.append(heading);
  const metrics=create('div','study-activity-metrics');
  for(const [label,value] of [['Média semanal',localNumber(data.average)],['Nesta semana',data.currentWeek],['Dias ativos',data.activeDays],['Melhor semana',data.bestWeek]]){
    const box=create('div','study-activity-metric');box.append(create('span','',label),create('strong','',value));metrics.append(box);
  }
  section.append(metrics);
  const scroll=create('div','study-heat-scroll');
  const grid=create('div','study-heat-grid');
  grid.className='study-week-grid';
  const detail=create('p','study-heat-detail');
  detail.setAttribute('aria-live','polite');
  function showWeek(week){
    const subjects=new Map();
    for(const cell of week.cells)for(const [name,count] of cell.subjects)subjects.set(name,(subjects.get(name)||0)+count);
    const names=[...subjects].sort((a,b)=>b[1]-a[1]).map(([name,count])=>name+': '+count).join(' · ');
    const active=week.cells.filter(cell=>cell.count>0).length;
    detail.textContent=fullDate(week.cells[0].key)+' a '+fullDate(week.cells.at(-1).key)+' — '+week.total+' ponto(s) · '+active+' dia(s) ativo(s)'+(names?' · '+names:'');
  }
  data.weeks.forEach((week,i)=>{
    const group=create('div','study-week');
    const button=create('button','study-heat-cell');
    button.type='button';button.dataset.level=String(studyHeatLevel(week.total));
    button.title=fullDate(week.cells[0].key)+' a '+fullDate(week.cells.at(-1).key)+' · '+week.total+' ponto(s)';
    button.setAttribute('aria-label',button.title);
    button.addEventListener('click',()=>showWeek(week));
    button.addEventListener('focus',()=>showWeek(week));
    if(i===data.weeks.length-1)button.classList.add('study-heat-today');
    group.append(button,create('span','study-heat-date',shortDate(week.cells[0].key)));
    grid.append(group);
  });
  scroll.append(grid);
  section.append(scroll);
  const legend=create('div','study-heat-legend');
  legend.append(create('span','','Menos'));
  for(let level=0;level<5;level++){const swatch=create('i','study-heat-cell');swatch.dataset.level=String(level);swatch.title=['0','1–2','3–5','6–9','10+'][level]+' pontos';legend.append(swatch);}
  legend.append(create('span','','Mais'));
  section.append(legend,detail);
  showWeek(data.weeks.at(-1));
  const caption='Cada quadrado representa uma semana. Selecione uma semana para ver os pontos e dias ativos. A média inclui a semana atual.'+(data.undated?' '+data.undated+' marcações sem data ficam fora da contagem.':'');
  section.append(create('p','study-heat-caption',caption));
  container.replaceChildren(section);
}
