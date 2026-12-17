// Datumsangaben in stations.json sind "YYYY-MM" oder "YYYY".
// Umrechnung in fortlaufende Monate ab Jahr 0 erleichtert Differenzen.
export function toMonth(date, isEnd = false) {
  const [year, month] = date.split('-').map(Number);
  if (month) return year * 12 + month - 1 + (isEnd ? 1 : 0);
  return year * 12 + 6; // Jahresmitte als Fallback
}

// Umkehrung von toMonth(): erster Tag des Monats
export function monthToDate(month) {
  return new Date(Math.floor(month / 12), month % 12, 1);
}

export function monthOf(date) {
  return date.getFullYear() * 12 + date.getMonth() + 1;
}

// `to` kann bei laufenden Ausbildungen in der Zukunft liegen, `until` ist auf `now` begrenzt.
export function withPeriod(station, now) {
  const begin = toMonth(station.begin);
  if (station.kind === 'certificate') {
    return { ...station, from: begin, until: begin, to: begin };
  }
  const to = station.end ? toMonth(station.end, true) : now;
  return { ...station, from: begin, until: Math.min(to, now), to };
}

const comparators = {
  newest: (a, b) => b.until - a.until || b.from - a.from,
  oldest: (a, b) => a.from - b.from || a.until - b.until,
  longest: (a, b) => (b.until - b.from) - (a.until - a.from) || b.from - a.from,
};

export function filterStations(stations, { query = '', kind = '', skill = '', sort = 'newest' }) {
  const needle = query.trim().toLowerCase();

  return stations
    .filter((station) => {
      if (kind && station.kind !== kind) return false;
      if (skill && !station.skills.includes(skill)) return false;
      if (!needle) return true;
      const haystack = `${station.name} ${station.place} ${station.skills.join(' ')}`.toLowerCase();
      return haystack.includes(needle);
    })
    .sort(comparators[sort]);
}

// Überschneidende Stellen zählen für denselben Monat nur einmal.
export function coveredMonths(periods) {
  const sorted = [...periods].sort((a, b) => a.from - b.from);
  let total = 0;
  let reached = -Infinity;

  for (const { from, until } of sorted) {
    total += Math.max(0, until - Math.max(from, reached));
    reached = Math.max(reached, until);
  }
  return total;
}

export function skillTotals(stations, metric) {
  const bySkill = new Map();
  for (const station of stations) {
    for (const skill of station.skills) {
      let list = bySkill.get(skill);
      if (!list) {
        list = [];
        bySkill.set(skill, list);
      }
      list.push(station);
    }
  }

  return [...bySkill]
    .map(([skill, list]) => ({
      skill,
      value: metric === 'months' ? coveredMonths(list) : list.length,
    }))
    .filter((entry) => entry.value > 0)
    .sort((a, b) => b.value - a.value || a.skill.localeCompare(b.skill, 'de'));
}
