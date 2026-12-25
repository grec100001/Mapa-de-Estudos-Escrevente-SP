const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.join(__dirname,'..');
const code=fs.readFileSync(path.join(root,'studia-link.js'),'utf8');
const context=vm.createContext({URL});
vm.runInContext(code,context);
const {buildStudiaTopic,studiaCardLink}=context;
const subject={name:'Matemática'};
const group={title:'Álgebra'};
const item={id:'matematica-equacoes',text:'Equações'};
const part={id:item.id+'~primeiro-grau',text:'1º grau'};
test('creates separate and hierarchical linked topics in the current Studia URL protocol',()=>{
  const parent=buildStudiaTopic(subject,group,item);
  const child=buildStudiaTopic(subject,group,item,part);
  assert.equal(parent.id,'tjsp~matematica-equacoes');
  assert.equal(child.id,parent.id+'~primeiro-grau');
  assert.equal(new URL(child.url).origin,'https://grec100001.github.io');
  assert.equal(new URL(child.url).pathname,'/Studia-Cards-app/');
  assert.equal(new URL(child.url).searchParams.get('afn'),child.id);
  assert.equal(new URL(child.url).searchParams.get('tema'),'Matemática › Álgebra › Equações › 1º grau');
});
test('special characters are serialized, escaped and bounded for the receiving app',()=>{
  const long='x'.repeat(2000);
  const parent=buildStudiaTopic(subject,group,{id:long,text:long});
  const child=buildStudiaTopic(subject,group,{id:long,text:long},{id:long+'~'+long,text:'<img src=x onerror=alert(1)>'});
  assert.ok(child.id.startsWith(parent.id+'~'));
  assert.ok(child.id.length<=1100);
  assert.match(child.id,/^[a-zA-Z0-9_%~.()!*'-]{1,1100}$/);
  assert.ok(child.label.length<=700);
  assert.ok(child.label.endsWith('<img src=x onerror=alert(1)>'));
  assert.doesNotMatch(studiaCardLink(subject,group,item,{id:item.id+'~x',text:'"><script>x</script>'}),/<script>/);
  assert.match(studiaCardLink(subject,group,item),/target="_blank" rel="noopener noreferrer"/);
});
test('link rendering stays outside labels and the helper loads before the panel',()=>{
  const h=fs.readFileSync(path.join(root,'index.html'),'utf8'),sw=fs.readFileSync(path.join(root,'sw.js'),'utf8'),p=fs.readFileSync(path.join(root,'painel.js'),'utf8');
  assert.ok(h.indexOf('studia-link.js?v=1')<h.indexOf('painel.js?v=card1'));
  for(const asset of ['studia-link.js?v=1','painel.js?v=card1','estilo.css?v=header-align3']){assert.ok(h.includes(asset));assert.ok(sw.includes(asset));}
  assert.match(p,/<\/label>'\+studiaCardLink\(subject,group,item,part\)/);
  assert.match(p,/item\.fields\?point:/);
  assert.match(p,/if\(e\.target\.closest\('a\.tj-card-link'\)\)return/);
});
