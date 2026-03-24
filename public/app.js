const assets = window.__ASSET_DATA__ ?? [];

const labels = assets[0]?.history?.map((point) =>
  new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" }).format(new Date(point.date))
) ?? [];

const palette = ["#0f766e", "#f97316", "#1d4ed8", "#ca8a04", "#be123c", "#7c3aed", "#0891b2", "#4d7c0f"];

const chartElement = document.getElementById("marketChart");

if (chartElement && assets.length > 0) {
  new Chart(chartElement, {
    type: "line",
    data: {
      labels,
      datasets: assets.map((asset, index) => ({
        label: asset.symbol,
        data: asset.history.map((point) => point.close),
        borderColor: palette[index % palette.length],
        backgroundColor: `${palette[index % palette.length]}22`,
        borderWidth: 2,
        pointRadius: 0,
        tension: 0.2
      }))
    },
    options: {
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: {
            color: "#dbe4ff"
          }
        }
      },
      scales: {
        x: {
          ticks: { color: "#93a4c7", maxTicksLimit: 10 },
          grid: { color: "rgba(148, 163, 184, 0.12)" }
        },
        y: {
          ticks: { color: "#93a4c7" },
          grid: { color: "rgba(148, 163, 184, 0.12)" }
        }
      }
    }
  });
}

const refreshButton = document.getElementById("refreshButton");

if (refreshButton) {
  refreshButton.addEventListener("click", async () => {
    refreshButton.disabled = true;
    refreshButton.textContent = "Atualizando...";

    try {
      const response = await fetch("/api/refresh", { method: "POST" });
      if (!response.ok) {
        throw new Error("Falha na atualizacao");
      }

      window.location.reload();
    } catch (error) {
      refreshButton.disabled = false;
      refreshButton.textContent = "Tentar novamente";
      window.alert("Nao foi possivel atualizar os dados agora.");
    }
  });
}
