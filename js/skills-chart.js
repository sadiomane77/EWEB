// Zeichnet nur die Balken (Chart.js aus vendor/). Namen und Werte stehen als Buttons in der Liste
// darüber, damit sie per Tastatur und Screenreader erreichbar bleiben.
const BAR_HEIGHT = 16;

export function createSkillsChart(canvas) {
  const root = document.documentElement;
  const area = canvas.parentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let rows = [];
  let activeSkill = '';

  const chart = new window.Chart(canvas, {
    type: 'bar',
    data: {
      labels: [],
      datasets: [{
        data: [],
        barThickness: BAR_HEIGHT,
        borderRadius: 4,
        borderSkipped: false,
        borderWidth: 2,
        inflateAmount: 0, // sonst wird der längste Balken am Rand abgeschnitten
      }],
    },
    options: {
      indexAxis: 'y',
      maintainAspectRatio: false,
      events: [], // Klicks gehen an die Buttons
      animation: { duration: 300 },
      animations: { y: { duration: 0 } }, // Zeilen springen mit der Liste, nur die Länge wird animiert
      scales: {
        x: { display: false, min: 0 },
        y: { display: false },
      },
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
    },
  });

  function applyColors() {
    const styles = getComputedStyle(root);
    const color = (name) => styles.getPropertyValue(name).trim();
    const [dataset] = chart.data.datasets;
    dataset.backgroundColor = rows.map(({ skill }) => color(skill === activeSkill ? '--coral' : '--blue'));
    dataset.borderColor = root.dataset.theme === 'dark' ? 'transparent' : color('--on-shape');
  }

  // Canvas kennt keine CSS-Variablen, deshalb beim Theme-Wechsel neu einfärben
  new MutationObserver(() => {
    applyColors();
    chart.update('none');
  }).observe(root, { attributeFilter: ['data-theme'] });

  return function update(nextRows, nextActiveSkill) {
    rows = nextRows;
    activeSkill = nextActiveSkill;

    area.style.setProperty('--rows', Math.max(1, rows.length));
    chart.data.labels = rows.map((row) => row.skill);
    chart.data.datasets[0].data = rows.map((row) => row.value);
    chart.options.scales.x.max = Math.max(1, ...rows.map((row) => row.value));
    applyColors();
    chart.resize();
    chart.update(reducedMotion.matches ? 'none' : undefined);
  };
}
