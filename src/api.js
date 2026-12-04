const STORAGE_KEY = 'league_api_server_url';

export function normalizeServerUrl(rawUrl) {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
  return withProtocol.replace(/\/+$/, '');
}

export function getSavedServerUrl() {
  return localStorage.getItem(STORAGE_KEY) || 'http://localhost:8000';
}

export function saveServerUrl(url) {
  const normalized = normalizeServerUrl(url);
  localStorage.setItem(STORAGE_KEY, normalized);
  return normalized;
}

async function request(baseUrl, path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  if (!response.ok) {
    let detail = `Ошибка HTTP ${response.status}`;
    try {
      const errData = await response.json();
      if (errData.detail) detail = errData.detail;
    } catch {
      // игнорируем ошибку парсинга пустого тела
    }
    throw new Error(detail);
  }
  if (response.status === 204) return null;
  return response.json();
}

export const api = {
  checkHealth: (baseUrl) => request(baseUrl, '/'),
  getTeams: (baseUrl) => request(baseUrl, '/teams'),
  createTeam: (baseUrl, payload) =>
    request(baseUrl, '/teams', { method: 'POST', body: JSON.stringify(payload) }),
  deleteTeam: (baseUrl, id) =>
    request(baseUrl, `/teams/${id}`, { method: 'DELETE' }),
  getMatches: (baseUrl) => request(baseUrl, '/matches'),
  createMatch: (baseUrl, payload) =>
    request(baseUrl, '/matches', { method: 'POST', body: JSON.stringify(payload) }),
  getStandings: (baseUrl) => request(baseUrl, '/standings')
};
