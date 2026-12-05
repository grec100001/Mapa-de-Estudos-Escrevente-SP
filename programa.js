'use strict';

const EXAM = {
  name: 'Escrevente Técnico Judiciário',
  edition: 'TJSP · Edital 02/2026',
  pdf: './edital-tjsp-02-2026.pdf',
  disciplines: ['Língua Portuguesa', 'Conhecimentos em Direito', 'Atualidades', 'Matemática', 'Informática', 'Raciocínio Lógico'],
  limits: [16, 30, 4, 4, 9, 7],
  duration: 300,
  essayMax: 40,
  essayCutoff: 24,
  essayReservedCutoff: 19.2
};

const subjectKey = value => value.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function parseTJSP(lines) {
  const clean = text => text.normalize('NFC').replace(/\u00ad/g, '').replace(/\s+/g, ' ').trim();
  const title = lines.findIndex(({text}) => /^conteúdo programático$/i.test(clean(text)));
  const identity = subjectKey(lines.slice(0, 35).map(line => line.text).join(' '));
  if (title < 0 || !identity.includes('escrevente-tecnico-judiciario') ||
      !identity.includes('tribunal-de-justica-do-estado-de-sao-paulo')) {
    throw new Error('Selecione um edital de abertura do TJSP para Escrevente Técnico Judiciário com o conteúdo programático em texto.');
  }
  const groups = [
    ['portugues','Língua Portuguesa','book','Bloco I',/^BLOCO I\s*:\s*Língua Portuguesa$/i],
    ['direito','Conhecimentos em Direito','scale','Bloco II',/^BLOCO II\s*:\s*Conhecimentos em Direito$/i],
    ['atualidades','Atualidades','globe','Bloco III',/^Atualidades$/i],
    ['matematica','Matemática','math','Bloco III',/^Matemática$/i],
    ['informatica','Informática','layers','Bloco III',/^Informática$/i],
    ['raciocinio','Raciocínio Lógico','math','Bloco III',/^Raciocínio Lógico$/i]
  ];
  const numbered = text => text.split(/(?:^|\s)\d+(?:\.\d+)?\.\s+(?=[\p{L}])/u).map(clean).filter(Boolean);
  const heading = groups.map((entry, index) => lines.findIndex(({text}, i) =>
    i > title && entry[4].test(clean(text)) && /^0*\d+\s+questões\s*:/i.test(clean(lines[i+1]?.text || ''))));
  if (heading.some((index, i) => index < 0 || (i > 0 && index <= heading[i-1]))) {
    throw new Error('O edital apresenta uma estrutura de matérias diferente. Confira o anexo antes de substituir a grade.');
  }

  const subjects = groups.map(([id, name, icon, scope], index) => {
    const start = heading[index];
    const end = heading[index+1] ?? lines.length;
    const count = Number(clean(lines[start+1].text).match(/^\d+/)[0]);
    if (count !== EXAM.limits[index]) {
      throw new Error('O edital altera a quantidade de questões de '+name+' (pág. '+lines[start].page+'). A grade precisa de conferência antes de ser aplicada.');
    }
    const body = lines.slice(start+2,end).filter(({text}) =>
      !/^(?:\d+|PODER JUDICIÁRIO|P O D E R J U D I C I Á R I O|TRIBUNAL DE JUSTIÇA DO ESTADO DE SÃO PAULO|BLOCO III\s*:\s*Conhecimentos Gerais)$/i.test(clean(text)));
    const text = clean(body.map(row=>row.text).join(' '));
    const pages = lines[start].page===body.at(-1)?.page ? String(lines[start].page) : lines[start].page+'–'+body.at(-1)?.page;

    let sections = [[name, numbered(text)]];
    if (id === 'direito') {
      const parts = text.split(/(?:^|\s)[1-6]\.\s+(DIREITO PENAL|DIREITO PROCESSUAL PENAL|DIREITO PROCESSUAL CIVIL|DIREITO CONSTITUCIONAL|DIREITO ADMINISTRATIVO|LEGISLAÇÃO INTERNA)\s*:?\s*/i);
      if (parts.length !== 13) throw new Error('As divisões de Direito no edital precisam de conferência (pág. '+pages+').');
      sections = Array.from({length:6}, (_,i)=>{
        const label=parts[i*2+1].toLocaleLowerCase('pt-BR').replace(/(^|\s)(?!da\b)(\p{L})/gu,(_,space,letter)=>space+letter.toUpperCase());
        let items=numbered(parts[i*2+2]);
        if (i===1) items=items.flatMap(value=>value.split(/\s+e (?=Lei n)/i));
        if (i===3) {
          const chapter=parts[i*2+2].match(/Título II\s*[–-]\s*Capítulos\s*([IVX, e]+);\s*e Título III\s*[–-]\s*Capítulo\s*([IVX]+)\s+com Seções\s*([IVX]+)\s+e\s+([IVX]+);\s*e também o artigo\s*(\d+)/i);
          if (chapter) items=[
            ...chapter[1].match(/[IVX]+/g).map(n=>'Constituição Federal · Título II · Capítulo '+n),
            ...chapter.slice(3,5).map(n=>'Constituição Federal · Título III · Capítulo '+chapter[2]+' · Seção '+n),
            'Constituição Federal · Artigo '+chapter[5]
          ];
        }
        if (i===5) items=items.flatMap(value=>{
          if (!/^Normas da Corregedoria/i.test(value)) return [value];
          const link=value.match(/<https:\/\/[^>]+>/)?.[0] || '';
          return value.split(/(?=Tomo\s+[IVX]+\s*[–-]\s*Capítulo)/i).slice(1).map(chapter=>
            'Normas da Corregedoria Geral da Justiça · '+chapter.replace(/\s*Disponível em:.*$/i,'').replace(/;$/,'').trim()+' '+link);
        });
        return [label,items];
      });
    }
    if (id === 'informatica') {
      const parts=text.split(/(MS-Windows 10 ou superior|MS-Word|MS-Excel|Correio Eletrônico|Internet|MS Teams|OneDrive)\s*:\s*/i);
      if (parts.length!==15) throw new Error('Os subtópicos de Informática no edital precisam de conferência (pág. '+pages+').');
      sections=Array.from({length:7},(_,i)=>[parts[i*2+1],[parts[i*2+1]+' · '+parts[i*2+2].trim()]]);
    }
    if (id === 'raciocinio') sections=[[name,text.split(/(?<=\.)\s+(?=Identificação|As questões)/i)]];
    if (sections.some(([,items])=>!items.length || items.some(item=>!item.trim()))) {
      throw new Error('O edital contém matéria sem tópicos reconhecidos (pág. '+pages+').');
    }

    const refs=[];
    const groups=sections.map(([label,items],i)=>({
      id:id+'-'+i, title:label,
      items:items.map(raw=>{
        const url=raw.match(/<\s*(https:\/\/[^>]+)>/)?.[1].replace(/\s/g,'');
        const text=raw.replace(/\s*(?:Disponível em:\s*)?<\s*https:\/\/[^>]+>/gi,'').replace(/\s+e$/,'').trim();
        let ref;
        if(id==='direito'||(id==='atualidades'&&/Lei n/i.test(text))){
          ref=refs.length;
          refs.push({text,url});
        }
        return {id:id+'-'+subjectKey(text),text,ref};
      })
    }));
    return {id,name,icon,scope,pages,groups,refs};
  });
  return subjects;
}
