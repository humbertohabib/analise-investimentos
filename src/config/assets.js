export const trackedAssets = [
  {
    symbol: "PETR4.SA",
    name: "Petrobras PN",
    market: "Brasil",
    type: "Acao"
  },
  {
    symbol: "VALE3.SA",
    name: "Vale ON",
    market: "Brasil",
    type: "Acao"
  },
  {
    symbol: "ITUB4.SA",
    name: "Itau Unibanco PN",
    market: "Brasil",
    type: "Acao"
  },
  {
    symbol: "^BVSP",
    name: "Ibovespa",
    market: "Brasil",
    type: "Indice"
  },
  {
    symbol: "AAPL",
    name: "Apple",
    market: "Estados Unidos",
    type: "Acao"
  },
  {
    symbol: "MSFT",
    name: "Microsoft",
    market: "Estados Unidos",
    type: "Acao"
  },
  {
    symbol: "NVDA",
    name: "NVIDIA",
    market: "Estados Unidos",
    type: "Acao"
  },
  {
    symbol: "^GSPC",
    name: "S&P 500",
    market: "Estados Unidos",
    type: "Indice"
  }
];

export const macroIndicators = [
  {
    id: "selic",
    name: "Taxa Selic",
    source: "Banco Central do Brasil",
    code: 432,
    unit: "% a.a."
  },
  {
    id: "ipca",
    name: "IPCA",
    source: "Banco Central do Brasil",
    code: 433,
    unit: "%"
  },
  {
    id: "cambio",
    name: "Dolar comercial",
    source: "Banco Central do Brasil",
    code: 1,
    unit: "BRL"
  }
];

export const newsFeeds = [
  {
    id: "brasil",
    label: "Brasil",
    url: "https://news.google.com/rss/search?q=mercado+financeiro+brasil&hl=pt-BR&gl=BR&ceid=BR:pt-419"
  },
  {
    id: "usa",
    label: "Estados Unidos",
    url: "https://news.google.com/rss/search?q=stock+market+united+states&hl=en-US&gl=US&ceid=US:en"
  }
];
