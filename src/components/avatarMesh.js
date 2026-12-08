const steps = 64;
const fullTurn = Math.PI * 2;

function surface(vertices, point, material, rows = 42) {
  function vertex(u, v) {
    const p = point(u, v);
    const right = point(u + .001, v).map((value, i) => value - p[i]);
    const above = point(u, Math.max(0, v - .001));
    const down = point(u, Math.min(1, v + .001)).map((value, i) => value - above[i]);
    const normal = [
      down[1] * right[2] - down[2] * right[1],
      down[2] * right[0] - down[0] * right[2],
      down[0] * right[1] - down[1] * right[0],
    ];
    const length = Math.hypot(...normal) || 1;
    return [...p, ...normal.map(value => value / length), material];
  }

  let top = Array.from({ length: steps + 1 }, (_, i) => vertex(i / steps, 0));
  for (let row = 1; row <= rows; row++) {
    const bottom = top.map((_, i) => vertex(i / steps, row / rows));
    for (let i = 0; i < steps; i++) {
      vertices.push(...top[i], ...bottom[i], ...top[i + 1], ...top[i + 1], ...bottom[i], ...bottom[i + 1]);
    }
    top = bottom;
  }
}

function profile(rings, v) {
  const position = Math.min(Math.max(v, 0), 1) * (rings.length - 1);
  const index = Math.min(Math.floor(position), rings.length - 2);
  const fraction = position - index;
  return rings[index].map((start, i) => {
    const end = rings[index + 1][i];
    const before = rings[Math.max(0, index - 1)][i];
    const after = rings[Math.min(rings.length - 1, index + 2)][i];
    const tangent = (end - before) / 2;
    const nextTangent = (after - start) / 2;
    return start + fraction * (tangent + fraction *
      (3 * (end - start) - 2 * tangent - nextTangent + fraction * (2 * (start - end) + tangent + nextTangent)));
  });
}

let model;
export function avatarMesh() {
  if (model) return model;
  const vertices = [];
  const torso = [
    [1.26, .17, .15], [1.20, .29, .19], [1.14, .56, .235], [1.01, .61, .29],
    [.80, .56, .32], [.58, .48, .285], [.31, .45, .255], [.06, .47, .265],
    [-.16, .49, .285], [-.28, .49, .285], [-.30, .475, .275],
  ];
  surface(vertices, (u, v) => {
    const angle = u * fullTurn;
    const [y, width, depth] = profile(torso, v);
    const folds = Math.sin(angle * 8 + v * 9) * .012 * v +
      Math.sin(angle * 13 - v * 17) * .006 * v;
    const neckline = Math.max(0, Math.cos(angle)) * .095 * (1 - Math.min(1, v * 5)) ** 2;
    return [Math.sin(angle) * (width + folds), y - neckline, Math.cos(angle) * (depth + folds)];
  }, 1);

  function tube(rings, material) {
    surface(vertices, (u, v) => {
      const [x, y, width, depth] = profile(rings, v);
      const [nextX, nextY] = profile(rings, Math.min(.999, v) + .001);
      const [prevX, prevY] = profile(rings, Math.max(0, v - .001));
      const dx = nextX - prevX;
      const dy = nextY - prevY;
      const length = Math.hypot(dx, dy) || 1;
      const sin = Math.sin(u * fullTurn);
      return [x - dy / length * width * sin, y + dx / length * width * sin, depth * Math.cos(u * fullTurn)];
    }, material);
  }

  tube([[0, 1.80, .005, .01], [0, 1.75, .135, .125], [0, 1.61, .175, .155],
    [0, 1.47, .14, .135], [0, 1.38, .085, .10], [0, 1.32, .12, .112], [0, 1.12, .15, .145]], 0);
  tube([[0, -.12, .37, .22], [0, -.29, .46, .25], [0, -.43, .43, .22], [0, -.54, .37, .16]], 3);

  for (const side of [-1, 1]) {
    tube([[.36 * side, 1.015, .145, .17], [.49 * side, .99, .177, .197],
      [.61 * side, .89, .185, .191], [.70 * side, .76, .169, .175],
      [.755 * side, .665, .152, .156], [.76 * side, .65, .142, .147]], 2);
    tube([[.60 * side, .91, .135, .15], [.73 * side, .70, .124, .133],
      [.80 * side, .48, .105, .104], [.84 * side, .31, .09, .099],
      [.90 * side, .09, .068, .074], [.917 * side, -.04, .062, .063],
      [.93 * side, -.13, .074, .06], [.95 * side, -.25, .052, .046], [.955 * side, -.29, .005, .007]], 0);
    tube([[.20 * side, -.38, .23, .235], [.235 * side, -.60, .205, .215],
      [.26 * side, -.74, .181, .19], [.275 * side, -.96, .157, .155],
      [.285 * side, -1.15, .144, .145], [.295 * side, -1.40, .122, .127],
      [.30 * side, -1.66, .112, .111], [.30 * side, -1.69, .107, .105]], 3);
    surface(vertices, (u, v) => {
      const [y, width, depth, z] = profile([[-1.59, .075, .11, 0], [-1.69, .10, .16, .04],
        [-1.77, .116, .20, .07], [-1.80, .108, .184, .07], [-1.81, .004, .007, .07]], v);
      return [.30 * side + width * Math.sin(u * fullTurn), y, z + depth * Math.cos(u * fullTurn)];
    }, 0, 28);
  }
  model = new Float32Array(vertices);
  return model;
}
