// Vereinfachte Beispielabläufe. `lane` und `step` legen die Position im Raster fest.
// `turn` bestimmt den Knick der Verbindung: 'late' bleibt zuerst auf der Bahn,
// 'early' wechselt sofort die Bahn. `yes` ist die Wahrscheinlichkeit für "ja".
function start(lane, next, turn) {
  return { type: 'start', lane, step: 0, next, turn };
}

function task(lane, step, label, next, turn) {
  return { type: 'task', lane, step, label, next, turn };
}

function gateway(lane, step, label, yes, next, turn = {}) {
  return { type: 'gateway', lane, step, label, yes, next, turn };
}

function end(lane, step) {
  return { type: 'end', lane, step, next: null };
}

export const processes = {
  offboarding: {
    lanes: ['HR', 'IT', 'Team'],
    nodes: {
      start: start(0, 'report'),
      report: task(0, 1, ['Austritt', 'melden'], 'lock', 'late'),
      lock: task(1, 2, ['Konto', 'sperren'], 'returned'),
      returned: gateway(1, 3, ['Gerät', 'zurück?'], 0.5, { ja: 'wipe', nein: 'ask' }, { nein: 'early' }),
      ask: task(2, 4, ['Gerät', 'einfordern'], 'wipe', 'late'),
      wipe: task(1, 5, ['Gerät', 'löschen'], 'license'),
      license: task(1, 6, ['Lizenz', 'freigeben'], 'close'),
      close: task(0, 6, ['Austritt', 'abschliessen'], 'end'),
      end: end(0, 7),
    },
  },
  support: {
    lanes: ['Anwender', '1st Level', '2nd Level'],
    nodes: {
      start: start(0, 'report'),
      report: task(0, 1, ['Störung', 'melden'], 'record', 'late'),
      record: task(1, 2, ['Ticket', 'erfassen'], 'simple'),
      simple: gateway(1, 3, ['Einfacher', 'Fall?'], 0.5, { ja: 'fix', nein: 'analyse' }, { nein: 'early' }),
      analyse: task(2, 4, ['Ursache', 'suchen'], 'fix', 'late'),
      fix: task(1, 5, ['Störung', 'beheben'], 'works', 'late'),
      works: gateway(0, 6, ['Läuft', 'es?'], 0.65, { ja: 'end', nein: 'record' }, { nein: 'late' }),
      end: end(0, 7),
    },
  },
  ai: {
    lanes: ['Fachbereich', 'Governance', 'IT'],
    nodes: {
      start: start(0, 'describe'),
      describe: task(0, 1, ['Einsatz', 'beschreiben'], 'isAi', 'late'),
      isAi: gateway(1, 2, ['KI-', 'System?'], 0.8, { ja: 'role', nein: 'setUp' }, { nein: 'early' }),
      role: task(1, 3, ['Rolle', 'klären'], 'highRisk'),
      highRisk: gateway(1, 4, ['Hohes', 'Risiko?'], 0.5, { ja: 'duties', nein: 'approve' }, { ja: 'early' }),
      duties: task(0, 5, ['Pflichten', 'erfüllen'], 'approve', 'late'),
      approve: task(1, 6, ['Einsatz', 'freigeben'], 'setUp'),
      setUp: task(2, 6, ['System', 'einrichten'], 'end'),
      end: end(2, 7),
    },
  },
};

export function edgesOf({ nodes }) {
  const result = [];
  for (const [from, node] of Object.entries(nodes)) {
    if (!node.next) continue;
    if (typeof node.next === 'string') {
      result.push({ from, to: node.next, answer: null, turn: node.turn });
    } else {
      for (const [answer, to] of Object.entries(node.next)) {
        result.push({ from, to, answer, turn: node.turn[answer] });
      }
    }
  }
  return result;
}

export function randomAnswer(node) {
  return Math.random() < node.yes ? 'ja' : 'nein';
}

// Durchläuft den Ablauf Schritt für Schritt; `decide` kann in Tests überschrieben werden.
export function* walk({ nodes }, decide = randomAnswer) {
  let from = null;
  let id = 'start';
  while (id) {
    const node = nodes[id];
    yield { from, id, type: node.type };
    from = id;
    id = node.type === 'gateway' ? node.next[decide(node, id)] : node.next;
  }
}
