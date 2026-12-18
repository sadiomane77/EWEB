// Öffentliche Daten aus der GitHub REST API. Ohne Anmeldung sind 60 Anfragen pro Stunde und
// IP-Adresse erlaubt. Darum bleibt jede Antwort zehn Minuten im sessionStorage.
const REPO_URL = 'https://api.github.com/repos/sadiomane77/EWEB';
const COMMITS_PER_PAGE = 5;
export const CACHE_MS = 10 * 60 * 1000;

function browserStorage() {
  try {
    return globalThis.sessionStorage;
  } catch {
    return null; // Zugriff auf den Speicher vom Browser blockiert
  }
}

function readCache(storage, key) {
  try {
    return JSON.parse(storage.getItem(key));
  } catch {
    return null;
  }
}

function writeCache(storage, key, entry) {
  try {
    storage.setItem(key, JSON.stringify(entry));
  } catch {
    // Ohne Speicher (z. B. gesperrt oder voll) funktioniert alles, nur ohne Cache.
  }
}

// `fetcher`, `storage` und `now` lassen sich in Tests ersetzen.
export async function request(path, options = {}) {
  const { fetcher = fetch, storage = browserStorage(), now = Date.now() } = options;
  const key = `github:${path}`;
  const cached = readCache(storage, key);
  if (cached && now - cached.time < CACHE_MS) return cached;

  try {
    const response = await fetcher(REPO_URL + path);
    if (!response.ok) throw new Error(`GitHub API: ${response.status}`);
    const entry = {
      time: now,
      data: await response.json(),
      lastPage: lastPageOf(response.headers.get('Link')),
    };
    writeCache(storage, key, entry);
    return entry;
  } catch (error) {
    if (cached) return cached; // lieber ältere Daten als gar keine
    throw error;
  }
}

// GitHub nennt die letzte Seite im Link-Header: <…&page=5>; rel="last". Auf ihr selbst fehlt der Eintrag.
export function lastPageOf(link) {
  const match = link?.match(/[?&]page=(\d+)[^>]*>; rel="last"/);
  return match ? Number(match[1]) : null;
}

export function languageShares(bytes) {
  const total = Object.values(bytes).reduce((sum, value) => sum + value, 0);
  return Object.entries(bytes)
    .map(([name, value]) => ({ name, share: value / total }))
    .sort((a, b) => b.share - a.share);
}

export async function loadCommits(page, options) {
  const { data, lastPage } = await request(`/commits?per_page=${COMMITS_PER_PAGE}&page=${page}`, options);
  const commits = data.map(({ commit, html_url: url }) => ({
    title: commit.message.split('\n')[0],
    date: commit.author.date,
    url,
  }));
  return { page, lastPage: lastPage ?? page, commits };
}

// Kombiniert zwei Abfragen. Bei einem Commit pro Seite ist die letzte Seite zugleich die Anzahl Commits.
export async function loadProject(options) {
  const [languages, latest] = await Promise.all([
    request('/languages', options),
    request('/commits?per_page=1', options),
  ]);
  return {
    languages: languageShares(languages.data),
    commitCount: latest.lastPage ?? latest.data.length,
    updated: latest.data[0].commit.author.date,
  };
}
