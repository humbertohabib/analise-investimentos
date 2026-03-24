function average(values) {
  if (!values.length) {
    return 0;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function standardDeviation(values) {
  if (values.length < 2) {
    return 0;
  }

  const mean = average(values);
  const variance = average(values.map((value) => (value - mean) ** 2));
  return Math.sqrt(variance);
}

function computeRsi(closes, period = 14) {
  if (closes.length <= period) {
    return null;
  }

  let gains = 0;
  let losses = 0;

  for (let index = closes.length - period; index < closes.length; index += 1) {
    const delta = closes[index] - closes[index - 1];
    if (delta >= 0) {
      gains += delta;
    } else {
      losses += Math.abs(delta);
    }
  }

  if (losses === 0) {
    return 100;
  }

  const rs = gains / losses;
  return 100 - 100 / (1 + rs);
}

function classifyTrend(shortAverage, longAverage) {
  if (!shortAverage || !longAverage) {
    return "neutra";
  }

  if (shortAverage > longAverage * 1.01) {
    return "alta";
  }

  if (shortAverage < longAverage * 0.99) {
    return "baixa";
  }

  return "neutra";
}

export function analyzeAsset(asset) {
  const closes = asset.history.map((point) => point.close).filter(Boolean);
  const returns = closes.slice(1).map((price, index) => (price - closes[index]) / closes[index]);
  const sma7 = average(closes.slice(-7));
  const sma21 = average(closes.slice(-21));
  const volatility = standardDeviation(returns) * Math.sqrt(252) * 100;
  const rsi14 = computeRsi(closes);
  const trend = classifyTrend(sma7, sma21);
  const fundamentals = asset.fundamentals ?? {};

  let score = 50;
  if (trend === "alta") {
    score += 15;
  } else if (trend === "baixa") {
    score -= 15;
  }

  if (typeof rsi14 === "number") {
    if (rsi14 < 35) {
      score += 10;
    } else if (rsi14 > 70) {
      score -= 10;
    }
  }

  if (typeof fundamentals.trailingPE === "number" && fundamentals.trailingPE > 0) {
    if (fundamentals.trailingPE < 15) {
      score += 10;
    } else if (fundamentals.trailingPE > 30) {
      score -= 8;
    }
  }

  if (typeof fundamentals.dividendYield === "number" && fundamentals.dividendYield > 0.04) {
    score += 5;
  }

  if (volatility > 35) {
    score -= 8;
  } else if (volatility < 20) {
    score += 5;
  }

  score = Math.max(0, Math.min(100, score));

  let recommendation = "Manter";
  if (score >= 70) {
    recommendation = "Observar para compra";
  } else if (score <= 40) {
    recommendation = "Reduzir exposicao";
  }

  const reasons = [
    `Tendencia ${trend} pela comparacao entre medias curtas e longas`,
    typeof rsi14 === "number"
      ? `RSI em ${rsi14.toFixed(1)}`
      : "RSI indisponivel por falta de historico suficiente",
    `Volatilidade anualizada estimada em ${volatility.toFixed(2)}%`
  ];

  if (typeof fundamentals.trailingPE === "number") {
    reasons.push(`P/L aproximado em ${fundamentals.trailingPE.toFixed(2)}`);
  }

  if (typeof fundamentals.dividendYield === "number") {
    reasons.push(`Dividend yield aproximado em ${(fundamentals.dividendYield * 100).toFixed(2)}%`);
  }

  return {
    ...asset,
    indicators: {
      sma7,
      sma21,
      rsi14,
      volatility,
      trend
    },
    score,
    recommendation,
    reasons
  };
}

export function analyzeNews(newsItems) {
  const positiveTerms = [
    "alta",
    "recorde",
    "lucro",
    "crescimento",
    "otimismo",
    "supera",
    "ganhos",
    "beats",
    "growth",
    "surge",
    "rally"
  ];

  const negativeTerms = [
    "queda",
    "risco",
    "prejuizo",
    "crise",
    "recessao",
    "volatilidade",
    "fraude",
    "downgrade",
    "fall",
    "drop",
    "loss"
  ];

  const scoredItems = newsItems.map((item) => {
    const text = `${item.title} ${item.description}`.toLowerCase();
    const positiveScore = positiveTerms.filter((term) => text.includes(term)).length;
    const negativeScore = negativeTerms.filter((term) => text.includes(term)).length;
    const balance = positiveScore - negativeScore;

    return {
      ...item,
      sentiment: balance > 0 ? "positivo" : balance < 0 ? "negativo" : "neutro",
      sentimentScore: balance
    };
  });

  const aggregate = scoredItems.reduce(
    (result, item) => {
      result[item.sentiment] += 1;
      result.score += item.sentimentScore;
      return result;
    },
    { positivo: 0, negativo: 0, neutro: 0, score: 0 }
  );

  return {
    items: scoredItems,
    aggregate
  };
}

export function buildDecisionSummary(assets, macro, sentiment) {
  const averageScore = average(assets.map((asset) => asset.score));
  const riskSignals = assets.filter((asset) => asset.indicators.volatility > 30).length;
  const optimisticSignals = assets.filter((asset) => asset.recommendation === "Observar para compra").length;
  const selic = macro.find((item) => item.id === "selic")?.value ?? null;
  const ipca = macro.find((item) => item.id === "ipca")?.value ?? null;
  const inflationPressure = typeof ipca === "number" && ipca > 0.4;
  const interestPressure = typeof selic === "number" && selic > 10;
  let score = averageScore;

  score += sentiment.aggregate.score;
  score -= riskSignals * 2;

  if (interestPressure) {
    score -= 5;
  }

  if (inflationPressure) {
    score -= 3;
  }

  score = Math.max(0, Math.min(100, score));

  let stance = "Neutra";
  if (score >= 68) {
    stance = "Construtiva";
  } else if (score <= 42) {
    stance = "Defensiva";
  }

  const riskLevel = score >= 68 ? "Moderado" : score <= 42 ? "Elevado" : "Controlado";

  const highlights = [
    `${optimisticSignals} ativos em zona de oportunidade tatica`,
    `${riskSignals} ativos com volatilidade acima de 30% ao ano`,
    `Sentimento consolidado ${sentiment.aggregate.score >= 0 ? "favoravel" : "pressionado"} nas manchetes monitoradas`
  ];

  if (typeof selic === "number") {
    highlights.push(`Selic monitorada em ${selic.toFixed(2)}%`);
  }

  if (typeof ipca === "number") {
    highlights.push(`IPCA mais recente em ${ipca.toFixed(2)}%`);
  }

  return {
    score,
    stance,
    riskLevel,
    highlights
  };
}
