import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { formatMonths, formatPeriod } from '../../js/format.js';
import { coveredMonths, filterStations, monthToDate, skillTotals, toMonth, withPeriod } from '../../js/stations.js';

const NOW = toMonth('2026-12', true);
const raw = JSON.parse(await readFile(new URL('../../data/stations.json', import.meta.url)));
const stations = raw.map((station) => withPeriod(station, NOW));

test('Zeitraum zählt Endmonat inklusiv mit', () => {
  const { from, until } = withPeriod({ kind: 'work', begin: '2024-03', end: '2026-08' }, NOW);
  assert.equal(until - from, 30);
});

test('reine Jahresangaben rechnen jeweils ab Jahresmitte', () => {
  const { from, until } = withPeriod({ kind: 'work', begin: '2021', end: '2022' }, NOW);
  assert.equal(until - from, 12);
});

test('Monatszahl lässt sich für die Zeitachse in ein Datum zurückrechnen', () => {
  assert.deepEqual(monthToDate(toMonth('2024-03')), new Date(2024, 2, 1));
  assert.deepEqual(monthToDate(toMonth('2026-12', true)), new Date(2027, 0, 1));
});

test('geplantes Ende wird markiert, zählt aber noch nicht in die Dauer', () => {
  const study = withPeriod({ kind: 'education', begin: '2024-09', end: '2028-08' }, NOW);
  assert.equal(study.until, NOW);
  assert.ok(study.to > NOW);
  assert.match(formatPeriod(study), /geplant/);
});

test('parallele Anstellungen zählen pro Monat nur einmal', () => {
  assert.equal(coveredMonths([{ from: 0, until: 10 }, { from: 5, until: 12 }, { from: 20, until: 21 }]), 13);
  assert.equal(coveredMonths([{ from: 0, until: 10 }, { from: 2, until: 4 }]), 10);
});

test('Zertifikate ohne Dauer erscheinen nur bei Anzahl-Ansicht', () => {
  const certificate = [withPeriod({ kind: 'certificate', begin: '2023-12', skills: ['Scrum'] }, NOW)];
  assert.deepEqual(skillTotals(certificate, 'months'), []);
  assert.deepEqual(skillTotals(certificate, 'count'), [{ skill: 'Scrum', value: 1 }]);
});

test('Suche berücksichtigt Name, Ort und Kenntnisse', () => {
  assert.deepEqual(
    filterStations(stations, { query: ' intune ' }).map((s) => s.name),
    ['IT-Koordinator', 'Microsoft Intune'],
  );
  assert.ok(filterStations(stations, { query: 'sbb' }).every((s) => s.place === 'SBB'));
});

test('Filter nach Art, Kenntnis und Sortierung greifen zusammen', () => {
  const jobs = filterStations(stations, { kind: 'work', skill: 'Support', sort: 'oldest' });
  assert.deepEqual(jobs.map((s) => s.place), ['SBB', 'Hogrefe']);
});

test('alle Einträge in stations.json sind vollständig', () => {
  for (const { name, place, kind, begin, skills } of raw) {
    assert.ok(name && place && begin && Array.isArray(skills), name);
    assert.ok(['work', 'education', 'certificate'].includes(kind), name);
  }
});

test('Monate werden sauber in Jahre und Monate umgerechnet', () => {
  assert.equal(formatMonths(50), '4 Jahre 2 Mt.');
  assert.equal(formatMonths(12), '1 Jahr');
  assert.equal(formatMonths(5), '5 Mt.');
});
