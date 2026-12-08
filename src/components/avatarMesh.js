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
    [1.26, .17, .15], [1.20, .31, .19], [1.14, .50, .235], [1.00, .56, .285],
    [.80, .53, .31], [.58, .479, .28], [.31, .442, .267], [.06, .46, .28],
    [-.16, .48, .293], [-.30, .49, .296], [-.32, .478, .284],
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

  function oval(x, y, z, width, height, depth, material, tilt = 0) {
    surface(vertices, (u, v) => {
      const latitude = .001 + v * (Math.PI - .002);
      const horizontal = Math.sin(u * fullTurn) * Math.sin(latitude);
      return [
        x + width * horizontal,
        y + height * Math.cos(latitude) + tilt * horizontal,
        z + depth * Math.cos(u * fullTurn) * Math.sin(latitude),
      ];
    }, material, 16);
  }

  tube([[0, 1.48, .123, .126], [0, 1.34, .121, .123], [0, 1.15, .171, .149]], 0);
  surface(vertices, (u, v) => {
    const [y, width, depth, z] = profile([
      [2.11, .001, .002, -.025], [2.077, .173, .187, -.028], [1.981, .262, .261, -.03],
      [1.86, .290, .295, -.026], [1.73, .282, .281, -.017], [1.61, .255, .252, .014],
      [1.505, .203, .220, .041], [1.432, .127, .157, .066], [1.415, .002, .003, .061],
    ], v);
    const theta = u * fullTurn;
    const x = width * Math.sin(theta);
    const front = Math.max(0, Math.cos(theta)) ** 4;
    const nose = .091 * Math.exp(-((x / .046) ** 2) - (((y - 1.658) / .071) ** 2));
    const sockets = .017 * Math.exp(-(((Math.abs(x) - .115) / .073) ** 2) - (((y - 1.725) / .039) ** 2));
    return [x, y, z + depth * Math.cos(theta) + front * (nose - sockets)];
  }, 0);
  tube([[0, -.12, .37, .22], [0, -.29, .455, .258], [0, -.41, .43, .211], [0, -.52, .32, .13]], 3);

  for (const side of [-1, 1]) {
    oval(side * .265, 1.661, -.026, .053, .087, .058, 0, side * .02);
    tube([[.33 * side, 1.012, .145, .17], [.45 * side, .977, .171, .186],
      [.547 * side, .866, .161, .177], [.63 * side, .735, .149, .156],
      [.668 * side, .674, .136, .141], [.678 * side, .652, .129, .133]], 2);
    tube([[.55 * side, .88, .130, .144], [.639 * side, .70, .121, .128],
      [.705 * side, .53, .112, .119], [.738 * side, .335, .097, .095],
      [.774 * side, .17, .085, .092], [.813 * side, -.056, .058, .064],
      [.826 * side, -.15, .069, .049], [.833 * side, -.227, .05, .043], [.835 * side, -.24, .027, .028]], 0);
    for (let dedo = 0; dedo < 4; dedo++) {
      oval(side * (.804 + dedo * .021), -.25 - (dedo === 1 ? .014 : 0), .008,
        .016, .061 - dedo * .009, .025, 0, side * .008);
    }
    oval(side * .773, -.175, .031, .025, .055, .026, 0, side * -.022);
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
