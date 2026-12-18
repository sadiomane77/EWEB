import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CACHE_MS, languageShares, lastPageOf, loadCommits, loadProject, request } from '../../js/github-api.js';

const LINK = '<https://api.github.com/x?per_page=5&page=2>; rel="next", <https://api.github.com/x?per_page=5&page=7>; rel="last"';

function fakeStorage() {
  const values = new Map();
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
}

// Liefert feste Antworten und zählt, welche Adressen abgefragt wurden
function fakeFetcher(answer, { link = null, ok = true } = {}) {
  const calls = [];
  const fetcher = async (url) => {
    calls.push(url);
    const data = typeof answer === 'function' ? answer(url) : answer;
    return { ok, status: ok ? 200 : 403, headers: new Headers(link ? { Link: link } : {}), json: async () => data };
  };
  return { fetcher, calls };
}

const commit = (message, date) => ({ html_url: 'https://github.com/x', commit: { message, author: { date } } });

test('letzte Seite wird aus dem Link-Header gelesen', () => {
  assert.equal(lastPageOf(LINK), 7);
  assert.equal(lastPageOf('<https://api.github.com/x?per_page=5&page=1>; rel="prev"'), null);
  assert.equal(lastPageOf(null), null);
});

test('Sprachanteile ergeben zusammen 100 Prozent und sind absteigend sortiert', () => {
  const shares = languageShares({ CSS: 25, JavaScript: 50, HTML: 25 });
  assert.equal(shares[0].name, 'JavaScript');
  assert.equal(shares.reduce((sum, { share }) => sum + share, 0), 1);
});

test('zweite Abfrage innerhalb der Cache-Dauer geht nicht mehr ans Netz', async () => {
  const storage = fakeStorage();
  const { fetcher, calls } = fakeFetcher({ HTML: 1 });
  await request('/languages', { fetcher, storage, now: 0 });
  await request('/languages', { fetcher, storage, now: CACHE_MS - 1 });
  assert.equal(calls.length, 1);
  await request('/languages', { fetcher, storage, now: CACHE_MS });
  assert.equal(calls.length, 2);
});

test('bei einem Fehler werden ältere Daten aus dem Cache gezeigt', async () => {
  const storage = fakeStorage();
  await request('/languages', { fetcher: fakeFetcher({ HTML: 1 }).fetcher, storage, now: 0 });
  const { fetcher } = fakeFetcher({}, { ok: false });
  const { data } = await request('/languages', { fetcher, storage, now: 2 * CACHE_MS });
  assert.deepEqual(data, { HTML: 1 });
});

test('ohne Cache wird der Fehler weitergegeben', async () => {
  const { fetcher } = fakeFetcher({}, { ok: false });
  await assert.rejects(request('/languages', { fetcher, storage: fakeStorage() }), /403/);
});

test('Commits zeigen nur die erste Zeile und kennen ihre Seite', async () => {
  const { fetcher, calls } = fakeFetcher([commit('Titel\n\nDetails', '2026-10-02T17:42:18Z')], { link: LINK });
  const result = await loadCommits(3, { fetcher, storage: fakeStorage() });
  assert.match(calls[0], /per_page=5&page=3$/);
  assert.equal(result.commits[0].title, 'Titel');
  assert.deepEqual([result.page, result.lastPage], [3, 7]);
});

test('Projektdaten kombinieren Sprachen und Commits', async () => {
  const answer = (url) => (url.endsWith('/languages') ? { HTML: 1, CSS: 3 } : [commit('Neu', '2026-12-18T09:00:00Z')]);
  const { fetcher } = fakeFetcher(answer, { link: LINK });
  const project = await loadProject({ fetcher, storage: fakeStorage() });
  assert.equal(project.languages[0].name, 'CSS');
  assert.equal(project.commitCount, 7);
  assert.equal(project.updated, '2026-12-18T09:00:00Z');
});
