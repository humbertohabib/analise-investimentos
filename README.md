# MVP de Automacao e Analise de Investimentos

Aplicacao web em Node.js, pronta para deploy no Render, focada em monitoramento automatizado do mercado financeiro do Brasil e dos Estados Unidos. O sistema coleta dados publicos, organiza tudo em memoria e entrega uma camada de analise com dashboard, indicadores e insights taticos para apoio a decisao.

## O que o MVP entrega

- Coleta automatizada de ativos do Brasil e dos Estados Unidos via Yahoo Finance.
- Coleta de indicadores macroeconomicos via API publica do Banco Central do Brasil.
- Coleta de noticias financeiras via feeds RSS publicos.
- Processamento em memoria, sem necessidade de banco externo nesta fase.
- Analise tecnica com medias moveis, RSI e volatilidade anualizada.
- Sinais basicos de analise fundamentalista com P/L, dividend yield e market cap quando disponiveis.
- Analise simples de sentimento em manchetes.
- Dashboard responsivo em pt-BR com visualizacao consolidada.
- Endpoint de atualizacao manual e atualizacao automatica a cada 15 minutos.
- Estrutura simples e escalavel para evoluir depois para banco persistente, filas e jobs.

## Stack

- Node.js 20+
- Servidor HTTP nativo
- `fetch` nativo do Node
- Chart.js via CDN no frontend
- Armazenamento em memoria

## Estrutura

```text
src/
  config/assets.js
  services/analysisService.js
  services/marketDataService.js
  store/memoryStore.js
  views/dashboard.js
  server.js
public/
  app.js
  styles.css
render.yaml
```

## Como rodar localmente

```bash
npm install
npm start
```

Aplicacao disponivel em `http://localhost:3000`.

## Variaveis e deploy

Nenhuma variavel obrigatoria e necessaria para o MVP atual.

### Render

O repositorio ja inclui `render.yaml`. Para publicar no Render:

1. Crie um novo Web Service conectado ao repositorio.
2. O Render deve detectar automaticamente:
   - Build Command: `npm install`
   - Start Command: `npm start`
3. Defina a versao Node 20+ no ambiente, se desejar fixar via painel.

## Endpoints

- `GET /` dashboard principal
- `GET /health` healthcheck
- `GET /api/overview` snapshot consolidado
- `POST /api/refresh` forca uma nova coleta

## Fontes publicas usadas

- Yahoo Finance
- Banco Central do Brasil - SGS
- Google News RSS

## Proximos passos sugeridos

- Persistencia com Postgres ou Redis
- Filas para coleta assincrona
- Cadastro de carteira do usuario
- Alertas por e-mail ou WhatsApp
- Backtests e ranking por fator
- Camada de autenticacao e historico de decisoes
