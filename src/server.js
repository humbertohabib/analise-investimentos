import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { buildMarketSnapshot } from "./services/marketDataService.js";
import { getState, saveSnapshot } from "./store/memoryStore.js";
import { renderDashboard } from "./views/dashboard.js";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const publicDir = join(__dirname, "..", "public");
const port = Number(process.env.PORT || 3000);

const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};

let refreshPromise = null;

async function refreshSnapshot() {
  if (!refreshPromise) {
    refreshPromise = buildMarketSnapshot()
      .then((snapshot) => {
        saveSnapshot(snapshot);
        return snapshot;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

async function ensureSnapshot() {
  const state = getState();
  if (!state.snapshot) {
    return refreshSnapshot();
  }

  return state.snapshot;
}

async function serveStaticFile(pathname, response) {
  const filename = join(publicDir, pathname);
  const extension = extname(filename);
  const content = await readFile(filename);
  response.writeHead(200, {
    "content-type": contentTypes[extension] ?? "text/plain; charset=utf-8"
  });
  response.end(content);
}

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    "content-type": "application/json; charset=utf-8"
  });
  response.end(JSON.stringify(payload));
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`);

  try {
    if (url.pathname === "/health") {
      sendJson(response, 200, {
        status: "ok",
        lastRefreshAt: getState().lastRefreshAt
      });
      return;
    }

    if (url.pathname === "/api/overview") {
      const snapshot = await ensureSnapshot();
      sendJson(response, 200, snapshot);
      return;
    }

    if (url.pathname === "/api/refresh" && request.method === "POST") {
      const snapshot = await refreshSnapshot();
      sendJson(response, 200, snapshot);
      return;
    }

    if (url.pathname === "/styles.css" || url.pathname === "/app.js") {
      await serveStaticFile(url.pathname.slice(1), response);
      return;
    }

    if (url.pathname === "/") {
      const snapshot = await ensureSnapshot();
      response.writeHead(200, {
        "content-type": "text/html; charset=utf-8"
      });
      response.end(renderDashboard(snapshot));
      return;
    }

    sendJson(response, 404, { error: "Rota nao encontrada" });
  } catch (error) {
    sendJson(response, 500, {
      error: "Erro interno ao processar a requisicao",
      details: error.message
    });
  }
});

server.listen(port, async () => {
  console.log(`Servidor iniciado na porta ${port}`);

  try {
    await refreshSnapshot();
    console.log("Snapshot inicial carregado com sucesso.");
  } catch (error) {
    console.error("Falha ao gerar snapshot inicial:", error.message);
  }
});

setInterval(() => {
  refreshSnapshot().catch((error) => {
    console.error("Falha na atualizacao automatica:", error.message);
  });
}, 1000 * 60 * 15);
