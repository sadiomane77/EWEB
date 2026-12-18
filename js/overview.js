import { el } from './dom.js';
import { formatMonths, plural } from './format.js';
import { createSkillsChart } from './skills-chart.js';
import { filterStations, monthOf, skillTotals, withPeriod } from './stations.js';
import { createTimeline } from './timeline.js';

const MAX_SKILLS = 12;

export async function initOverview(root) {
  if (!root) return;

  const count = root.querySelector('[data-count]');
  const skillsList = root.querySelector('[data-skills]');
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

  const updateSkillsChart = createSkillsChart(root.querySelector('[data-skills-chart]'));
  const updateTimeline = createTimeline(root.querySelector('[data-gantt]'), { ...range, now });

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
    updateTimeline(shown);
  }

  function renderSkills(matches) {
    const rows = skillTotals(matches, metric).slice(0, MAX_SKILLS);

    const items = rows.map((row) => {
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
        el('span', { class: 'skill__value' }, valueText),
      );

      button.addEventListener('click', () => selectSkill(isSelected ? '' : row.skill));
      return el('li', {}, button);
    });

    if (!items.length) items.push(el('li', { class: 'skills__empty' }, emptyText(matches)));
    skillsList.replaceChildren(...items);
    updateSkillsChart(rows, activeSkill);
  }

  // Zertifikate haben keine Dauer, ihre Kenntnisse erscheinen nur unter «Anzahl».
  function emptyText(matches) {
    const hasSkills = skillTotals(matches, 'count').length > 0;
    return hasSkills
      ? 'Zertifikate haben keine Dauer. Unter «Anzahl» siehst du die Kenntnisse dazu.'
      : 'Dazu gibt es keine Kenntnisse.';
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
