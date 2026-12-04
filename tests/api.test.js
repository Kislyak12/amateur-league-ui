import { describe, it, expect, beforeEach, vi } from 'vitest';
import { normalizeServerUrl, getSavedServerUrl, saveServerUrl, api } from '../src/api.js';

const storageMock = (() => {
  let store = {};
  return {
    getItem: (key) => (key in store ? store[key] : null),
    setItem: (key, value) => { store[key] = String(value); },
    removeItem: (key) => { delete store[key]; },
    clear: () => { store = {}; }
  };
})();

vi.stubGlobal('localStorage', storageMock);

describe('URL normalization and localStorage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('normalizes host:port without protocol and removes trailing slashes', () => {
    expect(normalizeServerUrl('localhost:8000/')).toBe('http://localhost:8000');
    expect(normalizeServerUrl('  https://example.com  ')).toBe('https://example.com');
  });

  it('saves and retrieves server URL from localStorage', () => {
    expect(getSavedServerUrl()).toBe('http://localhost:8000');
    saveServerUrl('127.0.0.1:9000');
    expect(getSavedServerUrl()).toBe('http://127.0.0.1:9000');
  });
});

describe('API client requests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches standings from configured server URL', async () => {
    const mockStandings = [{ position: 1, team_name: 'Динамо', points: 6 }];
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => mockStandings
    });

    const result = await api.getStandings('http://localhost:8000');
    expect(global.fetch).toHaveBeenCalledWith(
      'http://localhost:8000/standings',
      expect.objectContaining({ headers: { 'Content-Type': 'application/json' } })
    );
    expect(result).toEqual(mockStandings);
  });

  it('throws readable error message when backend returns 400', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({ detail: 'Команда с таким названием уже существует' })
    });

    await expect(api.createTeam('http://localhost:8000', { name: 'Спарта' }))
      .rejects.toThrow('Команда с таким названием уже существует');
  });
});
