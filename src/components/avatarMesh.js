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

  function oval(x, y, z, width, height, depth, material, tilt = 0, smile = 0) {
    surface(vertices, (u, v) => {
      const latitude = .001 + v * (Math.PI - .002);
      const horizontal = Math.sin(u * fullTurn) * Math.sin(latitude);
      return [
        x + width * horizontal,
        y + height * Math.cos(latitude) + tilt * horizontal + smile * horizontal ** 2,
        z + depth * Math.cos(u * fullTurn) * Math.sin(latitude),
      ];
    }, material, 16);
  }

  tube([[0, 1.46, .115, .105], [0, 1.33, .112, .111], [0, 1.14, .158, .145]], 0);
  surface(vertices, (u, v) => {
    const [y, width, depth, z] = profile([
      [2.06, .006, .008, -.006], [2.02, .21, .20, -.005], [1.92, .30, .275, 0],
      [1.79, .31, .284, .004], [1.64, .289, .253, .035], [1.49, .225, .218, .06],
      [1.40, .112, .146, .09], [1.385, .01, .025, .09],
    ], v);
    return [width * Math.sin(u * fullTurn), y, z + depth * Math.cos(u * fullTurn)];
  }, 0);
  surface(vertices, (u, v) => {
    const angle = u * fullTurn;
    const front = Math.max(0, Math.cos(angle));
    const fringe = .25 * Math.cos(angle * 2 - .55) - .10 * Math.sin(angle * 5);
    const latitude = .002 + v * (2.08 - front * (.73 + fringe));
    const strand = 1 + Math.sin(angle * 11 + latitude * 3) * .035 * v
      + Math.sin(angle * 4 - latitude * 2) * .036;
    return [
      .342 * Math.sin(angle) * Math.sin(latitude) * strand - .045 * (1 - v),
      1.78 + .355 * Math.cos(latitude) + Math.sin(angle * 7) * .048 * v ** 3,
      -.024 + .318 * Math.cos(angle) * Math.sin(latitude) * strand,
    ];
  }, 4, 36);
  oval(-.1, 1.997, .087, .223, .117, .228, 4, -.105);
  oval(0, 1.64, .278, .048, .046, .052, 0);
  oval(0, 1.535, .256, .081, .012, .023, 5, 0, .025);
  tube([[0, -.12, .37, .22], [0, -.29, .46, .25], [0, -.43, .43, .22], [0, -.54, .37, .16]], 3);

  for (const side of [-1, 1]) {
    oval(side * .296, 1.65, .01, .062, .085, .069, 0, side * .012);
    oval(side * .113, 1.728, .264, .025, .035, .018, 5, side * .002);
    oval(side * .109 - .006, 1.74, .280, .007, .008, .005, 6);
    oval(side * .115, 1.795, .265, .043, .01, .018, 4, side * .005);
    tube([[.36 * side, 1.015, .145, .17], [.49 * side, .99, .177, .197],
      [.61 * side, .89, .185, .191], [.70 * side, .76, .169, .175],
      [.755 * side, .665, .152, .156], [.76 * side, .65, .142, .147]], 2);
    tube([[.60 * side, .91, .135, .15], [.73 * side, .70, .124, .133],
      [.80 * side, .48, .105, .104], [.84 * side, .31, .09, .099],
      [.90 * side, .09, .068, .074], [.917 * side, -.04, .062, .063],
      [.93 * side, -.13, .074, .06], [.95 * side, -.25, .052, .046], [.955 * side, -.29, .005, .007]], 0);
    tube([[.20 * side, -.38, .23, .235], [.235 * side, -.60, .205, .215],
      [.26 * side, -.74, .181, .19], [.275 * side, -.96, .157, .155],
      [.302 * side, -1.15, .158, .163], [.323 * side, -1.41, .145, .152],
      [.34 * side, -1.64, .134, .137], [.34 * side, -1.66, .125, .13]], 3);
    surface(vertices, (u, v) => {
      const [y, width, depth, z] = profile([[-1.59, .101, .125, 0], [-1.68, .14, .183, .061],
        [-1.74, .157, .224, .079], [-1.79, .149, .217, .079], [-1.805, .012, .02, .079]], v);
      return [.34 * side + width * Math.sin(u * fullTurn), y, z + depth * Math.cos(u * fullTurn)];
    }, 6, 28);
  }
  model = new Float32Array(vertices);
  return model;
}
