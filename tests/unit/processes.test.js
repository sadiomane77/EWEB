import assert from 'node:assert/strict';
import { test } from 'node:test';
import { route } from '../../js/process-view.js';
import { edgesOf, processes, walk } from '../../js/processes.js';

const ids = (process, decide) => [...walk(process, decide)].map((step) => step.id);

test('alle Verbindungen zeigen auf existierende Knoten und jeder Knoten ist erreichbar', () => {
  for (const [name, process] of Object.entries(processes)) {
    const reached = new Set(['start']);
    for (const { from, to } of edgesOf(process)) {
      assert.ok(process.nodes[to], `${name}: ${from} > ${to}`);
      reached.add(to);
    }
    assert.deepEqual([...reached].sort(), Object.keys(process.nodes).sort(), name);
  }
});

test('keine zwei Knoten eines Ablaufs teilen sich dieselbe Rasterzelle', () => {
  for (const [name, { nodes }] of Object.entries(processes)) {
    const places = Object.values(nodes).map(({ lane, step }) => `${lane}/${step}`);
    assert.equal(new Set(places).size, places.length, name);
  }
});

test('Gateway-Entscheidung bestimmt den Pfad beim Offboarding', () => {
  const { offboarding } = processes;
  assert.ok(!ids(offboarding, () => 'ja').includes('ask'));
  assert.ok(ids(offboarding, () => 'nein').includes('ask'));
  assert.equal(ids(offboarding, () => 'ja').at(-1), 'end');
});

test('ungelöste Störung springt zurück zum 1st Level', () => {
  const answers = ['ja', 'nein', 'ja', 'ja'];
  const path = ids(processes.support, () => answers.shift());
  assert.equal(path.filter((id) => id === 'record').length, 2);
  assert.equal(path.at(-1), 'end');
});

test('Nicht-KI-System überspringt die Governance-Prüfung', () => {
  assert.deepEqual(ids(processes.ai, () => 'nein'), ['start', 'describe', 'isAi', 'setUp', 'end']);
});

test('Verbindungen knicken höchstens einmal ab und enden am Rand der Form', () => {
  const half = [10, 5];
  assert.deepEqual(route([0, 0], [100, 50], half, half, 'late', true), [[10, 0], [100, 0], [100, 45]]);
  assert.deepEqual(route([0, 0], [100, 50], half, half, 'early', true), [[0, 5], [0, 50], [90, 50]]);
  assert.deepEqual(route([0, 0], [100, 0], half, half, undefined, true), [[10, 0], [90, 0]]);
});
