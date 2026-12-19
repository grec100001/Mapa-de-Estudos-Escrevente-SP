# Mapa de Estudos — Escrevente TJSP

**Projeto de código aberto (open source)** para organizar os estudos de concursos públicos, acompanhar o conteúdo programático de um edital e visualizar a evolução do aprendizado.

Esta versão é dedicada ao cargo de Escrevente Técnico Judiciário do Tribunal de Justiça de São Paulo (TJSP), edital 02/2026. A estrutura do aplicativo pode ser reutilizada e adaptada para outros concursos, mediante configuração da grade, das regras de avaliação e do importador de editais.

**[Acessar o aplicativo](https://grec100001.github.io/Mapa-de-Estudos-Escrevente-SP/)** · [Documentação](DOCUMENTACAO.md) · [Integração com Studia Cards](INTEGRACAO.md) · [Licença MIT](LICENSE)

## Funcionalidades

- Checklist por matéria e subassunto, com busca, filtros e indicador de progresso.
- Criação de flashcards vinculados a tópicos e subassuntos no Studia Cards.
- Análise de Desempenho: registro de simulados e redações, notas, tempos e médias.
- Frequência de estudo: calendário diário e gráfico de evolução semanal das últimas 16 semanas, com dados calculados a partir das marcações de estudo.
- Relatórios em TXT com os pontos estudados por período (semana, mês ou três meses).
- Salvamento local, backup e restauração em JSON, além de reset seletivo do progresso.
- Login com Google e sincronização na nuvem, quando configurados.
- Instalação como aplicativo web (PWA), com uso offline após a preparação dos recursos locais.
- Interface responsiva e estilo Glass com temas claro e escuro.

## Executar localmente

Clone o repositório e sirva os arquivos estáticos com um servidor HTTP:

```bash
git clone https://github.com/grec100001/Mapa-de-Estudos-Escrevente-SP.git
cd Mapa-de-Estudos-Escrevente-SP
python -m http.server 8000
```

Abra [http://localhost:8000](http://localhost:8000). Não há etapa de compilação nem dependência de um backend para o modo local. Para disponibilizar login e sincronização em uma instalação própria, configure um projeto Supabase e os redirecionamentos autorizados.

## Adaptar para outro concurso

Use este repositório como base. A grade está em `grade-inicial.js`, as regras da prova e a extração de dados do edital em `programa.js` e `edital.js`. A [documentação](DOCUMENTACAO.md#6-adaptar-para-um-novo-edital-ou-concurso) detalha os pontos a alterar, as limitações do importador e como separar os dados de diferentes aplicações.

## Contribuições e licença

Sugestões, correções e novas adaptações podem ser propostas por meio de issues e pull requests.

O código e a documentação são disponibilizados sob a [licença MIT](LICENSE). As dependências e arquivos de terceiros mantêm suas respectivas licenças e condições de uso. Consulte sempre os editais e retificações oficiais: a aplicação é uma ferramenta independente de apoio ao estudo, não um sistema oficial do TJSP.
