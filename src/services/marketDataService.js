import { macroIndicators, newsFeeds, trackedAssets } from "../config/assets.js";
import { analyzeAsset, analyzeNews, buildDecisionSummary } from "./analysisService.js";

function toNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function buildFallbackHistory(basePrice, seed = 1) {
  const history = [];
  const now = new Date();

  for (let index = 90; index >= 0; index -= 1) {
    const date = new Date(now);
    date.setDate(now.getDate() - index);
    const wave = Math.sin((index + seed) / 6) * basePrice * 0.015;
    const noise = ((seed * 13 + index) % 7) * basePrice * 0.0025;
    const directional = (90 - index) * basePrice * 0.0008;
    const close = Number((basePrice + directional + wave - noise).toFixed(2));

    history.push({
      date: date.toISOString(),
      close
    });
  }

  return history;
}

function buildFallbackNews(feed, error) {
  return [
    {
      source: feed.label,
      title: `Modo demonstracao ativo para noticias de ${feed.label}`,
      link: "",
      pubDate: new Date().toISOString(),
      description: `Fonte publica indisponivel no momento. Ultimo erro: ${error.message}`
    },
    {
      source: feed.label,
      title: `Monitoramento de ${feed.label} continua habilitado`,
      link: "",
      pubDate: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
      description: "O sistema preserva a experiencia do dashboard com dados sinteticos enquanto aguarda a reconexao."
    }
  ];
}

function buildFallbackMacroIndicator(indicator) {
  const fallbackValues = {
    selic: 10.5,
    ipca: 0.38,
    cambio: 5.12
  };

  return {
    ...indicator,
    value: fallbackValues[indicator.id] ?? null,
    date: new Intl.DateTimeFormat("pt-BR").format(new Date())
  };
}

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: {
      "user-agent": "Mozilla/5.0 Codex Analise Investimentos"
    }
  });

  if (!response.ok) {
    throw new Error(`Falha ao buscar ${url}: ${response.status}`);
  }

  return response.json();
}

async function fetchText(url) {
  const response = await fetch(url, {
    headers: {
      "user-agent": "Mozilla/5.0 Codex Analise Investimentos"
    }
  });

  if (!response.ok) {
    throw new Error(`Falha ao buscar ${url}: ${response.status}`);
  }

  return response.text();
}

async function fetchYahooChart(symbol) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=6mo&includePrePost=false`;
  const payload = await fetchJson(url);
  const result = payload.chart?.result?.[0];
  const quote = result?.indicators?.quote?.[0];

  if (!result || !quote) {
    throw new Error(`Serie historica indisponivel para ${symbol}`);
  }

  const timestamps = result.timestamp ?? [];
  const closes = quote.close ?? [];
  const history = timestamps
    .map((timestamp, index) => ({
      date: new Date(timestamp * 1000).toISOString(),
      close: toNumber(closes[index])
    }))
    .filter((point) => point.close !== null);

  const latestClose = history.at(-1)?.close ?? null;
  const previousClose = history.at(-2)?.close ?? null;

  return {
    currency: result.meta?.currency ?? "USD",
    exchangeName: result.meta?.exchangeName ?? "",
    marketPrice: latestClose,
    previousClose,
    history
  };
}

async function fetchYahooFundamentals(symbol) {
  const url = `https://query1.finance.yahoo.com/v10/finance/quoteSummary/${encodeURIComponent(symbol)}?modules=price,summaryDetail,defaultKeyStatistics,financialData`;
  const payload = await fetchJson(url);
  const result = payload.quoteSummary?.result?.[0];
  if (!result) {
    return {};
  }

  return {
    marketCap: toNumber(result.price?.marketCap?.raw),
    trailingPE: toNumber(result.summaryDetail?.trailingPE?.raw),
    forwardPE: toNumber(result.summaryDetail?.forwardPE?.raw),
    dividendYield: toNumber(result.summaryDetail?.dividendYield?.raw),
    recommendationMean: toNumber(result.financialData?.recommendationMean?.raw),
    targetMedianPrice: toNumber(result.financialData?.targetMedianPrice?.raw),
    beta: toNumber(result.summaryDetail?.beta?.raw)
  };
}

async function fetchAsset(assetConfig) {
  try {
    const [chart, fundamentals] = await Promise.all([
      fetchYahooChart(assetConfig.symbol),
      fetchYahooFundamentals(assetConfig.symbol).catch(() => ({}))
    ]);

    const price = chart.marketPrice;
    const changePercent =
      price && chart.previousClose ? ((price - chart.previousClose) / chart.previousClose) * 100 : null;

    return analyzeAsset({
      ...assetConfig,
      currency: chart.currency,
      exchangeName: chart.exchangeName,
      price,
      changePercent,
      history: chart.history,
      fundamentals
    });
  } catch (error) {
    const isBrazil = assetConfig.symbol.endsWith(".SA") || assetConfig.symbol === "^BVSP";
    const basePrice = (isBrazil ? 100 : 180) + assetConfig.symbol.length * 3;

    return analyzeAsset({
      ...assetConfig,
      error: error.message,
      currency: isBrazil ? "BRL" : "USD",
      exchangeName: "fallback",
      price: basePrice,
      changePercent: assetConfig.symbol.length % 2 === 0 ? 1.35 : -0.82,
      history: buildFallbackHistory(basePrice, assetConfig.symbol.length),
      fundamentals: {},
      reasons: [error.message, "Fallback sintetico ativado para manter o painel operacional."]
    });
  }
}

async function fetchMacroIndicator(indicator) {
  const today = new Date();
  const start = new Date(today);
  start.setMonth(today.getMonth() - 3);
  const formatDate = (value) =>
    `${String(value.getDate()).padStart(2, "0")}/${String(value.getMonth() + 1).padStart(2, "0")}/${value.getFullYear()}`;
  const url = `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${indicator.code}/dados?formato=json&dataInicial=${formatDate(start)}&dataFinal=${formatDate(today)}`;

  try {
    const payload = await fetchJson(url);
    const latest = payload.at(-1);
    return {
      ...indicator,
      value: latest ? Number(String(latest.valor).replace(",", ".")) : null,
      date: latest?.data ?? null
    };
  } catch (error) {
    return {
      ...buildFallbackMacroIndicator(indicator),
      error: error.message
    };
  }
}

function decodeXml(value) {
  return value
    .replace(/<!\[CDATA\[(.*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"');
}

async function fetchNewsFeed(feed) {
  try {
    const xml = await fetchText(feed.url);
    const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 6).map((match) => {
      const block = match[1];
      const field = (tag) => decodeXml(block.match(new RegExp(`<${tag}>([\\s\\S]*?)<\\/${tag}>`))?.[1]?.trim() ?? "");

      return {
        source: feed.label,
        title: field("title"),
        link: field("link"),
        pubDate: field("pubDate"),
        description: field("description")
      };
    });

    return items;
  } catch (error) {
    return buildFallbackNews(feed, error);
  }
}

export async function buildMarketSnapshot() {
  const [assets, macro, news] = await Promise.all([
    Promise.all(trackedAssets.map(fetchAsset)),
    Promise.all(macroIndicators.map(fetchMacroIndicator)),
    Promise.all(newsFeeds.map(fetchNewsFeed))
  ]);

  const flattenedNews = news.flat().sort((left, right) => new Date(right.pubDate) - new Date(left.pubDate));
  const sentiment = analyzeNews(flattenedNews);
  const decision = buildDecisionSummary(assets, macro, sentiment);

  return {
    generatedAt: new Date().toISOString(),
    assets,
    macro,
    sentiment,
    decision
  };
}
