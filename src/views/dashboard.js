function formatCurrency(value, currency = "BRL") {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return "N/D";
  }

  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency,
    maximumFractionDigits: 2
  }).format(value);
}

function formatPercent(value) {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return "N/D";
  }

  return `${value.toFixed(2).replace(".", ",")}%`;
}

function formatDateTime(value) {
  if (!value) {
    return "N/D";
  }

  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo"
  }).format(new Date(value));
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function renderDashboard(snapshot) {
  const assetsJson = JSON.stringify(
    snapshot.assets.map((asset) => ({
      symbol: asset.symbol,
      name: asset.name,
      market: asset.market,
      history: asset.history
    }))
  );

  const scoreClass =
    snapshot.decision.score >= 68 ? "positive" : snapshot.decision.score <= 42 ? "negative" : "neutral";

  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Automacao de Analise de Investimentos</title>
    <meta
      name="description"
      content="MVP para monitoramento automatizado do mercado financeiro com dados do Brasil e dos Estados Unidos."
    />
    <link rel="stylesheet" href="/styles.css" />
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
  </head>
  <body>
    <div class="page-shell">
      <header class="hero">
        <div>
          <p class="eyebrow">MVP de automacao financeira</p>
          <h1>Analise integrada de investimentos para Brasil e Estados Unidos</h1>
          <p class="hero-copy">
            Plataforma enxuta para coleta automatizada, leitura macroeconomica, noticias financeiras e sinais taticos de
            decisao.
          </p>
        </div>
        <div class="hero-card ${scoreClass}">
          <span class="hero-card-label">Score de mercado</span>
          <strong>${snapshot.decision.score.toFixed(1)}</strong>
          <span>${escapeHtml(snapshot.decision.stance)} | Risco ${escapeHtml(snapshot.decision.riskLevel)}</span>
          <small>Atualizado em ${formatDateTime(snapshot.generatedAt)}</small>
        </div>
      </header>

      <section class="summary-grid">
        ${snapshot.decision.highlights
          .map(
            (highlight) => `<article class="summary-card"><h2>Destaque</h2><p>${escapeHtml(highlight)}</p></article>`
          )
          .join("")}
      </section>

      <section class="panel">
        <div class="section-heading">
          <div>
            <p class="eyebrow">Panorama de ativos</p>
            <h2>Sinais de analise tecnica e fundamentalista</h2>
          </div>
          <button id="refreshButton" class="action-button">Atualizar agora</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Ativo</th>
                <th>Mercado</th>
                <th>Preco</th>
                <th>Dia</th>
                <th>Tendencia</th>
                <th>RSI 14</th>
                <th>Volatilidade</th>
                <th>Score</th>
                <th>Acao sugerida</th>
              </tr>
            </thead>
            <tbody>
              ${snapshot.assets
                .map((asset) => {
                  const currency = asset.currency === "BRL" ? "BRL" : "USD";
                  return `<tr>
                    <td>
                      <strong>${escapeHtml(asset.symbol)}</strong>
                      <span class="muted">${escapeHtml(asset.name)}</span>
                    </td>
                    <td>${escapeHtml(asset.market)}</td>
                    <td>${formatCurrency(asset.price, currency)}</td>
                    <td class="${(asset.changePercent ?? 0) >= 0 ? "positive" : "negative"}">${formatPercent(
                      asset.changePercent
                    )}</td>
                    <td>${escapeHtml(asset.indicators?.trend ?? "N/D")}</td>
                    <td>${formatPercent(asset.indicators?.rsi14)}</td>
                    <td>${formatPercent(asset.indicators?.volatility)}</td>
                    <td>${asset.score?.toFixed(1) ?? "0,0"}</td>
                    <td>${escapeHtml(asset.recommendation ?? "Sem dados")}</td>
                  </tr>`;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </section>

      <section class="grid-two">
        <article class="panel">
          <div class="section-heading">
            <div>
              <p class="eyebrow">Indicadores macro</p>
              <h2>Contexto economico</h2>
            </div>
          </div>
          <div class="macro-list">
            ${snapshot.macro
              .map(
                (indicator) => `<div class="macro-item">
                <span>${escapeHtml(indicator.name)}</span>
                <strong>${indicator.value !== null ? `${String(indicator.value).replace(".", ",")} ${escapeHtml(indicator.unit)}` : "N/D"}</strong>
                <small>${escapeHtml(indicator.source)}${indicator.date ? ` | ${escapeHtml(indicator.date)}` : ""}</small>
              </div>`
              )
              .join("")}
          </div>
        </article>
        <article class="panel">
          <div class="section-heading">
            <div>
              <p class="eyebrow">Sentimento de noticias</p>
              <h2>Radar de manchetes</h2>
            </div>
          </div>
          <div class="sentiment-row">
            <div><span>Positivas</span><strong>${snapshot.sentiment.aggregate.positivo}</strong></div>
            <div><span>Neutras</span><strong>${snapshot.sentiment.aggregate.neutro}</strong></div>
            <div><span>Negativas</span><strong>${snapshot.sentiment.aggregate.negativo}</strong></div>
          </div>
          <ul class="news-list">
            ${snapshot.sentiment.items
              .slice(0, 8)
              .map(
                (item) => `<li>
                <span class="tag ${escapeHtml(item.sentiment)}">${escapeHtml(item.sentiment)}</span>
                <a href="${escapeHtml(item.link)}" target="_blank" rel="noreferrer">${escapeHtml(item.title)}</a>
                <small>${escapeHtml(item.source)} | ${formatDateTime(item.pubDate)}</small>
              </li>`
              )
              .join("")}
          </ul>
        </article>
      </section>

      <section class="panel">
        <div class="section-heading">
          <div>
            <p class="eyebrow">Visualizacao</p>
            <h2>Historico de precos monitorados</h2>
          </div>
        </div>
        <canvas id="marketChart" height="120"></canvas>
      </section>
    </div>
    <script>
      window.__ASSET_DATA__ = ${assetsJson};
    </script>
    <script src="/app.js" type="module"></script>
  </body>
</html>`;
}
