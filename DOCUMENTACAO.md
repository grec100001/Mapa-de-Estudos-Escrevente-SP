# Documentação do Mapa de Estudos

## 1. Objetivo

O Mapa de Estudos é uma aplicação de código aberto voltada ao planejamento e acompanhamento de estudos para concursos públicos. O usuário pode transformar o conteúdo programático em uma lista de matérias, tópicos e subassuntos, acompanhar o progresso e registrar seu desempenho.

Este repositório contém uma adaptação para Escrevente Técnico Judiciário do TJSP. A base pode ser reaproveitada para outros cargos, bancas e concursos. A licença MIT permite utilizar e modificar o código, desde que o aviso de licença seja preservado. O aplicativo não é uma publicação oficial do tribunal.

## 2. Como usar

| Área | O que fazer |
| --- | --- |
| Matérias | Abra uma matéria, expanda os grupos, marque os tópicos e subassuntos concluídos. Use a busca e os filtros. |
| Studia Cards | Use **+ Card** nos tópicos e subassuntos para criar flashcards vinculados. Consulte [INTEGRACAO.md](INTEGRACAO.md). |
| Análise de Desempenho | Consulte o calendário de frequência, a curva semanal e as médias. Registre acertos, notas e tempos na área Simulado / Redação. |
| Relatório | Escolha o período semanal, mensal ou trimestral e baixe os tópicos em TXT. |
| Estudar com IA | Abre uma ferramenta externa (NotebookLM). O mapa não gera respostas de IA automaticamente. |
| Opções | Consulte os PDFs do edital e da retificação, atualize um edital compatível, exporte ou restaure o progresso, instale o PWA ou faça um reset seletivo. |
| Login | Opcional. Entre com Google para sincronizar marcações e registros de treino. Consulte o status no cabeçalho para conferir pendências e comparar versões. |

### Frequência de estudo

O calendário apresenta 16 semanas, de segunda-feira a domingo, incluindo a semana atual. Cada quadrado representa um dia. A curva mostra o total semanal de pontos concluídos, calculado **a partir dos mesmos dados do calendário**. Passe o mouse, toque ou use o teclado nos pontos da curva para consultar o período e a quantidade.

- Média semanal: total de pontos dividido por 16.
- Nesta semana: total acumulado na semana atual, que ainda pode estar incompleta.
- Dias ativos: quantidade de dias com pelo menos um ponto concluído.
- Melhor semana: maior total semanal no período.

A frequência é uma contagem de marcações datadas, não uma medida de horas de estudo, de sessões ou um histórico imutável. Marcações antigas sem data não são incluídas. Desmarcar um tópico ou resetar sua data pode alterar o gráfico. O gráfico não cria nem salva dados adicionais.

### Simulados desta versão (referência do edital)

A versão de referência é o edital de abertura 02/2026 (TJSP2607/VUNESP), com a retificação de novembro de 2026. As regras abaixo são as referências registradas para esta implementação. Confira o [edital de abertura](edital-tjsp-02-2026.pdf) e a [retificação](retificacao-tjsp-02-2026.pdf) antes de estudar ou adaptar a aplicação.

| Regra | Fonte |
| --- | --- |
| Objetiva com 70 itens de peso igual e redação em até 300 minutos no total | Capítulo IX, pág. 27 |
| Português (16), Direito (30), Atualidades (4), Matemática (4), Informática (9) e Raciocínio Lógico (7) | Anexo VIII, págs. 61–63 |
| Nota objetiva = 10 × acertos ÷ 70. Mínimo de 8/16 em Português, 15/30 em Direito e 35/70 no total | Capítulo X, pág. 34 |
| Redação eliminatória, de 0 a 40. Mínimo de 24 na lista geral e 19,2 nas listas reservadas indicadas no edital. A correção depende também da classificação na objetiva | Capítulo XI, págs. 34–36 |
| Critérios da redação incluem tema, estrutura e coerência, língua e coesão | Capítulo XI, págs. 36–37 |

O Capítulo X não prescreve arredondamento. O cálculo usa a proporção integral e a interface apresenta até duas casas decimais. O Anexo VIII não atribui quantidades individuais por ramo de Direito. As referências dentro das matérias reproduzem as normas indicadas no anexo.

## 3. Arquitetura

Aplicação estática construída em HTML, CSS e JavaScript, hospedável no GitHub Pages ou em qualquer servidor estático adequado. Não precisa de uma etapa de build.

| Arquivo | Responsabilidade |
| --- | --- |
| `index.html` | Estrutura, menus, diálogos, cabeçalho, referências a PDFs e scripts. |
| `estilo.css`, `glass.css`, `tema.js` | Layout responsivo, estilo visual Glass e paletas. |
| `grade-inicial.js` | Grade inicial: matérias, grupos, tópicos e referências. |
| `programa.js` | Configuração `EXAM` e parser específico do edital TJSP. |
| `painel.js` | Checklist, subassuntos, progresso, relatórios, simulados e backups. |
| `study-activity.js` | Cálculo das métricas, calendário e curva semanal. |
| `studia-link.js` | Links de criação de flashcards para o Studia Cards com namespace próprio do TJSP. |
| `edital.js`, `pdfjs/` | Extração de texto, validação e armazenamento local de editais importados. |
| `materiais.js` | Recursos e materiais complementares. |
| `reset-progress.js` | Reset seletivo, com confirmação. |
| `conta.js` | Login, persistência na nuvem e resolução de conflitos de sincronização. |
| `manifest.webmanifest`, `install-app.js`, `sw.js` | Instalação PWA, escopo e cache de arquivos públicos. |

## 4. Executar e publicar

Para uso local, execute `python -m http.server 8000` na pasta raiz e abra `http://localhost:8000`. Não abra o HTML diretamente com `file://`, pois algumas funções exigem um contexto HTTP.

Para publicação estática no GitHub Pages, use o branch e a pasta que contêm o `index.html`. O PWA exige HTTPS (ou localhost para desenvolvimento). O modo local funciona sem login. Para testar offline, carregue primeiro a aplicação online, aguarde a instalação do service worker e confirme que os arquivos essenciais foram preparados.

Os arquivos PDF públicos, materiais remotos e o módulo de extração PDF.js não integram necessariamente o cache offline do PWA. A sincronização, o login, links externos e atualizações requerem conexão.

## 5. Dados, backup e segurança

- `localStorage`: marcações e treinos ficam no navegador, usando o prefixo `mapa-tjsp-escrevente:v1:`. O formato de uma marcação concluída pode conter uma data (`1@AAAA-MM-DD`); o valor antigo `1` representa uma conclusão sem data.
- `IndexedDB`: armazena a edição importada e seu PDF.
- O JSON exportado pelo menu inclui as marcações (com as datas disponíveis) e registros de simulados e redações. Não inclui os PDFs importados nem substitui uma cópia dos materiais complementares. Os cartões e baralhos do Studia Cards são armazenados separadamente; exporte a coleção no próprio Studia.
- Resetar marcações também zera a frequência. Resetar somente frequência remove datas, preservando marcações. É possível resetar separadamente os simulados e redações. Faça backup antes de resetar.
- O modo local não é uma conta de usuário separada: as pessoas que compartilham o mesmo perfil de navegador podem acessar os dados salvos nele. Faça backups antes de trocar de conta, limpar dados ou restaurar uma cópia.
- O login usa Supabase Auth (Google, PKCE). A sincronização envia marcações e treinos, não o PDF importado. O aplicativo compara a revisão da cópia remota e pode pausar o envio em caso de conflito. Compare as versões antes de escolher enviar ou receber no aparelho.
- As cópias de progresso podem conter dados pessoais. Não envie arquivos de backup ao repositório ou a terceiros.

### Configurar a sincronização em uma instalação própria

O modo online depende de um projeto Supabase configurado com o provedor Google e URLs de redirecionamento próprias. O repositório não fornece um backend pronto para outros projetos.

1. Configure o endereço e a chave **publicável** do seu próprio projeto em `conta.js`; nunca use a chave `service_role`, segredos OAuth ou senhas no frontend.
2. Configure o Google no Supabase Auth e autorize as URLs de retorno do ambiente de desenvolvimento e da publicação.
3. A integração atual espera a tabela `estudos_afn`, com `owner` (ID do usuário), `app` (ID do aplicativo), `payload` (pares de chaves/valores em JSON) e `revision` (inteiro usado no controle de concorrência). Há uma cópia por usuário e aplicativo. A revisão inicial precisa ser compatível com o contrato de versão do cliente (ver `conta.js`).
4. Habilite Row Level Security (RLS) e restrinja as operações de leitura, inserção e atualização ao proprietário autenticado, validando também o identificador do aplicativo e a estrutura do conteúdo. Verifique as políticas com duas contas de teste distintas antes de disponibilizar o serviço.
5. Use identificadores de aplicativo e chaves de armazenamento próprios. Teste o login, o envio, o recebimento, a troca de conta e os conflitos com dados fictícios.

O código cliente não substitui políticas de autorização no servidor. Para operar a aplicação como serviço para terceiros, revise também privacidade, retenção, limites de armazenamento e termos de uso.

## 6. Adaptar para um novo edital ou concurso

A estrutura está organizada para reutilização. Entretanto, **a importação automática de PDFs não é universal**: o parser atual reconhece o cargo e a estrutura do TJSP e valida suas regras específicas.

1. **Copie ou faça um fork do projeto.** Preserve a licença e defina o nome do novo mapa.
2. **Substitua a grade:** revise `INITIAL_GRID` em `grade-inicial.js`. Mantenha IDs estáveis e únicos, pois são usados para recuperar marcações. Um modelo simplificado:

```js
const INITIAL_GRID = [
  {
    id: "matematica",
    name: "Matemática",
    icon: "math",
    scope: "Conhecimentos gerais",
    pages: "12",
    groups: [
      {
        id: "matematica-algebra",
        title: "Álgebra",
        items: [
          { id: "matematica-equacao-1-grau", text: "Equações do primeiro grau" },
          { id: "matematica-equacao-2-grau", text: "Equações do segundo grau" }
        ]
      }
    ]
  }
];
```

3. **Configure a prova:** ajuste `EXAM` em `programa.js` (nome, edição, PDF, matérias, quantidades, duração e redação). Revise também as fórmulas, critérios eliminatórios, notas máximas, textos explicativos e a quantidade de simulados em `painel.js` e `index.html`. Nem todas as regras são parametrizadas; não use automaticamente as regras do TJSP para outra banca.
4. **Organize os subassuntos:** adapte `studyGuide` em `painel.js` e os materiais em `materiais.js`, removendo referências que não pertencem ao novo concurso.
5. **Atualize os PDFs e o parser:** substitua arquivos e links do edital e da retificação. Adapte `parseTJSP` em `programa.js` e a validação em `edital.js` à estrutura e às regras do novo edital. Para PDF digitalizado, obtenha uma cópia com OCR antes da importação. Alternativamente, mantenha somente uma grade inicial revisada manualmente e desative a importação até que o novo parser esteja pronto.
6. **Separe os dados:** troque o prefixo local, o nome do IndexedDB, as chaves de tema e de boas-vindas, a identidade/namespace de autenticação, o identificador `app`, o caminho de retorno e o formato/nome de backup. Não misture backups de concursos diferentes. Se reutilizar a integração com Studia Cards, personalize o namespace dos tópicos conforme [INTEGRACAO.md](INTEGRACAO.md).
7. **Individualize a instalação PWA:** configure nome, ícones, `id`, `start_url` e `scope` do manifesto, o prefixo do cache do service worker e a lista de recursos estáticos. Em GitHub Pages, cada mapa no mesmo domínio precisa ter seu próprio caminho e identidade de instalação. Revise também a política de segurança (CSP) e os domínios autorizados.
8. **Valide e publique:** teste a lista, subassuntos, cálculos, frequência, relatórios, importação e rejeição de edital incompatível, backups, reset, temas, mobile, sincronização e uso offline. Confira as regras do edital oficial antes de divulgar.

### Atualização de edição do TJSP

O importador desta versão aceita editais completos, com texto selecionável e estrutura reconhecida. As marcações são associadas aos tópicos pelo texto/identificadores normalizados. Alterações de redação podem exigir revisão manual. Caso o importador detecte distribuição de questões ou regras incompatíveis, a edição em uso é preservada. Mantenha uma cópia do edital e do progresso antes de atualizar.

## 7. Testes de manutenção

Os testes de frequência e geometria da curva podem ser executados com Node.js:

```bash
node --test tests/*.test.cjs
```

Ao alterar arquivos estáticos usados offline, ajuste a versão/referência no HTML e a lista/versão do cache em `sw.js`. Confira que o aplicativo abre com conexão e depois offline sem armazenar respostas de autenticação ou dados da API no cache público.

## 8. Licenças

O código e a documentação deste projeto são distribuídos sob [MIT](LICENSE), mantendo o aviso de direitos autorais original. PDF.js segue a [Apache 2.0](pdfjs/LICENSE), e as fontes Roboto têm [licença própria](LICENCA-ROBOTO.txt). O conteúdo dos editais, marcas, documentos e materiais de terceiros não passa automaticamente a ser licenciado sob MIT. Verifique as condições de cada recurso antes de redistribuí-lo.
