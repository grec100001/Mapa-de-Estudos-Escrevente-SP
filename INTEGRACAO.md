# Integração — Mapa do Escrevente TJSP e Studia Cards

O Mapa de Estudos do Escrevente e o Studia Cards são aplicações independentes, de código aberto, que podem ser utilizadas localmente sem login. A integração permite criar cartões de revisão vinculados ao conteúdo programático do TJSP.

## Criar e revisar cartões

1. No mapa, abra uma matéria e localize o tópico ou subassunto desejado.
2. Clique em **+ Card**. O Studia Cards abre em uma nova aba, no formulário de criação, com o assunto e a origem **Mapa TJSP** identificados.
3. Escolha o baralho, preencha a frente e o verso (ou use os recursos de criação/importação do Studia) e salve.
4. Na criação vinculada, o link **Revisar assunto** mostra os cartões associados àquele tópico e aos seus subassuntos, respeitando o agendamento de revisão.

O botão aparece nos pontos e nas subdivisões do conteúdo programático, não nos formulários de registro de simulados e redações. Clicar em **+ Card** não marca nem desmarca um tópico. Criar um cartão não altera automaticamente o progresso do mapa.

## Como funciona a vinculação

O arquivo `studia-link.js` constrói o endereço do Studia Cards com o identificador e a descrição do tópico. Por compatibilidade com a integração já existente do AFN, são utilizados os parâmetros `afn` e `tema`.

Os IDs do Escrevente começam com o namespace `tjsp~`. Um exemplo de ID pai é `tjsp~matematica-equacoes`, e um exemplo de subassunto é `tjsp~matematica-equacoes~primeiro-grau`. O Studia armazena a associação na propriedade `afnTopic` do cartão. O nome dessa propriedade é histórico: ela não determina que o cartão pertença ao AFN.

Assim, cartões do Escrevente e do QOAM-AFN não são misturados na revisão por assunto, mesmo que seus tópicos tenham nomes semelhantes. Os links carregam apenas o identificador e a descrição do assunto, não o progresso do usuário.

O código inclui limites compatíveis com o Studia para identificadores e descrições longas. Preserve os IDs de tópicos ao atualizar o edital para conservar as associações. Alterações de IDs podem exigir uma migração planejada.

## Conta, sincronização e backup

Não é necessário entrar com Google para criar cartões localmente. A abertura do Studia por link depende de o aplicativo estar acessível.

- O mapa guarda marcações, treinos e progresso; o Studia guarda cartões, baralhos, observações e revisões.
- Os aplicativos possuem sessões, dados e backups próprios. O login não transfere automaticamente o progresso entre as duas aplicações.
- Faça backup em ambos antes de migrar a outro navegador, alterar a conta ou restaurar registros. O backup do mapa não inclui cartões do Studia.
- Para ativar sincronização na nuvem em uma instalação própria, use um projeto Supabase autorizado, com autenticação e políticas RLS configuradas para isolar cada usuário e aplicativo. Consulte a [documentação do mapa](DOCUMENTACAO.md#5-dados-backup-e-segurança) e as instruções do Studia.
- Não utilize chaves privadas ou credenciais de servidor no JavaScript público. Teste a troca de contas em perfis distintos do navegador.

## Adaptar a integração para outro edital ou concurso

Reutilize o arquivo de integração, configure a URL do seu Studia e substitua o namespace `tjsp~` por um identificador exclusivo do novo mapa. Preserve a hierarquia de IDs pai/filho separada por `~`, utilize parâmetros codificados e ajuste no Studia a legenda que identifica a origem. Atualize as versões do HTML e do cache do PWA ao alterar o script.

Antes de publicar, teste a criação de cartões de assuntos com nomes iguais em mapas distintos, a revisão dos subassuntos, a persistência no baralho correto e o funcionamento de links com caracteres especiais.

**[Abrir Studia Cards](https://grec100001.github.io/Studia-Cards-app/)** · [Documentação do mapa](DOCUMENTACAO.md)
