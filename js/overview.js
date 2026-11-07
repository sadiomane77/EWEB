import { el } from './dom.js';
import { formatMonths, formatPeriod, plural } from './format.js';
import { filterStations, monthOf, skillTotals, withPeriod } from './stations.js';

const MAX_SKILLS = 12;

export async function initOverview(root) {
  if (!root) return;

  const count = root.querySelector('[data-count]');
  const skillsList = root.querySelector('[data-skills]');
  const ganttEl = root.querySelector('[data-gantt]');
  const form = root.querySelector('[data-filters]');
  const metricButtons = [...root.querySelectorAll('[data-metric]')];

  let stations;
  try {
    const response = await fetch('data/stations.json');
    if (!response.ok) throw new Error(`stations.json: ${response.status}`);
    stations = await response.json();
  } catch (error) {
    console.error(error);
    count.textContent = 'Die Daten konnten nicht geladen werden.';
    return;
  }

  const now = monthOf(new Date());
  stations = stations.map((station) => withPeriod(station, now));
  const range = {
    from: Math.floor(Math.min(...stations.map((s) => s.from)) / 12) * 12,
    to: Math.ceil(Math.max(now, ...stations.map((s) => s.to)) / 12) * 12,
  };

  let metric = 'months';
  let activeSkill = '';

  function render() {
    const filters = Object.fromEntries(new FormData(form));
    const matches = filterStations(stations, filters);
    renderSkills(matches);

    const shown = activeSkill ? matches.filter((s) => s.skills.includes(activeSkill)) : matches;
    count.replaceChildren(plural(shown.length, 'Eintrag', 'Einträge'));
    if (activeSkill) {
      const resetBtn = el('button', { type: 'button' }, 'Alle zeigen');
      resetBtn.addEventListener('click', () => selectSkill(''));
      count.append(` mit «${activeSkill}». `, resetBtn);
    }
    ganttEl.replaceChildren(...renderGantt(shown, range, now));
  }

  function renderSkills(matches) {
    const rows = skillTotals(matches, metric).slice(0, MAX_SKILLS);
    const max = rows[0]?.value ?? 1;

    const items = rows.map((row) => {
      const bar = el('span', { class: 'skill__bar' });
      bar.style.width = `${(row.value / max) * 100}%`;

      const valueText = metric === 'months' ? formatMonths(row.value) : String(row.value);
      const isSelected = row.skill === activeSkill;
      const button = el(
        'button',
        {
          class: 'skill',
          type: 'button',
          'aria-pressed': String(isSelected),
          'data-skill': row.skill,
        },
        el('span', { class: 'skill__name' }, row.skill),
        el('span', {}, valueText),
        el('span', { class: 'skill__track' }, bar),
      );

      button.addEventListener('click', () => selectSkill(isSelected ? '' : row.skill));
      return el('li', {}, button);
    });

    skillsList.replaceChildren(...items);
  }

  // Fokus nach dem Neuzeichnen auf der angeklickten Kenntnis behalten
  function selectSkill(next) {
    const focusTarget = next || activeSkill;
    activeSkill = next;
    render();
    root.querySelector(`[data-skill="${CSS.escape(focusTarget)}"]`)?.focus({ preventScroll: true });
  }

  form.addEventListener('submit', (event) => event.preventDefault());
  form.addEventListener('input', () => {
    activeSkill = '';
    render();
  });

  for (const button of metricButtons) {
    button.addEventListener('click', () => {
      metric = button.dataset.metric;
      for (const b of metricButtons) {
        b.setAttribute('aria-pressed', String(b === button));
      }
      render();
    });
  }

  render();
}

function renderGantt(stations, range, now) {
  if (!stations.length) {
    return [el('p', { class: 'gantt__empty' }, 'Dazu gibt es keinen Eintrag.')];
  }

  const percent = (month) => `${((month - range.from) / (range.to - range.from)) * 100}%`;
  const place = (node, from, to) => {
    node.style.left = percent(from);
    if (to !== undefined) node.style.right = `calc(100% - ${percent(to)})`;
    return node;
  };

  const years = [];
  for (let month = range.from; month < range.to; month += 12) {
    years.push(month);
  }

  const axis = el(
    'div',
    { class: 'gantt__axis', 'aria-hidden': 'true' },
    ...years.map((month) => place(el('span', {}, String(month / 12)), month + 6)),
  );
  const gridLines = el(
    'div',
    { class: 'gantt__lines', 'aria-hidden': 'true' },
    ...years.map((month) => place(el('i'), month)),
    place(el('i', { class: 'gantt__today' }), now),
  );

  const rows = stations.map((station) => el(
    'li',
    { class: 'gantt__row' },
    el(
      'p',
      { class: 'gantt__label' },
      el('b', {}, station.name),
      el('span', {}, `${station.place}, ${formatPeriod(station)}`),
    ),
    el('div', { class: 'gantt__track', 'aria-hidden': 'true' }, ...renderBars(station, place)),
  ));

  return [axis, gridLines, el('ul', {}, ...rows)];
}

function renderBars(station, place) {
  if (station.kind === 'certificate') {
    return [place(el('span', { class: 'mark mark--certificate' }), station.from)];
  }
  const bars = [
    place(el('span', { class: `gantt__bar gantt__bar--${station.kind}` }), station.from, station.until),
  ];
  if (station.to > station.until) {
    bars.push(place(el('span', { class: 'gantt__bar gantt__bar--planned' }), station.until, station.to));
  }
  return bars;
}
