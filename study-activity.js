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
/* A geometria usa os mesmos totais do calendário. A curva cúbica tem
   controles entre os dois valores, sem ultrapassar picos ou cruzar zero. */
function weeklyTrendGeometry(weeks){
  const width=480,height=184,left=40,right=16,top=14,bottom=32;
  const baseline=height-bottom,plotWidth=width-left-right,plotHeight=baseline-top;
  const peak=Math.max(0,...weeks.map(week=>week.total));
  const target=Math.max(1,peak/4);
  const magnitude=10**Math.floor(Math.log10(target));
  const step=[1,2,5,10].map(n=>n*magnitude).find(n=>n>=target);
  const max=4*step;
  const points=weeks.map((week,i)=>({
    x:left+plotWidth*i/Math.max(1,weeks.length-1),
    y:baseline-plotHeight*week.total/max,
    count:week.total,start:week.cells[0].key,end:week.cells.at(-1).key
  }));
  let line=points.length?'M '+points[0].x+' '+points[0].y:'';
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],mid=(a.x+b.x)/2;
    line+=' C '+mid+' '+a.y+' '+mid+' '+b.y+' '+b.x+' '+b.y;
  }
  const area=points.length?line+' L '+points.at(-1).x+' '+baseline+' L '+points[0].x+' '+baseline+' Z':'';
  return {width,height,left,right,top,baseline,plotHeight,step,max,points,line,area};
}
function renderWeeklyTrend(data,create,shortDate,fullDate){
  const g=weeklyTrendGeometry(data.weeks);
  const chart=create('section','study-trend');
  chart.setAttribute('aria-label','Evolução semanal');
  const header=create('div','study-trend-head');
  header.append(create('h4','','Evolução semanal'),create('span','study-muted','Pontos concluídos'));
  chart.append(header);
  const svgElement=(tag,attrs={},content)=>{
    const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [key,value] of Object.entries(attrs))node.setAttribute(key,String(value));
    if(content!==undefined)node.textContent=content;
    return node;
  };
  const svg=svgElement('svg',{viewBox:'0 0 '+g.width+' '+g.height,class:'study-trend-svg',role:'group','aria-label':'Pontos concluídos por semana nas últimas '+data.weeks.length+' semanas'});
  const defs=svgElement('defs');
  const gradient=svgElement('linearGradient',{id:'study-weekly-wave-fill',x1:0,x2:0,y1:0,y2:1});
  gradient.append(svgElement('stop',{offset:'0%','stop-color':'currentColor','stop-opacity':'.33'}),svgElement('stop',{offset:'100%','stop-color':'currentColor','stop-opacity':'.025'}));
  defs.append(gradient);svg.append(defs);
  for(let i=0;i<=4;i++){
    const y=g.baseline-g.plotHeight*i/4;
    svg.append(svgElement('line',{x1:g.left,x2:g.width-g.right,y1:y,y2:y,class:'study-trend-gridline'}));
    svg.append(svgElement('text',{x:g.left-7,y:y+4,'text-anchor':'end',class:'study-trend-axis'},String(i*g.step)));
  }
  svg.append(svgElement('path',{d:g.area,fill:'url(#study-weekly-wave-fill)',class:'study-trend-area','aria-hidden':'true'}));
  svg.append(svgElement('path',{d:g.line,class:'study-trend-line','aria-hidden':'true'}));
  g.points.forEach((point,i)=>{
    if(i===0||i===5||i===10||i===g.points.length-1){
      svg.append(svgElement('text',{x:point.x,y:g.baseline+21,'text-anchor':i===0?'start':i===g.points.length-1?'end':'middle',class:'study-trend-axis'},shortDate(point.start)));
    }
  });
  const detail=create('p','study-trend-detail');
  detail.setAttribute('aria-live','polite');
  const markers=[];
  function select(i){
    const point=g.points[i];
    markers.forEach((marker,index)=>{marker.classList.toggle('is-selected',i===index);marker.setAttribute('aria-pressed',String(i===index));});
    detail.textContent=fullDate(point.start)+' a '+fullDate(point.end)+' — '+point.count+(point.count===1?' ponto concluído':' pontos concluídos')+(i===g.points.length-1?' · semana atual (em andamento)':'');
  }
  g.points.forEach((point,i)=>{
    const label=fullDate(point.start)+' a '+fullDate(point.end)+': '+point.count+' pontos'+(i===g.points.length-1?', semana atual em andamento':'');
    const marker=svgElement('g',{role:'button',tabindex:0,'aria-label':label,'aria-pressed':'false',class:'study-trend-point'});
    marker.append(svgElement('title',{},label),
      svgElement('circle',{cx:point.x,cy:point.y,r:11,class:'study-trend-hit'}),
      svgElement('circle',{cx:point.x,cy:point.y,r:3.5,class:'study-trend-dot'}));
    marker.addEventListener('pointerenter',()=>select(i));
    marker.addEventListener('focus',()=>select(i));
    marker.addEventListener('click',()=>select(i));
    marker.addEventListener('keydown',event=>{
      if(event.key==='Enter'||event.key===' '){event.preventDefault();select(i);}
    });
    markers.push(marker);svg.append(marker);
  });
  chart.append(svg,detail);
  select(g.points.length-1);
  return chart;
}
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
  const visuals=create('div','study-activity-visuals');
  const calendar=create('div','study-activity-calendar');
  const scroll=create('div','study-heat-scroll');
  const grid=create('div','study-heat-grid');
  grid.style.setProperty('--weeks',String(data.weeks.length));
  grid.setAttribute('aria-label','Calendário diário de '+data.weeks.length+' semanas');
  grid.append(create('span','study-heat-label',''));
  data.weeks.forEach((week,i)=>{
    const label=create('span','study-heat-date',i%3===0||i===data.weeks.length-1?shortDate(week.cells[0].key):'');
    label.title='Semana de '+fullDate(week.cells[0].key);
    grid.append(label);
  });
  const detail=create('p','study-heat-detail');
  detail.setAttribute('aria-live','polite');
  function showDay(cell){
    const subjects=[...cell.subjects].sort((a,b)=>b[1]-a[1]).map(([name,count])=>name+': '+count).join(' · ');
    detail.textContent=fullDate(cell.key)+' — '+cell.count+(cell.count===1?' ponto concluído':' pontos concluídos')+(subjects?' · '+subjects:'');
  }
  ['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'].forEach((label,d)=>{
    grid.append(create('span','study-heat-label',label));
    for(const week of data.weeks){
      const cell=week.cells[d];
      const button=create('button','study-heat-cell');
      button.type='button';
      button.dataset.level=String(studyHeatLevel(cell.count));
      button.disabled=cell.future;
      button.title=fullDate(cell.key)+(cell.future?' · data futura':' · '+cell.count+' ponto(s)');
      button.setAttribute('aria-label',button.title);
      if(!cell.future){
        button.addEventListener('click',()=>showDay(cell));
        button.addEventListener('focus',()=>showDay(cell));
      }
      if(cell.key===data.today)button.classList.add('study-heat-today');
      grid.append(button);
    }
  });
  grid.append(create('span','study-heat-label','Total'));
  data.weeks.forEach(week=>grid.append(create('span','study-heat-total',week.total)));
  scroll.append(grid);
  calendar.append(scroll);
  const legend=create('div','study-heat-legend');
  legend.append(create('span','','Menos'));
  for(let level=0;level<5;level++){const swatch=create('i','study-heat-cell');swatch.dataset.level=String(level);swatch.title=['0','1–2','3–5','6–9','10+'][level]+' pontos';legend.append(swatch);}
  legend.append(create('span','','Mais'));
  calendar.append(legend,detail);
  visuals.append(calendar,renderWeeklyTrend(data,create,shortDate,fullDate));
  section.append(visuals);
  showDay(data.weeks.at(-1).cells.find(cell=>cell.key===data.today));
  const caption='Cada quadrado representa um dia, organizado em 16 semanas. Selecione um dia para ver os pontos concluídos por matéria. A curva mostra o total de pontos por semana. A média inclui a semana atual, que ainda pode estar em andamento.'+(data.undated?' '+data.undated+' marcações sem data ficam fora da contagem.':'');
  section.append(create('p','study-heat-caption',caption));
  container.replaceChildren(section);
}
