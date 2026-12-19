'use strict';

const shapes = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  moon: '<path d="M20 14A8.5 8.5 0 0 1 10 4a8.5 8.5 0 1 0 10 10z"/>',
  file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h4M9 12h6m-6 4h6"/>',
  external: '<path d="M13 5h6v6m0-6-9 9"/><path d="M10 6H5v13h13v-5"/>',
  chart: '<path d="M4 3v17h17M7 15l4-5 3 2 6-8"/>',
  checked: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="m7.5 12 3 3 6-6"/>',
  review: '<path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/><path d="M12 7v5l3 2"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  book: '<path d="M12 6v14M3 5c3.5-1.4 6.5-.9 9 1 2.5-1.9 5.5-2.4 9-1v14c-3.5-1.4-6.5-.9-9 1-2.5-1.9-5.5-2.4-9-1z"/>',
  math: '<path d="M17 4H6l7 8-7 8h12m-1-16v3m1 10v3"/>',
  ship: '<path d="M3 15l9-3 9 3-2 4m-14 0-2-4m4-1V8h10v6m-7-6V5h4v3M2 21q2 1 4-1 2 2 4 0 2 2 4 0 2 2 4 0 2 2 4 0"/>',
  globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4.3" ry="9"/><path d="M3 12h18"/>',
  scale: '<path d="M12 3v16m-5 2h10M3 7l9-2 9 2M5 7l-3 7h6zm14 0-3 7h6z"/>',
  anchor: '<circle cx="12" cy="5" r="2.3"/><path d="M12 7.5V21m-4-11h8M3 14q1 6 9 7 8-1 9-7m-18 0v4m0-4 4 1m14-1v4m0-4-4 1"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  save:'<path d="M4 3h13l3 3v15H4zM8 3v6h8V3M8 21v-7h8v7"/>'
};
const icon = name => '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24">'+shapes[name]+'</svg>';
for (const holder of document.querySelectorAll('[data-icon]')) holder.innerHTML=icon(holder.dataset.icon);
const $ = id => document.getElementById(id);
const esc = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const normalize = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim();
const prefix = 'mapa-tjsp-escrevente:v1:';
function storageError(){
  const status=$('afn-sync');
  status.dataset.localStorageError='true';
  status.textContent='Salvamento indisponível neste navegador';
}
function read(key){
  try {return localStorage.getItem(prefix+key);}
  catch {storageError();return null;}
}
function save(key,value){
  try {
    if(value===null)localStorage.removeItem(prefix+key);
    else localStorage.setItem(prefix+key,value);
  } catch {storageError();}
}
const initialSubjects = INITIAL_GRID.map(subject=>({...subject,items:subject.groups.flatMap(g=>g.items)}));
const checked=new Set();
const {disciplines,limits}=EXAM;
const questionCount=limits.reduce((total,count)=>total+count,0);
const scores=disciplines.flatMap((_,i)=>['acertos-'+i,'tempo-'+i]);
const practiceGroups = Array.from({length:10}, (_,index)=>{
  const number=index+1, id='treino-'+number;
  return {id,title:'Simulado '+number,items:[
    {id:id+'-redacao',text:'Redação '+number,fields:['tema','nota','tempo']},
    {id:id+'-objetiva',text:'Prova objetiva',fields:scores}
  ]};
});
const redacao = {id:'redacao',name:'Simulado / Redação',icon:'book',scope:'Prática de prova',
  groups:practiceGroups,items:practiceGroups.flatMap(group=>group.items)};
const practiceLabels={tema:'Tema da redação',nota:'Nota',tempo:'Tempo (minutos)'};
const practiceKeys=redacao.items.flatMap(item=>item.fields.map(field=>item.id+'-'+field));
for(const [i,name] of disciplines.entries()){
  practiceLabels['acertos-'+i]=name+' · Acertos / '+limits[i];
  practiceLabels['tempo-'+i]=name+' · Tempo (minutos)';
}
function practiceInput(item,field){
  const key=item.id+'-'+field;
  const value=esc(read('pratica:'+key) || '');
  const label=practiceLabels[field];
  if(field.startsWith('tempo')){
    const minutes=metric(item,field);
    const numberInput=(part,name,amount,min,max='') =>
      '<input type="number" inputmode="numeric" step="1" min="'+min+'" '+max+
      ' aria-label="'+label+' · '+name+'" data-practice="'+key+'" data-duration="'+part+'" value="'+amount+'">';
    return '<span class="duration-picker" role="group" aria-label="'+label+'">'+
      '<label>'+numberInput('hours','Horas',minutes===null?'':Math.floor(minutes/60),0)+'<span>h</span></label>'+
      '<label>'+numberInput('minutes','Minutos',minutes===null?'':minutes%60,-1,'max="60"')+'<span>min</span></label></span>';
  }
  const attrs=field.startsWith('acertos-')
    ? 'type="number" min="0" max="'+limits[Number(field.slice(7))]+'" step="1" inputmode="numeric"'
    : 'type="number" inputmode="decimal" min="0" max="'+EXAM.essayMax+'" step="any"';
  return '<input '+attrs+' aria-label="'+label+'" data-practice="'+key+'" value="'+value+'">';
}
function metric(item,field){
  const raw=read('pratica:'+item.id+'-'+field);
  if(!raw?.trim())return null;
  const num=Number(raw.replace(',','.'));
  return Number.isFinite(num) && num>=0 ? num : null;
}
function sumMetric(values){
  return values.some(v=>v!==null)?values.reduce((a,v)=>a+(v??0),0):null;
}
function examResult(item){
  const hits=disciplines.map((_,i)=>{
    const value=metric(item,'acertos-'+i);
    return Number.isInteger(value) && value<=limits[i]?value:null;
  });
  const times=disciplines.map((_,i)=>metric(item,'tempo-'+i));
  const essay={id:item.id.replace('-objetiva','-redacao')};
  const essayScore=metric(essay,'nota');
  const essayTime=metric(essay,'tempo');
  const objectiveHits=completeSum(hits);
  return {hits,times,essayScore:essayScore<=EXAM.essayMax?essayScore:null,essayTime,objectiveHits,
    objectiveTime:completeSum(times),totalTime:completeSum([...times,essayTime]),
    objectiveScore:objectiveHits===null?null:10*objectiveHits/questionCount,
    qualifies:objectiveHits!==null && objectiveHits*2>=questionCount && hits[0]*2>=limits[0] && hits[1]*2>=limits[1]};
}
function fmt(value,maximumFractionDigits=1){
  return value===null?'—':value.toLocaleString('pt-BR',{maximumFractionDigits});
}
function formatDuration(minutes){
  if(minutes===null)return '—';
  const rounded=Math.round(minutes);
  return rounded<60 ? rounded+' min' : Math.floor(rounded/60)+' h '+String(rounded%60).padStart(2,'0')+' min';
}
function totals(item){
  const result=examResult(item);
  const status=result.objectiveScore===null?'':result.qualifies?' · Atingiu os mínimos':' · Abaixo dos mínimos';
  const timeStatus=result.totalTime>EXAM.duration?' · Acima de 5 h':'';
  return '<tr><th scope="row">Objetiva</th><td>'+fmt(result.objectiveHits)+' / '+questionCount+
    '<br>'+fmt(result.objectiveScore,2)+' / 10'+status+'</td><td>'+formatDuration(result.objectiveTime)+'</td></tr>'+
    '<tr><th scope="row">Objetiva e redação</th><td>Redação '+fmt(result.essayScore,2)+' / '+EXAM.essayMax+
    '</td><td>'+formatDuration(result.totalTime)+timeStatus+'</td></tr>';
}
function practiceInputs(item){
  if(!item.fields)return '';
  if(item.fields.includes('tema')){
    const key=item.id+'-tema';
    return '<div class="practice-fields essay"><label class="essay-topic">Tema da redação<textarea rows="2" data-practice="'+key+'">'+esc(read('pratica:'+key)||'')+'</textarea></label><label>Nota (0 a 40)'+practiceInput(item,'nota')+'</label><div>Tempo'+practiceInput(item,'tempo')+'</div></div>';
  }
  const rows=disciplines.map((name,i)=>'<tr><th scope="row">'+name+'</th><td>'+practiceInput(item,'acertos-'+i)+' / '+limits[i]+'</td><td>'+practiceInput(item,'tempo-'+i)+'</td></tr>').join('');
  return '<div class="exam-grid"><table><thead><tr><th>Matéria ou bloco</th><th>Acertos</th><th>Tempo</th></tr></thead><tbody>'+rows+'</tbody><tfoot>'+totals(item)+'</tfoot></table></div>';
}

$('groups').addEventListener('input',event=>{
  const field=event.target;
  if(!field.dataset.practice)return;
  if(!field.validity.valid){field.reportValidity();return;}
  let value=field.value || null;
  if(field.dataset.duration){
    const picker=field.closest('.duration-picker');
    const hours=picker.querySelector('[data-duration="hours"]');
    const minutes=picker.querySelector('[data-duration="minutes"]');
    if(hours.validity.badInput || minutes.validity.badInput)return;
    if(hours.value!=='' || minutes.value!==''){
      const total=Math.max(0,Number(hours.value)*60+Number(minutes.value));
      if(!Number.isSafeInteger(total))return;
      value=String(total);
      if(Number(minutes.value)>=60 || Number(minutes.value)<0){
        hours.value=Math.floor(total/60);
        minutes.value=total%60;
      }
    }
  }
  save('pratica:'+field.dataset.practice,value);
  const grid=field.closest('.grp')?.querySelector('.exam-grid');
  if(grid){
    const item={id:grid.closest('.point-row').querySelector('[data-point]').dataset.point};
    grid.querySelector('tfoot').innerHTML=totals(item);
  }
});
let subjects = [...initialSubjects,redacao];
let activePdf = EXAM.pdf;
let activeYear = 2026;
let allItems = subjects.flatMap(subject => subject.items);
// Roteiro complementar por ID do edital. A ordem da grade pode mudar.
const studyGuide = {
  "portugues-analise-compreensao-e-interpretacao-de-diversos-tipos-de-textos-verbais-nao-verbais-literarios-e-nao-literarios": ["Textos verbais", "Textos não verbais", "Textos literários", "Textos não literários"],
  "portugues-informacoes-literais-e-inferencias-possiveis": ["Localização de informações explícitas", "Inferências a partir de pistas do texto"],
  "portugues-ponto-de-vista-do-autor": ["Identificação da tese", "Marcas de opinião e posicionamento"],
  "portugues-estruturacao-do-texto-relacoes-entre-ideias-recursos-de-coesao": ["Relações entre ideias", "Coesão referencial", "Conectivos e coesão sequencial"],
  "portugues-significacao-contextual-de-palavras-e-expressoes": ["Sentido de palavras no contexto", "Sentido de expressões no contexto"],
  "portugues-sinonimos-e-antonimos": ["Sinônimos", "Antônimos"],
  "portugues-sentido-proprio-e-figurado-das-palavras": ["Sentido próprio", "Sentido figurado"],
  "portugues-classes-de-palavras-emprego-e-sentido-que-imprimem-as-relacoes-que-estabelecem-substantivo-adjetivo-artigo-numeral-pronome-verbo-adverbio-preposicao-e-conjuncao": ["Substantivo", "Adjetivo", "Artigo", "Numeral", "Pronome", "Verbo", "Advérbio", "Preposição", "Conjunção"],
  "portugues-concordancia-verbal-e-nominal": ["Concordância verbal", "Concordância nominal"],
  "portugues-regencia-verbal-e-nominal": ["Regência verbal", "Regência nominal"],
  "portugues-colocacao-pronominal": ["Próclise", "Mesóclise", "Ênclise"],
  "portugues-crase": ["Crase obrigatória", "Crase proibida", "Crase facultativa"],
  "portugues-pontuacao": ["Vírgula", "Ponto final", "Ponto e vírgula", "Dois-pontos", "Travessão", "Aspas", "Parênteses", "Interrogação", "Exclamação", "Reticências"],
  "direito-codigo-penal-artigos-293-a-305-307-308-311-a-312-a-317-319-a-333-336-e-337-339-a-347-357-e-359": ["Arts. 293 a 305", "Art. 307", "Art. 308", "Art. 311-A", "Arts. 312 a 317", "Arts. 319 a 327", "Arts. 328 a 333", "Art. 336", "Art. 337", "Arts. 339 a 347", "Art. 357", "Art. 359"],
  "direito-codigo-de-processo-penal-artigos-251-a-258-261-a-267-274-351-a-372-394-a-497-531-a-538-541-a-548-574-a-667": ["Arts. 251 a 258", "Arts. 261 a 267", "Art. 274", "Arts. 351 a 372", "Arts. 394 a 405", "Arts. 406 a 421", "Arts. 422 a 446", "Arts. 447 a 472", "Arts. 473 a 497", "Arts. 531 a 538", "Arts. 541 a 548", "Arts. 574 a 592", "Arts. 593 a 606", "Arts. 607 a 631", "Arts. 632 a 647", "Arts. 648 a 667"],
  "direito-lei-n-o-9-099-de-26-09-1995-artigos-60-a-83-88-e-89": ["Arts. 60 a 62", "Arts. 63 a 68", "Arts. 69 a 76", "Arts. 77 a 83", "Art. 88", "Art. 89"],
  "direito-codigo-de-processo-civil-artigos-144-a-155-188-a-275-294-a-311-e-do-318-a-538-994-a-1026": ["Arts. 144 a 155", "Arts. 188 a 211", "Arts. 212 a 235", "Arts. 236 a 259", "Arts. 260 a 275", "Arts. 294 a 311", "Arts. 318 a 334", "Arts. 335 a 353", "Arts. 354 a 368", "Arts. 369 a 393", "Arts. 394 a 429", "Arts. 430 a 463", "Arts. 464 a 484", "Arts. 485 a 508", "Arts. 509 a 525", "Arts. 526 a 538", "Arts. 994 a 1008", "Arts. 1009 a 1014", "Arts. 1015 a 1021", "Arts. 1022 a 1026"],
  "direito-lei-n-o-9-099-de-26-09-1995-artigos-3o-ao-19": ["Arts. 3º a 7º", "Arts. 8º a 11", "Arts. 12 a 13", "Arts. 14 a 17", "Arts. 18 e 19"],
  "direito-lei-n-o-12-153-de-22-12-2009": ["Competência dos Juizados da Fazenda Pública", "Partes", "Procedimento e prazos", "Cumprimento das decisões", "Uniformização de interpretação"],
  "direito-constituicao-federal-titulo-ii-capitulo-i": ["Direitos individuais", "Direitos coletivos", "Garantias e remédios constitucionais"],
  "direito-constituicao-federal-titulo-ii-capitulo-ii": ["Direitos sociais", "Direitos dos trabalhadores", "Organização sindical", "Direito de greve"],
  "direito-constituicao-federal-titulo-ii-capitulo-iii": ["Brasileiros natos", "Naturalização", "Cargos privativos de brasileiro nato", "Perda da nacionalidade", "Língua e símbolos nacionais"],
  "direito-constituicao-federal-titulo-iii-capitulo-vii-secao-i": ["Princípios da Administração Pública", "Acesso a cargos e concursos", "Remuneração e acumulação de cargos", "Responsabilidade civil do Estado", "Exercício de mandato eletivo"],
  "direito-constituicao-federal-titulo-iii-capitulo-vii-secao-ii": ["Regime dos servidores", "Previdência e aposentadoria", "Estabilidade e perda do cargo"],
  "direito-constituicao-federal-artigo-92": ["Órgãos do Poder Judiciário", "Sede e jurisdição"],
  "direito-estatuto-dos-funcionarios-publicos-civis-do-estado-de-sao-paulo-lei-n-o-10-261-68-artigos-1o-a-86-171-a-175-239-a-323": ["Arts. 1º a 20", "Arts. 21 a 40", "Arts. 41 a 60", "Arts. 61 a 86", "Arts. 171 a 175", "Arts. 239 a 255", "Arts. 256 a 275", "Arts. 276 a 295", "Arts. 296 a 310", "Arts. 311 a 323"],
  "direito-lei-federal-n-o-8-429-92-lei-de-improbidade-administrativa": ["Sujeitos e disposições gerais", "Enriquecimento ilícito", "Prejuízo ao erário", "Violação de princípios", "Sanções", "Procedimento e ação judicial", "Prescrição"],
  "direito-resolucao-tjsp-no-850-2021-regulamenta-o-teletrabalho-no-ambito-do-tribunal-de-justica-do-estado-de-sao-paulo-e-da-outras-providencias": ["Condições de adesão ao teletrabalho", "Deveres dos servidores", "Atribuições dos gestores", "Acompanhamento e desligamento"],
  "direito-resolucao-tjsp-no-963-2025-dispoe-sobre-a-governanca-e-utilizacao-do-sistema-eproc-nas-unidades-do-poder-judiciario-do-estado-de-sao-paulo-e-da-outras-providencias": ["Governança do eproc", "Responsabilidades das unidades", "Utilização do sistema"],
  "direito-lei-complementar-n-1-111-2010-institui-o-plano-de-cargos-e-carreiras-dos-servidores-do-tribunal-de-justica-do-estado-de-sao-paulo-e-da-providencias-correlatas": ["Estrutura de cargos", "Ingresso", "Desenvolvimento na carreira", "Remuneração"],
  "direito-regimento-interno-do-tribunal-de-justica": ["Organização do Tribunal", "Competências dos órgãos", "Funcionamento das sessões", "Distribuição e julgamento"],
  "direito-normas-da-corregedoria-geral-da-justica-tomo-i-capitulo-ii-secao-i-subsecoes-i-e-ii": ["Subseção I", "Subseção II"],
  "direito-normas-da-corregedoria-geral-da-justica-tomo-i-capitulo-iii-secoes-i-ii-v-vi-vii": ["Seção I", "Seção II", "Seção V", "Seção VI", "Seção VII"],
  "direito-normas-da-corregedoria-geral-da-justica-tomo-i-capitulo-iii-secao-viii-subsecoes-i-ii-e-iii": ["Subseção I", "Subseção II", "Subseção III"],
  "direito-normas-da-corregedoria-geral-da-justica-tomo-i-capitulo-iii-secoes-ix-a-xix": ["Seção IX", "Seção X", "Seção XI", "Seção XII", "Seção XIII", "Seção XIV", "Seção XV", "Seção XVI", "Seção XVII", "Seção XVIII", "Seção XIX"],
  "direito-normas-da-corregedoria-geral-da-justica-tomo-i-capitulo-xi-secao-i-a-vii": ["Seção I", "Seção II", "Seção III", "Seção IV", "Seção V", "Seção VI", "Seção VII"],
  "atualidades-questoes-relacionadas-a-fatos-politicos-economicos-sociais-e-culturais-nacionais-e-internacionais-ocorridos-a-partir-do-1-semestre-de-2026-divulgados-na-midia-local-e-ou-nacional": ["Política nacional", "Política internacional", "Economia nacional", "Economia internacional", "Sociedade no Brasil", "Sociedade no exterior", "Cultura brasileira", "Cultura internacional"],
  "atualidades-artigos-1o-ao-13-34-ao-38-da-lei-n-o-13-146-2015-estatuto-da-pessoa-com-deficiencia-com-as-alteracoes-vigentes-ate-a-publicacao-deste-edital": ["Arts. 1º a 3º · Definições", "Arts. 4º a 8º · Igualdade e não discriminação", "Art. 9º · Atendimento prioritário", "Arts. 10 a 13 · Direito à vida", "Arts. 34 a 38 · Direito ao trabalho"],
  "matematica-operacoes-com-numeros-reais": ["Adição e subtração", "Multiplicação e divisão", "Frações", "Números decimais", "Potenciação", "Radiciação", "Expressões numéricas"],
  "matematica-minimo-multiplo-comum-e-maximo-divisor-comum": ["Mínimo múltiplo comum (MMC)", "Máximo divisor comum (MDC)"],
  "matematica-razao-e-proporcao": ["Razão", "Proporção"],
  "matematica-porcentagem": ["Cálculo de porcentagem", "Aumentos", "Descontos", "Variações sucessivas"],
  "matematica-regra-de-tres-simples-e-composta": ["Regra de três simples direta", "Regra de três simples inversa", "Regra de três composta"],
  "matematica-media-aritmetica-simples-e-ponderada": ["Média aritmética simples", "Média aritmética ponderada"],
  "matematica-juros-simples": ["Capital e taxa", "Conversão de prazos", "Cálculo dos juros", "Cálculo do montante"],
  "matematica-equacao-do-1-o-e-2-o-graus": ["Equação do 1º grau", "Equação do 2º grau"],
  "matematica-sistema-de-equacoes-do-1-o-grau": ["Método da substituição", "Método da adição", "Interpretação da solução"],
  "matematica-relacao-entre-grandezas-tabelas-e-graficos": ["Leitura de tabelas", "Leitura de gráficos", "Comparação entre grandezas"],
  "matematica-sistemas-de-medidas-usuais": ["Comprimento", "Área", "Volume", "Capacidade", "Massa", "Tempo"],
  "matematica-nocoes-de-geometria-forma-perimetro-area-volume-angulo-teorema-de-pitagoras": ["Formas geométricas", "Perímetro", "Área", "Volume", "Ângulos", "Teorema de Pitágoras"],
  "matematica-resolucao-de-situacoes-problema": ["Identificação de dados e incógnitas", "Tradução do enunciado em operações", "Resolução e verificação do resultado"],
  "informatica-ms-windows-10-ou-superior-conceito-de-pastas-diretorios-arquivos-e-atalhos-area-de-trabalho-area-de-transferencia-manipulacao-de-arquivos-e-pastas-uso-dos-menus-programas-e-aplicativos-interacao-com-o-conjunto-de-aplicativos-do-microsoft-365": ["Pastas e diretórios", "Arquivos", "Atalhos", "Área de trabalho", "Área de transferência", "Manipulação de arquivos e pastas", "Menus", "Programas e aplicativos", "Integração com Microsoft 365"],
  "informatica-ms-word-estrutura-basica-dos-documentos-edicao-e-formatacao-de-textos-cabecalhos-paragrafos-fontes-colunas-marcadores-simbolicos-e-numericos-tabelas-impressao-controle-de-quebras-e-numeracao-de-paginas-legendas-indices-insercao-de-objetos-campos-predefinidos-caixas-de-texto": ["Estrutura do documento", "Edição de texto", "Formatação de texto", "Cabeçalhos", "Parágrafos", "Fontes", "Colunas", "Marcadores simbólicos", "Numeração de listas", "Tabelas", "Impressão", "Quebras", "Numeração de páginas", "Legendas", "Índices", "Inserção de objetos", "Campos predefinidos", "Caixas de texto"],
  "informatica-ms-excel-estrutura-basica-das-planilhas-conceitos-de-celulas-linhas-colunas-pastas-e-graficos-elaboracao-de-tabelas-e-graficos-uso-de-formulas-funcoes-e-macros-impressao-insercao-de-objetos-campos-predefinidos-controle-de-quebras-e-numeracao-de-paginas-obtencao-de-dados-externos-classificacao-de-dados": ["Pastas de trabalho", "Planilhas", "Células", "Linhas", "Colunas", "Tabelas", "Gráficos", "Fórmulas", "Funções", "Macros", "Impressão", "Inserção de objetos", "Campos predefinidos", "Quebras", "Numeração de páginas", "Importação de dados externos", "Classificação de dados"],
  "informatica-correio-eletronico-uso-de-correio-eletronico-preparo-e-envio-de-mensagens-anexacao-de-arquivos": ["Organização da caixa de correio", "Preparação de mensagens", "Destinatários, cópia e cópia oculta", "Envio e resposta", "Anexos"],
  "informatica-internet-navegacao-internet-conceitos-de-url-links-sites-busca-e-impressao-de-paginas": ["Navegação", "Endereços e URLs", "Links", "Sites", "Busca", "Impressão de páginas"],
  "informatica-ms-teams-chats-chamadas-de-audio-e-video-criacao-de-grupos-trabalho-em-equipe-word-excel-powerpoint-sharepoint-e-onenote-agendamento-de-reunioes-e-gravacao": ["Chats", "Chamadas de áudio", "Chamadas de vídeo", "Criação de grupos", "Colaboração no Word", "Colaboração no Excel", "Colaboração no PowerPoint", "SharePoint", "OneNote", "Agendamento de reuniões", "Gravação"],
  "informatica-onedrive-armazenamento-e-compartilhamento-de-arquivos": ["Armazenamento de arquivos", "Compartilhamento de arquivos", "Permissões de acesso"],
  "raciocinio-entendimento-da-estrutura-logica-das-relacoes-arbitrarias-entre-pessoas-lugares-coisas-eventos-ficticios-deducao-de-novas-informacoes-das-relacoes-fornecidas-e-avaliacao-das-condicoes-usadas-para-estabelecer-a-estrutura-daquelas-relacoes": ["Relações entre pessoas", "Relações espaciais", "Relações entre objetos", "Ordenação de eventos", "Dedução de novas informações", "Verificação das condições"],
  "raciocinio-identificacao-das-regularidades-de-uma-sequencia-numerica-ou-figural-de-modo-a-indicar-qual-e-o-elemento-de-uma-dada-posicao": ["Padrões numéricos", "Padrões em figuras", "Determinação do elemento de uma posição"],
  "raciocinio-as-questoes-desta-prova-poderao-tratar-das-seguintes-areas-estruturas-logicas-logicas-de-argumentacao-diagramas-logicos-sequencias": ["Proposições e conectivos", "Estruturas lógicas e tabelas-verdade", "Validade de argumentos", "Diagramas lógicos", "Sequências e regras de formação"],
};
function restoreProgress() {
  checked.clear();
  for (const item of allItems) {
    const value=progressValue(item);
    const parts=studyParts(item);
    for(const part of parts){
      if(isComplete(read('p:'+part.id) ?? value))checked.add(part.id);
    }
    if(parts.length ? parts.every(part=>checked.has(part.id)) : isComplete(value))checked.add(item.id);
  }
}
restoreProgress();
let activeId = read('materia');
let filter='all';
let search='';
const expanded=new Map();
const partStyle=document.createElement('style');
partStyle.textContent=`
.grp .study-parts>summary{font-size:1rem;font-weight:500;background:transparent;border-top:1px solid #819e922e}
.grp .study-parts>summary:hover{background:#819e9215}
.grp .study-parts:not([open])>summary .ico{transform:rotate(-90deg)}
.study-parts .gnum,.study-parts .ico{flex-shrink:0}
.study-parts .point{font-size:.95rem}
`;
document.head.append(partStyle);
function current(){return subjects.find(s=>s.id===activeId)||subjects[0];}
function totalDone(items){return items.reduce((n,item)=>n+Number(checked.has(item.id)),0);}
function percent(n,d){return d ? Math.round(n*1000/d)/10 : 0;}
function formatPercent(value){return value.toLocaleString('pt-BR')+'%';}
function renderStats(){
  const list=subjects, items=allItems, done=totalDone(items);
  const p=percent(done,items.length);
  $('pct').textContent=formatPercent(p);$('globalbar').style.width=p+'%';
  $('n-done').textContent=done;$('n-total').textContent='de '+items.length;
  const s=current(), count=totalDone(s.items), sp=percent(count,s.items.length);
  $('subject-count').textContent=count+' de '+s.items.length+' pontos concluídos';
  $('subject-percent').textContent=formatPercent(sp);$('subbar').style.width=sp+'%';
  for(const el of document.querySelectorAll('.subject-link')){
    const sub=list.find(s=>s.id===el.dataset.id);
    el.querySelector('.mini').textContent=formatPercent(percent(totalDone(sub.items),sub.items.length));
  }
}
function renderNav(){
  const list=subjects;
  const links=items=>items.map(s=>'<button type="button" class="subject-link'+(s.id===current().id?' active':'')+'" data-id="'+s.id+'"'+(s.id===current().id?' aria-current="true"':'')+'>'+icon(s.icon)+'<span>'+esc(s.name)+'</span><span class="mini"></span></button>').join('');
  $('side-list').innerHTML=['Bloco I','Bloco II','Bloco III','Prática de prova'].map(scope=>
    '<div class="nav-title">'+scope+'</div>'+links(list.filter(s=>s.scope===scope))).join('');
}
function studyParts(item){
  return (studyGuide[item.id] || []).map(text=>({text,id:item.id+'~'+subjectKey(text)}));
}
function progressValue(item){
  return read('p:'+item.id) ?? (item.previousId ? read('p:'+item.previousId) : null);
}
function matchesFilter(item){
  return filter==='all'||(filter==='done')===checked.has(item.id);
}
function matchingParts(group,item){
  const full=!search||normalize(group.title).includes(search)||normalize(item.text).includes(search);
  return studyParts(item).filter(part=>matchesFilter(part)&&(full||normalize(part.text).includes(search)));
}
function visibleItems(group){
  return group.items.filter(item=>studyGuide[item.id] ? matchingParts(group,item).length :
    matchesFilter(item)&&(!search||normalize(group.title).includes(search)||normalize(item.text).includes(search)));
}
function partCount(item){
  const parts=studyParts(item);
  return totalDone(parts)+' / '+parts.length;
}
function studyRow(group,item,reading){
  const key=JSON.stringify([filter,search,item.id]);
  const open=expanded.get(key)??Boolean(search||filter!=='all');
  const subject=current();
  const rows=matchingParts(group,item).map(part=>
    '<div class="tj-card-row"><label class="point"><input type="checkbox" data-point="'+esc(part.id)+'" data-parent="'+esc(item.id)+'" '+
    (checked.has(part.id)?'checked':'')+'><span>'+esc(part.text)+'</span></label>'+studiaCardLink(subject,group,item,part)+'</div>').join('');
  return '<details class="study-parts" data-key="'+esc(key)+'" '+(open?'open':'')+'><summary>'+icon('down')+
    '<span>'+esc(item.text)+'</span><span class="gnum" title="Subtemas concluídos">'+partCount(item)+'</span>'+studiaCardLink(subject,group,item)+'</summary>'+
    '<div style="margin-inline-start:clamp(8px,3vw,32px);border-inline-start:2px solid #75998b">'+rows+reading+'</div></details>';
}
function visibleBoxes(){
  return Array.from($('groups').querySelectorAll('input[data-point]')).filter(box=>!box.closest('details:not([open])'));
}
function renderGroups(focusNeighbor){
  const subject=current();
  const html=subject.groups.map((g,index)=>{
    const shown=visibleItems(g);if(!shown.length)return '';
    const key=(search||filter!=='all'?'filtered:':'all:')+g.id;
    const open=expanded.get(key)??Boolean(search||filter!=='all'||index<2);
    const rows = shown.map(item => {
      const ref=subject.refs?.[item.ref];
      const reading=ref?'<div class="point-references"><a href="#obra-'+subject.id+'-'+item.ref+
        '" data-book>Ver referência no edital</a></div>':'';
      if(studyGuide[item.id])return studyRow(g,item,reading);
      const point='<label class="point"><input type="checkbox" data-point="'+esc(item.id)+
        '" '+(checked.has(item.id)?'checked':'')+'><span>'+esc(item.text)+'</span></label>';
      const content=item.fields?point:'<div class="tj-card-row">'+point+studiaCardLink(subject,g,item)+'</div>';
      return '<div class="point-row">'+content+practiceInputs(item)+reading+'</div>';
    }).join('');
    return '<details class="grp" data-group="'+g.id+'" data-key="'+key+'" '+(open?'open':'')+'><summary>'+icon('down')+'<span>'+esc(g.title)+'</span><span class="gnum" title="Pontos concluídos no tópico">'+totalDone(g.items)+' / '+g.items.length+'</span></summary>'+rows+'</details>';
  }).join('');
  const empty=search?'Nenhum ponto encontrado para essa busca.':filter==='done'?'Nenhum ponto concluído nesta matéria.':'Você concluiu todos os pontos desta matéria.';
  const instructions=subject.id==='redacao'
    ? '<p>70 questões de peso igual e uma redação dissertativo-argumentativa em até 5 horas. Para atingir os mínimos da objetiva, faça pelo menos 8 acertos em Português, 15 em Direito e 35 no total.</p>'+
      '<p>A redação tem caráter eliminatório e vale 40 pontos. O mínimo é de 24 pontos na lista geral e de 19,2 nas listas reservadas indicadas no Capítulo XI. A correção também depende da classificação na objetiva.</p>'+
      '<p>Critérios da redação: tema, estrutura e coerência, língua (modalidade e registro) e coesão. <a href="'+activePdf+'#page=36" target="_blank" rel="noopener">Capítulo XI do edital</a></p>'
    : '';
  $('groups').innerHTML=instructions+(html||'<div class="empty" role="status">'+empty+'</div>');
  if(focusNeighbor!==undefined){
    const boxes=visibleBoxes();
    const next=boxes[Math.min(focusNeighbor,boxes.length-1)]||$('filters').querySelector('[aria-pressed=true]');
    next?.focus({preventScroll:true});
  }
}
function renderBibliografia(subject) {
  const panel = $('bibliografia');
  if(subject.id==='redacao'){panel.replaceChildren();return;}
  const entries=(subject.refs||[]).map(({text,url},index)=>
    '<li id="obra-'+subject.id+'-'+index+'" tabindex="-1">'+esc(text)+
    (url?'<br><a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">Abrir norma citada</a>':'')+'</li>').join('');
  panel.innerHTML='<details class="grp" open><summary>'+icon('down')+'<span>Bibliografia e referências</span></summary>'+
    (entries?'<ol>'+entries+'</ol>':'<p>O edital lista o conteúdo desta matéria sem indicar obras específicas.</p>')+
    '<a class="bibliografia-pdf" href="'+activePdf+'#page='+parseInt(subject.pages,10)+'" target="_blank" rel="noopener">Consultar o Anexo VIII</a></details>';
}

$('groups').addEventListener('click', event => {
  const link = event.target.closest('[data-book]');
  if (!link) return;
  event.preventDefault();
  const entry = $(link.hash.slice(1));
  entry.closest('details').open = true;
  entry.focus();
  entry.scrollIntoView({block:'nearest'});
});

function render(){
  const s=current();
  renderNav();renderStats();
  renderBibliografia(s);
  $('subject').textContent=s.name;$('subject-icon').innerHTML=icon(s.icon);$('scope').textContent=s.scope;
  $('page-ref').textContent='Programa · pág. '+s.pages;$('page-ref').href=activePdf+'#page='+parseInt(s.pages,10);
  const writing = s.id==='redacao' && !s.items.length;
  if (s.id==='redacao') $('scope').textContent='Prática de prova';
  $('page-ref').hidden=!s.pages;
  for (const selector of ['.tools','#groups','.subject-progress','.study-head .baseline']) {
    document.querySelector(selector).hidden=writing;
  }
  renderMaterials(s);
  $('find').value=search;
  for(const el of $('filters').children)el.setAttribute('aria-pressed',el.dataset.filter===filter);
  renderGroups();
}
const subjectsToggle = $('subjects-toggle');
const compactSubjects = window.matchMedia('(max-width: 760px)');
subjectsToggle.addEventListener('click', () => {
  subjectsToggle.setAttribute('aria-expanded', subjectsToggle.getAttribute('aria-expanded') !== 'true');
});
function closeCompactSubjects() {
  subjectsToggle.setAttribute('aria-expanded', 'false');
}
function selectSubject(id){
  $('performance-open').removeAttribute('aria-current');
  $('performance').hidden=true;$('checklist').hidden=false;
  activeId=id;save('materia',id);filter='all'; search='';
  render();
  if (compactSubjects.matches) {
    closeCompactSubjects();
    $('subject').focus();
  } else {
    $('side-list').querySelector('[aria-current]')?.focus({preventScroll:true});
  }
}
$('side-list').addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(b)selectSubject(b.dataset.id);});
$('filters').addEventListener('click',e=>{
  const b=e.target.closest('[data-filter]');if(!b)return;
  filter=b.dataset.filter;
  for(const el of $('filters').children)el.setAttribute('aria-pressed',el===b);
  renderGroups();
});
$('find').addEventListener('input',e=>{search=normalize(e.target.value);renderGroups();});
$('groups').addEventListener('click',e=>{
  if(e.target.closest('a.tj-card-link'))return;
  const summary=e.target.closest('summary');if(summary)expanded.set(summary.parentElement.dataset.key,!summary.parentElement.open);
});
$('groups').addEventListener('change',e=>{
  const box=e.target.closest('[data-point]');if(!box)return;
  const id=box.dataset.point;
  const parent=current().items.find(item=>item.id===box.dataset.parent);
  // Materialize inherited dates before changing the parent of a legacy completion.
  if(parent){
    const old=progressValue(parent);
    if(isComplete(old))for(const part of studyParts(parent)){
      if(part.id!==id && read('p:'+part.id)===null)save('p:'+part.id,old);
    }
  }
  if(box.checked)checked.add(id);else checked.delete(id);
  save('p:'+id,box.checked?'1@'+localDay(new Date()):'0');
  if(parent){
    const done=studyParts(parent).every(part=>checked.has(part.id));
    if(done)checked.add(parent.id);else checked.delete(parent.id);
    save('p:'+parent.id,done?'1@'+localDay(new Date()):'0');
    box.closest('details').querySelector('.gnum').textContent=partCount(parent);
  }
  const row=box.closest('.grp');
  const group=current().groups.find(g=>g.id===row.dataset.group);
  row.querySelector('.gnum').textContent=totalDone(group.items)+' / '+group.items.length;
  renderStats();
  $('announce').textContent=$('subject-count').textContent+' em '+current().name+'.';
  if(filter!=='all'){
    const index=visibleBoxes().indexOf(box);renderGroups(index);
  }
});
const backupDialog = $('backup-dialog');
const backupStatus = $('backup-status');
const progressPrefix = prefix + 'p:';

const exportDialog = $('backup-export');
const downloadLink = $('backup-download');
const exportStatus = $('backup-export-status');
$('backup-save').addEventListener('click', () => {
  $('pdf-menu').open = false;
  downloadLink.hidden = true;
  $('backup-fallback').hidden = true;
  $('backup-fallback').open = false;
  exportDialog.showModal();
  try {
    const entries = Object.keys(localStorage)
      .filter(key => key.startsWith(progressPrefix))
      .map(key => [key.slice(progressPrefix.length), localStorage.getItem(key)])
      .filter(([, value]) => value === '0' || isComplete(value));
    const practice=practiceKeys.map(key=>[key,read('pratica:'+key)]).filter(([,v])=>v!==null);
    const data = JSON.stringify({format:'mapa-tjsp-escrevente-progresso', version:1, entries, practice});
    downloadLink.href = URL.createObjectURL(new Blob([data], {type:'application/json'}));
    downloadLink.hidden = false;
    $('backup-json').value = data;
    $('backup-fallback').hidden = false;
    exportStatus.textContent = 'Clique abaixo para baixar seu progresso.';
  } catch {
    exportStatus.textContent = 'Não foi possível salvar o backup do progresso.';
  }
});

exportDialog.addEventListener('close', () => {
  if (downloadLink.hasAttribute('href')) URL.revokeObjectURL(downloadLink.href);
  downloadLink.removeAttribute('href');
  $('pdf-menu').querySelector('summary').focus();
});

$('backup-restore').addEventListener('click', () => {
  $('pdf-menu').open = false;
  backupStatus.textContent = '';
  backupDialog.showModal();
});
backupDialog.addEventListener('close', () => $('pdf-menu').querySelector('summary').focus());

$('backup-file').addEventListener('change', async event => {
  const input = event.target;
  const file = input.files[0];
  if (!file) return;
  input.disabled = true;
  backupStatus.textContent = '';
  try {
    const backup = JSON.parse(await file.text());
    if (backup?.format !== 'mapa-tjsp-escrevente-progresso' || backup.version !== 1 ||
        !Array.isArray(backup.entries) || !backup.entries.every(entry =>
          Array.isArray(entry) && entry.length === 2 && typeof entry[0] === 'string' &&
          entry[0].length > 0 && (entry[1] === '0' || isComplete(entry[1])))) {
      throw new TypeError('Arquivo inválido');
    }
    const practice=backup.practice ?? [];
    if(!Array.isArray(practice) || !practice.every(entry=>Array.isArray(entry) && entry.length===2 &&
        practiceKeys.includes(entry[0]) && typeof entry[1]==='string')) throw new TypeError('Treinos inválidos');
    // An older backup may only contain the parent. Replace stale child overrides too.
    const restored=new Map(backup.entries);
    for(const item of allItems){
      if(!restored.has(item.id))continue;
      for(const part of studyParts(item)){
        if(!restored.has(part.id))restored.set(part.id,restored.get(item.id));
      }
    }
    const changes=Array.from(restored).map(([id,value])=>[progressPrefix+id,value])
      .concat(practice.map(([key,value])=>[prefix+'pratica:'+key,value]));
    const before = new Map();
    try {
      for (const [key, value] of changes) {
        if (!before.has(key)) before.set(key, localStorage.getItem(key));
        localStorage.setItem(key, value);
      }
    } catch (error) {
      for (const [key, value] of before) {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
      }
      throw error;
    }
    restoreProgress();
    renderStats();
    renderGroups();
    backupStatus.textContent = 'Progresso restaurado. ' + totalDone(allItems) + ' pontos concluídos na grade atual.';
  } catch (error) {
    backupStatus.textContent = error instanceof SyntaxError || error instanceof TypeError
      ? 'Escolha um arquivo JSON exportado pelo Mapa de Estudos.'
      : 'O navegador não conseguiu restaurar o progresso.';
  } finally {
    input.value = '';
    input.disabled = false;
  }
});

window.addEventListener('storage',e=>{
  if (e.key !== null && !['p:','pratica:'].some(part=>e.key.startsWith(prefix+part))) return;
  restoreProgress();
  renderStats();renderGroups();
  if (!$('performance').hidden) drawCharts();

});
render();

function installEdition(edition) {
  const oldPdf=activePdf;
  activeYear=edition.year;
  activePdf=URL.createObjectURL(edition.pdf);
  subjects=edition.subjects.map(s=>({...s,items:s.groups.flatMap(g=>g.items)}));
  if (!subjects.some(s=>s.id===redacao.id)) subjects.push(redacao);
  allItems=subjects.flatMap(s=>s.items);
  $('current-pdf').href=activePdf;
  $('exam-year').textContent='TJSP · Edital '+(edition.number ? edition.number+'/' : '')+edition.year;
  $('retificacao-pdf').hidden=edition.year!==2026 || edition.number!=='02';
  document.title='Mapa de Estudos · TJSP '+edition.year;
  expanded.clear();
  filter='all'; search='';
  restoreProgress();
  render();
  if (!$('performance').hidden) drawCharts();
  if (oldPdf.startsWith('blob:')) URL.revokeObjectURL(oldPdf);
}

function localDay(date) {
  return [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
}
function isComplete(value) {
  return value === '1' || /^1@\d{4}-\d{2}-\d{2}$/.test(value);
}
function reportRange(date, period) {
  const start = new Date(date);
  const end = new Date(date);
  if (period === 'semanal') {
    start.setDate(date.getDate() - (date.getDay()+6)%7);
    end.setTime(start.getTime());
    end.setDate(start.getDate()+6);
  } else if (period === 'mensal') {
    start.setDate(1);
    end.setMonth(date.getMonth()+1,0);
  } else {
    // Exclude the matching boundary three months ago, include today.
    start.setMonth(date.getMonth()-2,0);
    const lastDay = start.getDate();
    start.setDate(Math.min(date.getDate(),lastDay)+1);
  }
  return [localDay(start),localDay(end)];
}
$('summary-open').onclick = () => {
  $('summary-status').textContent = '';
  $('summary-download').hidden = true;
  $('study-report').showModal();
};
$('summary-period').onclick = event => {
  const period = event.target.closest('button')?.value;
  if (!period) return;
  const [start,end] = reportRange(new Date(),period);
  const display = day => day.split('-').reverse().join('/');
  const lines = ['Relatório para revisão espaçada', 'Mapa de Estudos TJSP '+activeYear+' — Relatório '+period, display(start)+' a '+display(end)];
  let count = 0;
  for (const subject of subjects) {
    const rows = [];
    for (const group of subject.groups) {
      for (const original of group.items) {
        const parts=studyParts(original);
        for(const item of parts.length ? parts.map(part=>({...part,ref:original.ref,text:original.text+' — '+part.text})) : [original]){
          const value = read('p:'+item.id) ?? progressValue(original);
          const day = value?.slice(2);
          if (isComplete(value) && day >= start && day <= end) {
            const guide = subject.refs?.[item.ref];
            rows.push({day, group, item, guide});
          }
        }
      }
    }
    if (rows.length) lines.push('', subject.name);
    let previousDay, previousGroup;
    for (const {day, group, item, guide} of rows.sort((a,b)=>a.day.localeCompare(b.day))) {
      if (day !== previousDay) {
        lines.push(display(day));
        previousDay = day;
        previousGroup = null;
      }
      if (group !== previousGroup) lines.push('  '+group.title);
      previousGroup = group;
      lines.push('    • '+item.text);
      for(const field of item.fields || []){
        const value=read('pratica:'+item.id+'-'+field);
        if(value){
          const isTime=field.startsWith('tempo');
          const label=isTime?practiceLabels[field].replace(' (minutos)',''):practiceLabels[field];
          lines.push('      '+label+': '+(isTime?formatDuration(metric(item,field)):value));
        }
      }
      if (guide?.url) lines.push('      Referência no edital: '+guide.url);
    }
    count += rows.length;
  }
  const link = $('summary-download');
  if (link.hasAttribute('href')) URL.revokeObjectURL(link.href);
  $('summary-status').textContent = count ? count+' ponto(s) no relatório.' : 'Nenhum ponto com data de estudo nesse período.';
  if (!count) return;
  link.href = URL.createObjectURL(new Blob(['\uFEFF'+lines.join('\r\n')],{type:'text/plain;charset=utf-8'}));
  link.download = 'relatorio-revisao-espacada-'+period+'-'+start+'.txt';
  link.click();
};

function averageRecorded(series){
  const values=series.filter(value=>value!==null);
  return values.length?sumMetric(values)/values.length:null;
}
function completeSum(values){
  return values.every(value=>value!==null)?sumMetric(values):null;
}
function performanceData(groups){
  const exams=groups.map(({title,items:[,objective]})=>({title,...examResult(objective)}))
    .filter(e=>e.hits.some(v=>v!==null)||e.times.some(v=>v!==null)||e.essayScore!==null||e.essayTime!==null);
  return {
    exams,
    objectiveScore:averageRecorded(exams.map(e=>e.objectiveScore)),
    totalTime:averageRecorded(exams.map(e=>e.totalTime)),
    subjects:[...disciplines,'Redação'].map((name,i)=>{
      const essay=i===disciplines.length;
      return {name,limit:essay?EXAM.essayMax:limits[i],score:averageRecorded(exams.map(e=>essay?e.essayScore:e.hits[i])),
        time:averageRecorded(exams.map(e=>essay?e.essayTime:e.times[i]))};
    })
  };
}
function chartRow(label,score,limit,time){
  const width=100*(score??0)/limit;
  const band=width<50?" low":width>70?" high":"";
  return '<tr><th scope="row">'+label+'</th><td><b>'+fmt(score,2)+' / '+limit+'</b>'+
    '<span class="perf-track'+band+'" aria-hidden="true"><i style="width:'+width+'%"></i></span></td>'+
    '<td>'+formatDuration(time)+'</td></tr>';
}
function performanceTable(label,rows){
  return '<table class="perf-table" aria-label="'+label+'"><thead><tr><th scope="col">'+label+
    '</th><th scope="col">Média</th><th scope="col">Tempo médio</th></tr></thead><tbody>'+rows+'</tbody></table>';
}
function studyCompletionRecords(){
  const records=new Map();
  function record(id,value,subject){
    if(!isComplete(value))return;
    records.set(id,{id,day:value==='1'?null:value.slice(2),subject:subject.name});
  }
  function parentRecord(item,subject){
    const value=read('p:'+item.id);
    if(value!==null)record(item.id,value,subject);
    else if(item.previousId)record(item.previousId,read('p:'+item.previousId),subject);
  }
  for(const subject of subjects)for(const group of subject.groups)for(const item of group.items){
    const parts=studyParts(item);
    if(parts.length){
      const rows=parts.map(part=>[part.id,read('p:'+part.id)]);
      for(const [id,value] of rows)record(id,value,subject);
      // An inherited parent completion without independent leaf marks is counted once.
      if(rows.some(([,value])=>value===null))parentRecord(item,subject);
    }else parentRecord(item,subject);
  }
  return [...records.values()];
}

function drawCharts(){
  const data=performanceData(practiceGroups);
  const overall=chartRow('Média da objetiva',data.objectiveScore,10,data.totalTime)+
    data.exams.map(e=>chartRow(e.title,e.objectiveScore,10,e.totalTime)).join('');
  const subjects=data.subjects.map(s=>chartRow(s.name,s.score,s.limit,s.time)).join('');
  $('charts').innerHTML='<div class="perf-heading"><p class="perf-count">Simulados considerados <strong>'+data.exams.length+'</strong></p>'+
    '</div><div id="study-activity"></div><section><h3>Por simulado</h3>'+
    performanceTable('Prova',overall)+'</section><section><h3>Por matéria</h3>'+
    performanceTable('Matéria',subjects)+'</section><p class="perf-caption">A nota e o tempo médios usam os registros disponíveis. Para calcular a nota, informe os acertos de todos os blocos. Para calcular o tempo total, informe os tempos da objetiva e da redação. Notas são exibidas com até duas casas decimais.</p>';
  renderStudyActivity($('study-activity'),studyCompletionRecords());
}

$('performance-open').onclick=()=>{
  $('checklist').hidden=true;
  $('performance').hidden=false;
  const previous=$('side-list').querySelector('[aria-current]');
  previous?.classList.remove('active');
  previous?.removeAttribute('aria-current');
  $('performance-open').setAttribute('aria-current','true');
  drawCharts();
  if (compactSubjects.matches) closeCompactSubjects();
  $('performance-title').focus();
};

