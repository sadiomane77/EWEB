// Zeitachse mit D3 (aus vendor/): Skala, Achse und Balken. Farben kommen aus css/overview.css.
import { formatPeriod } from './format.js';
import { monthToDate } from './stations.js';

const TRACK_HEIGHT = 20;
const BAR_RADIUS = 4;
const MIN_BAR_WIDTH = 8;
const MIN_LABEL_WIDTH = 40;

export function createTimeline(root, { from, to, now }) {
  const { d3 } = window;
  const start = monthToDate(from);
  const end = monthToDate(to);
  const x = d3.scaleTime().domain([start, end]);
  const years = d3.timeYear.range(start, end);
  const diamond = d3.symbol(d3.symbolDiamond2, 184);

  const container = d3.select(root);
  const grid = container.append('svg').attr('class', 'gantt__grid').attr('aria-hidden', 'true');
  const axis = grid.append('g').attr('class', 'gantt__axis');
  const today = grid.append('line').attr('class', 'gantt__today');
  const list = container.append('ul');
  const empty = container.append('p').attr('class', 'gantt__empty').text('Dazu gibt es keinen Eintrag.');

  function draw() {
    const { width, height } = grid.node().getBoundingClientRect();
    if (!width) return;

    x.range([0, width]);
    drawAxis(width, height);
    list.selectAll('.gantt__track').each(function drawTrack(station) {
      drawStation(d3.select(this), station);
    });
  }

  function drawAxis(width, height) {
    const top = list.node().offsetTop;
    const yearWidth = width / years.length;
    const step = Math.ceil(MIN_LABEL_WIDTH / yearWidth);

    axis
      .attr('transform', `translate(0,${top})`)
      .call(
        d3.axisTop(x)
          .tickValues(years)
          .tickFormat((date, i) => (i % step ? '' : d3.timeFormat('%Y')(date)))
          .tickSize(top - height)
          .tickPadding(10),
      )
      .selectAll('.tick text')
      .attr('x', yearWidth / 2); // Jahreszahl steht in der Mitte des Jahres

    const todayX = x(monthToDate(now));
    today.attr('x1', todayX).attr('x2', todayX).attr('y1', top).attr('y2', height);
  }

  function drawStation(track, station) {
    const position = (month) => x(monthToDate(month));

    track
      .selectAll('path')
      .data(station.kind === 'certificate' ? [station] : [])
      .join('path')
      .attr('class', 'gantt__bar gantt__bar--certificate')
      .attr('transform', `translate(${position(station.from)},${TRACK_HEIGHT / 2})`)
      .attr('d', diamond);

    // Der geplante Teil liegt unter dem Balken und schaut rechts hervor
    track
      .selectAll('rect')
      .data(segments(station), (segment) => segment.style)
      .join('rect')
      .attr('class', (segment) => `gantt__bar gantt__bar--${segment.style}`)
      .attr('x', (segment) => position(segment.from) - segment.overlap + 1)
      .attr('y', 1)
      .attr('width', (segment) => {
        const length = position(segment.to) - position(segment.from) + segment.overlap;
        return Math.max(MIN_BAR_WIDTH, length) - 2;
      })
      .attr('height', TRACK_HEIGHT - 2)
      .attr('rx', BAR_RADIUS);
  }

  new ResizeObserver(draw).observe(root);

  return function update(stations) {
    list
      .selectAll('li')
      .data(stations, (station) => `${station.kind} ${station.name} ${station.begin}`)
      .join((enter) => {
        const row = enter.append('li').attr('class', 'gantt__row');
        const label = row.append('p').attr('class', 'gantt__label');
        label.append('b').text((station) => station.name);
        label.append('span').text((station) => `${station.place}, ${formatPeriod(station)}`);
        row.append('svg')
          .attr('class', 'gantt__track')
          .attr('height', TRACK_HEIGHT)
          .attr('aria-hidden', 'true');
        return row;
      });

    grid.style('display', stations.length ? null : 'none');
    empty.style('display', stations.length ? 'none' : null);
    draw();
  };
}

function segments({ kind, from, until, to }) {
  if (kind === 'certificate') return [];
  const bar = { style: kind, from, to: until, overlap: 0 };
  if (to <= until) return [bar];
  return [{ style: 'planned', from: until, to, overlap: 2 * BAR_RADIUS }, bar];
}
