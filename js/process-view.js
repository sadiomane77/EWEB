import { edgesOf } from './processes.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const STEPS = 8;
const PAGE_WIDTH = 1152; // --page in css/base.css
const WIDE_BREAKPOINT = 1100; // ab hier horizontal, darunter reicht der Platz nur vertikal

const SIZES = {
  wide: { lane: 106, task: [104, 54], gateway: [110, 72], event: 15, font: 14.5 },
  narrow: { task: [94, 48], gateway: [104, 74], event: 13, font: 13 },
};

function createSvg(tag, attrs, parent) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    node.setAttribute(key, value);
  }
  if (parent) parent.append(node);
  return node;
}

// Rendert einen Prozess als SVG und aktualisiert den Fortschritt des Tokens.
export function createProcessView(stage) {
  let process = null;
  let nodes = {};
  let edges = {};
  let token = null;
  let state = { visited: [], active: null, edge: null, progress: 0 };

  function draw() {
    const width = stage.clientWidth;
    if (!width || !process) return;

    const wide = width >= WIDE_BREAKPOINT;
    const size = wide ? SIZES.wide : SIZES.narrow;
    const layout = wide ? wideLayout(width, size) : narrowLayout(width);

    const root = createSvg('svg', { width, height: layout.height, 'aria-hidden': 'true' });

    process.lanes.forEach((name, lane) => {
      const group = createSvg('g', { class: `lane--${lane}` }, root);
      createSvg('rect', { class: 'lane__area', ...layout.lane(lane) }, group);
      if (lane > 0) {
        createSvg('line', { class: 'lane__line', ...layout.border(lane) }, group);
      }
      const label = createSvg('text', { class: 'lane__label', ...layout.label(lane) }, group);
      label.textContent = name;
    });

    const centerOf = (id) => layout.point(process.nodes[id]);
    const halfOf = (id) => halfSize(process.nodes[id].type, size);

    edges = {};
    for (const edge of edgesOf(process)) {
      const points = route(
        centerOf(edge.from),
        centerOf(edge.to),
        halfOf(edge.from),
        halfOf(edge.to),
        edge.turn,
        wide,
      );
      const d = `M${points.map((p) => p.join(' ')).join('L')}`;
      edges[`${edge.from}>${edge.to}`] = createSvg('path', { class: 'edge', d }, root);
      drawArrow(points, root);
      if (edge.answer) {
        drawAnswer(edge.answer, points, wide, root);
      }
    }

    nodes = {};
    for (const [id, node] of Object.entries(process.nodes)) {
      nodes[id] = drawNode(node, centerOf(id), size, root);
    }
    token = createSvg('circle', { class: 'token', r: 10 }, root);

    stage.replaceChildren(root);
    show(state);
  }

  function show(next) {
    state = next;
    if (!token) return; // noch nicht gezeichnet, draw() ruft show() später selbst auf

    for (const [id, node] of Object.entries(nodes)) {
      const isActive = id === state.active;
      node.classList.toggle('is-active', isActive);
      node.classList.toggle('is-visited', !isActive && state.visited.includes(id));
    }

    const walkedEdges = new Set();
    for (let i = 1; i < state.visited.length; i++) {
      walkedEdges.add(`${state.visited[i - 1]}>${state.visited[i]}`);
    }
    for (const [key, edge] of Object.entries(edges)) {
      edge.classList.toggle('is-visited', walkedEdges.has(key));
    }

    const activePath = edges[state.edge];
    if (!activePath) {
      token.style.display = 'none';
      return;
    }

    token.style.display = '';
    const { x, y } = activePath.getPointAtLength(activePath.getTotalLength() * state.progress);
    token.setAttribute('cx', x);
    token.setAttribute('cy', y);
  }

  new ResizeObserver(draw).observe(stage);

  return {
    show,
    load(next) {
      process = next;
      state = { visited: [], active: null, edge: null, progress: 0 };
      draw();
    },
  };
}

function wideLayout(width, size) {
  const content = Math.min(PAGE_WIDTH, width - 64);
  const left = (width - content) / 2;
  const pitch = (content - size.task[0]) / (STEPS - 1);
  const top = (lane) => lane * size.lane;

  return {
    height: 3 * size.lane,
    lane: (lane) => ({ x: 0, y: top(lane), width, height: size.lane }),
    border: (lane) => ({ x1: 0, x2: width, y1: top(lane), y2: top(lane) }),
    label: (lane) => ({ x: left, y: top(lane) + 26 }),
    // Startkreis links bündig mit den Lane-Titeln ausrichten
    point: ({ lane, step, type }) => [
      left + (type === 'start' ? size.event + 1 : size.task[0] / 2 + step * pitch),
      top(lane) + size.lane / 2 + 4,
    ],
  };
}

function narrowLayout(width) {
  const laneWidth = width / 3;
  const pitch = 88;
  const height = 72 + (STEPS - 1) * pitch + 40;

  return {
    height,
    lane: (index) => ({ x: index * laneWidth, y: 0, width: laneWidth, height }),
    border: (index) => ({ x1: index * laneWidth, x2: index * laneWidth, y1: 0, y2: height }),
    label: (index) => ({ x: (index + 0.5) * laneWidth, y: 30, 'text-anchor': 'middle' }),
    point: (node) => [(node.lane + 0.5) * laneWidth, 72 + node.step * pitch],
  };
}

function halfSize(type, size) {
  const dims = size[type] || [size.event * 2, size.event * 2];
  return [dims[0] / 2, dims[1] / 2];
}

// Verbindet zwei Knoten orthogonal mit maximal einem Knick und kappt am Umriss.
export function route(from, to, halfFrom, halfTo, turn, wide) {
  const along = wide ? 0 : 1;
  const across = 1 - along;
  const points = [from, to];

  if (turn && from[along] !== to[along] && from[across] !== to[across]) {
    const first = turn === 'late' ? along : across;
    const corner = [...from];
    corner[first] = to[first];
    points.splice(1, 0, corner);
  }

  points[0] = clipToBorder(points[0], points[1], halfFrom);
  points[points.length - 1] = clipToBorder(points.at(-1), points.at(-2), halfTo);
  return points;
}

function clipToBorder(point, towards, half) {
  return point.map((val, axis) => val + Math.sign(towards[axis] - val) * half[axis]);
}

function drawArrow(points, parent) {
  const [x, y] = points.at(-1);
  const [fromX, fromY] = points.at(-2);
  const angle = (Math.atan2(y - fromY, x - fromX) * 180) / Math.PI;
  createSvg(
    'path',
    { class: 'arrow', d: 'M0 0L-11 -6V6z', transform: `translate(${x} ${y}) rotate(${angle})` },
    parent,
  );
}

// Beschriftung am Ausgang einer Raute; im Querformat hinter der Bahn-Trennlinie platzieren.
function drawAnswer(answer, [[x, y], [nextX, nextY]], wide, parent) {
  let attrs;
  if (x === nextX) {
    const offsetY = nextY > y ? (wide ? 31 : 16) : -(wide ? 24 : 6);
    attrs = { x: x + 9, y: y + offsetY };
  } else {
    attrs = {
      x: x + Math.sign(nextX - x) * 11,
      y: y - 9,
      'text-anchor': nextX > x ? 'start' : 'end',
    };
  }
  const label = createSvg('text', { class: 'edge__label', ...attrs }, parent);
  label.textContent = answer;
}

function drawNode(node, [x, y], size, parent) {
  const group = createSvg(
    'g',
    { class: `node node--${node.type} lane--${node.lane}`, transform: `translate(${x} ${y})` },
    parent,
  );
  const [hw, hh] = halfSize(node.type, size);

  if (node.type === 'task') {
    createSvg('rect', {
      class: 'node__shape',
      x: -hw,
      y: -hh,
      width: 2 * hw,
      height: 2 * hh,
      rx: 10,
    }, group);
  } else if (node.type === 'gateway') {
    createSvg('path', {
      class: 'node__shape',
      d: `M0 ${-hh}L${hw} 0 0 ${hh} ${-hw} 0z`,
    }, group);
  } else {
    createSvg('circle', { class: 'node__shape', r: hw }, group);
  }

  for (const [i, line] of (node.label ?? []).entries()) {
    const text = createSvg('text', {
      class: 'node__label',
      y: (i - 0.5) * size.font * 1.15 + size.font * 0.36,
    }, group);
    text.style.fontSize = `${size.font}px`;
    text.textContent = line;
  }
  return group;
}
