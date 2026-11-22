import { createProcessView } from './process-view.js';
import { processes, walk } from './processes.js';

const TRAVEL_MS = 650;
const DWELL_MS = 650;

export function initPlayer(root) {
  if (!root) return;

  const stage = root.querySelector('[data-player-stage]');
  const select = root.querySelector('[data-player-process]');
  const toggleBtn = root.querySelector('[data-player-toggle]');
  const restartBtn = root.querySelector('[data-player-restart]');
  const tasksCounter = root.querySelector('[data-player-tasks]');
  const decisionsCounter = root.querySelector('[data-player-decisions]');

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const view = createProcessView(stage);

  let steps;
  let step;
  let visited;
  let counts;
  let elapsed;
  let frame = null;
  let lastTime;

  function reset() {
    stop();
    const process = processes[select.value];
    steps = walk(process);
    step = null;
    visited = [];
    counts = { task: 0, gateway: 0 };
    view.load(process);
    renderCounts();
  }

  function renderCounts() {
    tasksCounter.textContent = counts.task;
    decisionsCounter.textContent = counts.gateway;
  }

  function advance() {
    const { value, done } = steps.next();
    if (done) return false;
    step = value;
    elapsed = step.from && !reducedMotion ? 0 : TRAVEL_MS;
    return true;
  }

  function arrive() {
    visited.push(step.id);
    if (step.type in counts) counts[step.type]++;
    renderCounts();
  }

  function tick(time) {
    const wasTravelling = elapsed < TRAVEL_MS;
    elapsed += Math.min(time - lastTime, 100);
    lastTime = time;

    if (elapsed < TRAVEL_MS) {
      view.show({
        visited,
        active: null,
        edge: `${step.from}>${step.id}`,
        progress: elapsed / TRAVEL_MS,
      });
    } else {
      if (wasTravelling || visited.length === 0) arrive();
      view.show({ visited, active: step.id, edge: null, progress: 0 });
      if (elapsed >= TRAVEL_MS + DWELL_MS && !advance()) {
        stop();
        steps = null;
        return;
      }
    }
    frame = requestAnimationFrame(tick);
  }

  function start() {
    if (!steps) reset();
    if (!step) advance();
    lastTime = performance.now();
    frame = requestAnimationFrame(tick);
    toggleBtn.textContent = 'Pause';
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = null;
    toggleBtn.textContent = 'Start';
  }

  function restart() {
    reset();
    start();
  }

  toggleBtn.addEventListener('click', () => (frame ? stop() : start()));
  restartBtn.addEventListener('click', restart);
  select.addEventListener('change', restart);

  // Animation pausieren, solange das Diagramm nicht im Viewport sichtbar ist.
  let pausedByScroll = false;
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting && frame) {
      stop();
      pausedByScroll = true;
    } else if (entry.isIntersecting && pausedByScroll) {
      start();
      pausedByScroll = false;
    }
  }).observe(stage);

  reset();
  if (!reducedMotion) start();
}
