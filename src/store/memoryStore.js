const state = {
  lastRefreshAt: null,
  snapshot: null,
  history: []
};

export function getState() {
  return state;
}

export function saveSnapshot(snapshot) {
  state.snapshot = snapshot;
  state.lastRefreshAt = snapshot.generatedAt;
  state.history.push({
    generatedAt: snapshot.generatedAt,
    score: snapshot.decision.score,
    riskLevel: snapshot.decision.riskLevel,
    totalAssets: snapshot.assets.length
  });

  if (state.history.length > 120) {
    state.history = state.history.slice(-120);
  }
}
