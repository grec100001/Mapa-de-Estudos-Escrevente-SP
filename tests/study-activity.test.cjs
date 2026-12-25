const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root=path.join(__dirname,'..');
const source=fs.readFileSync(path.join(root,'study-activity.js'),'utf8');
function node(tag){
  const listeners=new Map(), attrs=new Map(), classes=new Set();
  return {
    tag,children:[],attrs,listeners,classes,dataset:{},textContent:'',className:'',
    style:{setProperty(){}},
    append(...children){this.children.push(...children);},
    replaceChildren(...children){this.children=children;},
    setAttribute(key,value){attrs.set(key,String(value));},
    addEventListener(name,fn){listeners.set(name,fn);},
    classList:{add(name){classes.add(name);},toggle(name,on){if(on)classes.add(name);else classes.delete(name);}}
  };
}
function load(){
  const context=vm.createContext({Date,document:{createElement:node,createElementNS:(_,tag)=>node(tag)}});
  vm.runInContext(source,context);
  return context;
}
const today=new Date(2026,11,19,12);
const records=[
  {id:'a',day:'2026-12-14',subject:'Matemática'},
  {id:'a',day:'2026-12-14',subject:'Matemática'},
  {id:'b',day:'2026-12-19',subject:'Direito'},
  {id:'c',day:'2026-12-08',subject:'Direito'},
  {id:'old',day:'2026-08-30',subject:'Direito'},
  {id:'future',day:'2026-12-20',subject:'Direito'},
  {id:'undated',day:null,subject:'Direito'},
  {id:'invalid',day:'2026-02-30',subject:'Direito'}
];

test('16 weeks use unique dated completions and exclude future, old and undated marks',()=>{
  const {studyActivityData}=load(),data=studyActivityData(records,today);
  assert.equal(data.weeks.length,16);
  assert.equal(data.weeks[0].cells[0].key,'2026-08-31');
  assert.equal(data.weeks.at(-1).cells[0].key,'2026-12-14');
  assert.equal(data.weeks.at(-1).cells[6].future,true);
  assert.equal(data.total,3);
  assert.equal(data.currentWeek,2);
  assert.equal(data.bestWeek,2);
  assert.equal(data.activeDays,3);
  assert.equal(data.average,3/16);
  assert.equal(data.undated,2);
  for(const week of data.weeks)assert.equal(week.total,week.cells.reduce((n,cell)=>n+cell.count,0));
});

test('trend represents every weekly total on a zero-based integer scale',()=>{
  const {studyActivityData,weeklyTrendGeometry}=load();
  const data=studyActivityData(records,today);
  const graph=weeklyTrendGeometry(data.weeks);
  assert.equal(graph.points.length,16);
  assert.equal(graph.step,1);
  assert.equal(graph.max,4);
  graph.points.forEach((p,i)=>{
    assert.equal(p.count,data.weeks[i].total);
    assert.equal(p.start,data.weeks[i].cells[0].key);
    assert.equal(p.y,graph.baseline-graph.plotHeight*p.count/graph.max);
    if(i)assert.ok(p.x>graph.points[i-1].x);
    assert.ok(p.y<=graph.baseline && p.y>=graph.top);
  });
  assert.equal((graph.line.match(/ C /g)||[]).length,15);
  assert.ok(graph.area.endsWith(' Z'));
});

test('empty and high-volume series remain finite with no artificial activity',()=>{
  const {studyActivityData,weeklyTrendGeometry}=load();
  const zero=weeklyTrendGeometry(studyActivityData([],today).weeks);
  assert.equal(zero.max,4);
  assert.ok(zero.points.every(p=>p.count===0 && p.y===zero.baseline));
  const many=Array.from({length:123},(_,i)=>({id:String(i),day:'2026-12-19',subject:'Matemática'}));
  const graph=weeklyTrendGeometry(studyActivityData(many,today).weeks);
  assert.ok(graph.max>=123 && Number.isInteger(graph.step));
  assert.equal(graph.points.at(-1).count,123);
  assert.ok(!/NaN|Infinity/.test(graph.area));
  // Each cubic control lies vertically between its two actual endpoints.
  const segments=graph.line.split(' C ').slice(1);
  segments.forEach((segment,i)=>{
    const [x1,y1,x2,y2,x,y]=segment.split(' ').map(Number);
    const a=graph.points[i],b=graph.points[i+1];
    assert.ok(x1>=a.x && x2<=b.x);
    assert.equal(y1,a.y);assert.equal(y2,b.y);
    assert.equal(x,b.x);assert.equal(y,b.y);
  });
});

test('chart has 16 accessible, selectable points and displays the same weekly counts',()=>{
  const ctx=load(),data=ctx.studyActivityData(records,today);
  const factory=(tag,cls,content)=>Object.assign(node(tag),{className:cls,textContent:content??''});
  const chart=ctx.renderWeeklyTrend(data,factory,k=>k.slice(8)+'/'+k.slice(5,7),k=>k.split('-').reverse().join('/'));
  const svg=chart.children.find(n=>n.tag==='svg');
  const markers=svg.children.filter(n=>n.attrs.get('role')==='button');
  const detail=chart.children.find(n=>n.className==='study-trend-detail');
  assert.equal(markers.length,16);
  assert.equal(markers.at(-1).attrs.get('aria-pressed'),'true');
  assert.match(detail.textContent,/2 pontos concluídos.*semana atual/);
  markers[14].listeners.get('focus')();
  assert.match(detail.textContent,/1 ponto concluído/);
  assert.equal(markers[14].attrs.get('aria-pressed'),'true');
  assert.equal(markers[15].attrs.get('aria-pressed'),'false');
  let prevented=false;
  markers[15].listeners.get('keydown')({key:'Enter',preventDefault(){prevented=true;}});
  assert.equal(prevented,true);
  assert.match(detail.textContent,/2 pontos concluídos/);
});

test('render preserves both the daily calendar and weekly graph in the same section',()=>{
  const ctx=load(),container=node('div');
  ctx.renderStudyActivity(container,[]);
  const section=container.children[0];
  const visuals=section.children.find(n=>n.className==='study-activity-visuals');
  assert.ok(visuals);
  assert.deepEqual(visuals.children.map(n=>n.className),['study-activity-calendar','study-trend']);
  assert.ok(visuals.children[0].children.some(n=>n.className==='study-heat-scroll'));
});
test('offline resources and HTML are versioned together',()=>{
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
  for(const ref of ['estilo.css?v=header-align3','study-activity.js?v=wave1','tema.js?v=menu2']){
    assert.ok(html.includes(ref));assert.ok(sw.includes(ref));
  }
});
