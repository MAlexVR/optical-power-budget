import { points, project, stageLabelPositions, type Point3 } from './geometry';

/**
 * Decorative street scenery behind (Ground) and in front of (Foreground) the network equipment.
 * Everything is deterministic and projected through `project`, so server and client markup match.
 * The scene is laid out in road coordinates: `t` runs along the street, `s` across it
 * (0 = far kerb, ~0.82 = near kerb, negative = behind the pole line, > 0.82 = near side).
 */
const ORIGIN = [-55, 70] as const;
const ALONG = [955, -478] as const;
const ACROSS = [30, 59] as const;

/** World point of road coordinates (t along the street, s across it) at height z. */
export const at = (t: number, s: number, z = 0): Point3 => [
  ORIGIN[0] + ALONG[0] * t + ACROSS[0] * s,
  ORIGIN[1] + ALONG[1] * t + ACROSS[1] * s,
  z,
];
const screen = (t: number, s: number, z = 0) => project(at(t, s, z));
const n = (value: number) => Math.round(value * 100) / 100;
const quad = (t0: number, t1: number, s0: number, s1: number, z = 0) =>
  points([at(t0, s0, z), at(t1, s0, z), at(t1, s1, z), at(t0, s1, z)]);
/** Vertical face standing on the line s = s0 (visible from the camera when it faces +s). */
const faceAcross = (t0: number, t1: number, s: number, z0: number, z1: number) =>
  points([at(t0, s, z0), at(t1, s, z0), at(t1, s, z1), at(t0, s, z1)]);
/** Vertical face standing on the line t = t0 (visible from the camera when it faces +t). */
const faceAlong = (t: number, s0: number, s1: number, z0: number, z1: number) =>
  points([at(t, s0, z0), at(t, s1, z0), at(t, s1, z1), at(t, s0, z1)]);
const polyline = (vertices: readonly Point3[]) =>
  vertices.map((v, i) => `${i ? 'L' : 'M'}${project(v).join(' ')}`).join(' ');

const T0 = -0.04;
const T1 = 1.04;
const FAR_EDGE = -1.9;
/** Yard (buildings stand here) ends at the far sidewalk; the road lies entirely in front of them. */
const YARD_END = 1.2;
const ROAD_FAR = 1.5;
const ROAD_NEAR = 2.3;
const NEAR_WALK_END = 2.8;
const NEAR_EDGE = 3.2;
const SIDEWALK_Z = 2.4;

/** Ground footprints (world x, y) of the two buildings, measured from scene-parts.tsx. */
export const buildingFootprints = {
  central: [
    [-40, -40],
    [90, -40],
    [90, 60],
    [-40, 60],
  ],
  house: [
    [778, -427],
    [932, -427],
    [932, -338],
    [778, -338],
  ],
} as const satisfies Record<string, readonly (readonly [number, number])[]>;

/** The asphalt as a world-space polygon (z dropped). */
export const asphaltPolygon: readonly (readonly [number, number])[] = [
  [at(-0.04, ROAD_FAR)[0], at(-0.04, ROAD_FAR)[1]],
  [at(1.04, ROAD_FAR)[0], at(1.04, ROAD_FAR)[1]],
  [at(1.04, ROAD_NEAR)[0], at(1.04, ROAD_NEAR)[1]],
  [at(-0.04, ROAD_NEAR)[0], at(-0.04, ROAD_NEAR)[1]],
];

/** Road coordinates (t along, s across) of a world point; the inverse of `at`. */
export function roadCoords(x: number, y: number): readonly [number, number] {
  const px = x - ORIGIN[0];
  const py = y - ORIGIN[1];
  const det = ALONG[0] * ACROSS[1] - ALONG[1] * ACROSS[0];
  return [(px * ACROSS[1] - py * ACROSS[0]) / det, (ALONG[0] * py - ALONG[1] * px) / det];
}

export const ROAD_CLEARANCE_UNITS = Math.hypot(...ACROSS) * (ROAD_FAR - 1.16);

type Canopy = { id: 'green' | 'olive' | 'teal'; dark: string; mid: string; light: string };
const canopies: readonly Canopy[] = [
  { id: 'green', dark: '#3f7d55', mid: '#5fa76b', light: '#8cc97f' },
  { id: 'olive', dark: '#4d7f48', mid: '#76ae56', light: '#a8d172' },
  { id: 'teal', dark: '#37776a', mid: '#55a08a', light: '#86c8ae' },
];

/** Round leaf mass with a shaded base and a highlight towards the light (up-left). */
function Blob({
  cx,
  cy,
  rx,
  ry,
  tone,
}: {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  tone: Canopy;
}) {
  return (
    <g>
      <ellipse cx={n(cx)} cy={n(cy)} rx={n(rx)} ry={n(ry)} fill={tone.dark} />
      <ellipse
        cx={n(cx - rx * 0.16)}
        cy={n(cy - ry * 0.2)}
        rx={n(rx * 0.84)}
        ry={n(ry * 0.8)}
        fill={tone.mid}
      />
      <ellipse
        cx={n(cx - rx * 0.32)}
        cy={n(cy - ry * 0.42)}
        rx={n(rx * 0.46)}
        ry={n(ry * 0.4)}
        fill={tone.light}
      />
    </g>
  );
}

const treeLayouts: readonly {
  trunk: number;
  blobs: readonly (readonly [number, number, number, number])[];
}[] = [
  {
    trunk: 38,
    blobs: [
      [0, -72, 26, 22],
      [-17, -50, 24, 20],
      [17, -48, 24, 20],
    ],
  },
  {
    trunk: 34,
    blobs: [
      [0, -94, 18, 22],
      [-6, -66, 22, 24],
      [7, -46, 22, 20],
    ],
  },
  {
    trunk: 32,
    blobs: [
      [0, -76, 26, 20],
      [-25, -46, 22, 17],
      [25, -46, 22, 17],
      [0, -56, 24, 20],
    ],
  },
];

export type TreeSpec = { t: number; s: number; size?: number; variant?: 0 | 1 | 2 };

/** Screen-space box (x0, y0, x1, y1) a tree occupies, used to keep scenery clear of captions. */
export function treeBox({ t, s, size = 1 }: TreeSpec): readonly [number, number, number, number] {
  const [px, py] = screen(t, s);
  return [n(px - 42 * size), n(py - 122 * size), n(px + 42 * size), n(py + 8)];
}

/** Trunk plus overlapping canopy blobs and a soft ground shadow; (t, s) is the trunk base. */
export function Tree({ t, s, size = 1, variant = 0 }: TreeSpec) {
  const [px, py] = screen(t, s);
  const layout = treeLayouts[variant]!;
  const tone = canopies[variant]!;
  const h = layout.trunk * size;
  const w = 4.4 * size;
  return (
    <g data-env="tree">
      <ellipse
        cx={n(px + 14 * size)}
        cy={n(py + 2)}
        rx={n(36 * size)}
        ry={n(10 * size)}
        fill="#2f4a3a"
        fillOpacity={0.16}
      />
      <path
        d={`M${n(px - w)} ${py}L${n(px - w * 0.55)} ${n(py - h)}H${px}V${py}Z`}
        fill="#8a6247"
      />
      <path
        d={`M${px} ${py}V${n(py - h)}H${n(px + w * 0.55)}L${n(px + w)} ${py}Z`}
        fill="#b98a64"
      />
      {layout.blobs.map(([dx, dy, rx, ry], index) => (
        <Blob
          key={index}
          cx={px + dx * size}
          cy={py + dy * size}
          rx={rx * size}
          ry={ry * size}
          tone={tone}
        />
      ))}
    </g>
  );
}

/** Low rounded bush made of two or three overlapping blobs. */
export function Shrub({ t, s, size = 1, variant = 1 }: TreeSpec) {
  const [px, py] = screen(t, s);
  const tone = canopies[variant]!;
  return (
    <g data-env="shrub">
      <ellipse
        cx={n(px + 6 * size)}
        cy={n(py + 1)}
        rx={n(21 * size)}
        ry={n(5.5 * size)}
        fill="#2f4a3a"
        fillOpacity={0.16}
      />
      <Blob cx={px - 9 * size} cy={py - 8 * size} rx={14 * size} ry={10 * size} tone={tone} />
      <Blob cx={px + 8 * size} cy={py - 11 * size} rx={14 * size} ry={11 * size} tone={tone} />
    </g>
  );
}

export function shrubBox({ t, s, size = 1 }: TreeSpec): readonly [number, number, number, number] {
  const [px, py] = screen(t, s);
  return [n(px - 26 * size), n(py - 27 * size), n(px + 26 * size), n(py + 6)];
}

/** Fixed blossom palette (decorative only): petal and heart colours. */
const BLOSSOMS = [
  { petal: '#d9453f', heart: '#f6d55c' },
  { petal: '#f2c230', heart: '#d9822b' },
  { petal: '#ec7fa8', heart: '#f6d55c' },
  { petal: '#ffffff', heart: '#e8a93a' },
  { petal: '#8a63c9', heart: '#f6d55c' },
] as const;
const BLOOM_SLOTS = [
  [-12, 1],
  [-6, -3],
  [-1, 3],
  [5, -2],
  [10, 2],
  [14, -3],
  [-8, 5],
  [2, -5],
  [8, 5],
] as const;

/** Decorative cluster of tiny blossoms on short stems; colours are fixed, never data. */
export function FlowerBed({
  t,
  s,
  z = 0,
  count = 6,
  hue = 0,
}: {
  t: number;
  s: number;
  z?: number;
  count?: number;
  hue?: number;
}) {
  const [px, py] = screen(t, s, z);
  const slots = BLOOM_SLOTS.slice(0, count);
  const stems = slots
    .map(([dx, dy]) => `M${n(px + dx)} ${n(py + dy + 1)}V${n(py + dy - 6)}`)
    .join('');
  const circle = (cx: number, cy: number, r: number) =>
    `M${n(cx - r)} ${n(cy)}a${r} ${r} 0 1 0 ${n(2 * r)} 0a${r} ${r} 0 1 0 ${n(-2 * r)} 0Z`;
  const petals = BLOSSOMS.map((blossom, colour) => ({
    blossom,
    d: slots
      .map(([dx, dy], i) =>
        (i + hue) % BLOSSOMS.length === colour ? circle(px + dx, py + dy - 8, 2.7) : '',
      )
      .join(''),
  })).filter((group) => group.d);
  return (
    <g data-env="flowers">
      <ellipse cx={px} cy={n(py + 1)} rx={17} ry={4} fill="#5fa76b" />
      <path d={stems} stroke="#4c8a50" strokeWidth={0.9} fill="none" />
      {petals.map(({ blossom, d }) => (
        <path key={blossom.petal} d={d} fill={blossom.petal} stroke="#c9d1d6" strokeWidth={0.3} />
      ))}
      <path d={slots.map(([dx, dy]) => circle(px + dx, py + dy - 8, 1)).join('')} fill="#e8923a" />
    </g>
  );
}

export function flowerBox({ t, s, z = 0 }: { t: number; s: number; z?: number }) {
  const [px, py] = screen(t, s, z);
  return [n(px - 20), n(py - 16), n(px + 20), n(py + 6)] as const;
}

/** Park bench: slab seat, backrest and two legs, lying along the street. */
export function Bench({ t, s }: { t: number; s: number }) {
  const z = SIDEWALK_Z;
  const t1 = t + 0.045;
  const s1 = s + 0.1;
  return (
    <g data-env="bench">
      <polygon points={faceAcross(t, t1, s1, z, z + 6)} fill="#7a5a44" />
      <polygon points={faceAlong(t, s, s1, z, z + 6)} fill="#5f4534" />
      <polygon points={faceAcross(t, t1, s, z + 8, z + 18)} fill="#b98a64" />
      <polygon points={faceAlong(t1, s, s1, z + 6, z + 8)} fill="#8a6247" />
      <polygon points={quad(t, t1, s, s1, z + 8)} fill="#d3a679" />
    </g>
  );
}

export function benchBox({ t, s }: { t: number; s: number }) {
  const [px, py] = screen(t + 0.022, s + 0.05, SIDEWALK_Z);
  return [n(px - 34), n(py - 26), n(px + 34), n(py + 8)] as const;
}

export function Planter({ t, s, hue = 0 }: { t: number; s: number; hue?: number }) {
  const along = 0.04;
  const across = 0.28;
  const z = SIDEWALK_Z;
  const height = 11;
  const t1 = t + along;
  const s1 = s + across;
  return (
    <g data-env="planter">
      <polygon points={faceAcross(t, t1, s1, z, z + height)} fill="#d6c4a6" />
      <polygon points={faceAlong(t1, s, s1, z, z + height)} fill="#bda985" />
      <polygon points={quad(t, t1, s, s1, z + height)} fill="#e9dcc4" />
      <polygon
        points={quad(t + 0.004, t1 - 0.004, s + 0.03, s1 - 0.03, z + height + 0.2)}
        fill="#6b5a45"
      />
      <FlowerBed t={t + along / 2} s={s + across / 2} z={z + height} count={7} hue={hue} />
    </g>
  );
}

export function planterBox({ t, s }: { t: number; s: number }) {
  const [px, py] = screen(t + 0.02, s + 0.14, SIDEWALK_Z);
  return [n(px - 30), n(py - 30), n(px + 30), n(py + 14)] as const;
}

/** Street lamp: slim pole, curved arm and a warm lantern head. */
export function StreetLamp({ t, s, height = 98 }: { t: number; s: number; height?: number }) {
  const [px, py] = screen(t, s, SIDEWALK_Z);
  const top = n(py - height);
  return (
    <g data-env="lamp">
      <ellipse cx={n(px + 5)} cy={py} rx={9} ry={3} fill="#2f3a40" fillOpacity={0.18} />
      <path d={`M${px} ${py}V${top}`} stroke="#5c6d7b" strokeWidth={3} strokeLinecap="round" />
      <path
        d={`M${px} ${top}Q${px} ${n(top - 12)} ${n(px + 14)} ${n(top - 12)}`}
        fill="none"
        stroke="#5c6d7b"
        strokeWidth={2.4}
        strokeLinecap="round"
      />
      <ellipse cx={n(px + 17)} cy={n(top - 9)} rx={7.5} ry={4} fill="#fff1b8" stroke="#8d9aa5" />
    </g>
  );
}

export function lampBox({ t, s, height = 98 }: { t: number; s: number; height?: number }) {
  const [px, py] = screen(t, s, SIDEWALK_Z);
  return [n(px - 6), n(py - height - 24), n(px + 26), n(py + 4)] as const;
}

/** Short posts that keep vehicles off the footway. */
export function Bollard({ t, s }: { t: number; s: number }) {
  const [px, py] = screen(t, s, SIDEWALK_Z);
  return (
    <g data-env="bollard">
      <ellipse cx={n(px + 4)} cy={py} rx={7} ry={2.4} fill="#2f3a40" fillOpacity={0.2} />
      <path d={`M${n(px - 3.6)} ${py}V${n(py - 17)}H${px}V${py}Z`} fill="#58646e" />
      <path d={`M${px} ${py}V${n(py - 17)}H${n(px + 3.6)}V${py}Z`} fill="#7b8893" />
      <rect x={n(px - 3.6)} y={n(py - 12)} width={7.2} height={3} fill="#f2c230" />
      <ellipse cx={px} cy={n(py - 17)} rx={3.6} ry={1.7} fill="#a9b4bd" />
    </g>
  );
}

export function bollardBox({ t, s }: { t: number; s: number }) {
  const [px, py] = screen(t, s, SIDEWALK_Z);
  return [n(px - 8), n(py - 20), n(px + 10), n(py + 4)] as const;
}

/** Continuous clipped hedge: a green prism with leafy bumps along its top. */
function Hedge({
  t0,
  t1,
  s0,
  s1,
  bumps,
}: {
  t0: number;
  t1: number;
  s0: number;
  s1: number;
  bumps: number;
}) {
  const height = 15;
  return (
    <g data-env="hedge">
      <polygon points={faceAcross(t0, t1, s1, 0, height)} fill="#3f7d55" />
      <polygon points={faceAlong(t1, s0, s1, 0, height)} fill="#2f6445" />
      <polygon points={quad(t0, t1, s0, s1, height)} fill="#5fa76b" />
      {Array.from({ length: bumps }, (_, i) => {
        const [bx, by] = screen(t0 + ((i + 0.5) * (t1 - t0)) / bumps, (s0 + s1) / 2, height);
        return (
          <ellipse key={i} cx={bx} cy={by} rx={11} ry={5.5} fill={i % 2 ? '#78b873' : '#6bb06c'} />
        );
      })}
    </g>
  );
}

const farTrees: readonly TreeSpec[] = [
  { t: 0.05, s: -1.5, size: 1.05, variant: 0 },
  { t: 0.165, s: -1.3, size: 0.9, variant: 1 },
  { t: 0.28, s: -1.65, size: 1.1, variant: 2 },
  { t: 0.395, s: -1.3, size: 0.95, variant: 0 },
  { t: 0.51, s: -1.6, size: 1.05, variant: 1 },
  { t: 0.625, s: -1.3, size: 0.9, variant: 2 },
  { t: 0.74, s: -1.7, size: 1.1, variant: 0 },
];
const nearTrees: readonly TreeSpec[] = [
  { t: 0.3, s: 3.08, size: 0.72, variant: 2 },
  { t: 0.53, s: 3.08, size: 0.72, variant: 0 },
];
/** Shrubs come in groups of two or three, never alone. */
const lawnShrubs: readonly TreeSpec[] = [
  { t: 0.12, s: 3.04, size: 0.9, variant: 1 },
  { t: 0.15, s: 3.12, size: 1, variant: 2 },
  { t: 0.18, s: 3.04, size: 0.85, variant: 0 },
  { t: 0.67, s: 3.04, size: 0.95, variant: 1 },
  { t: 0.7, s: 3.12, size: 0.85, variant: 0 },
  { t: 0.76, s: 3.04, size: 0.9, variant: 2 },
  { t: 0.79, s: 3.1, size: 1, variant: 1 },
];
const planters = [
  { t: 0.3, s: 1.22, hue: 0 },
  { t: 0.15, s: 2.38, hue: 1 },
  { t: 0.61, s: 2.38, hue: 2 },
  { t: 0.76, s: 2.38, hue: 4 },
];
const benches = [
  { t: 0.215, s: 2.52 },
  { t: 0.69, s: 2.52 },
];
const lamps = [
  { t: 0.08, s: -0.25 },
  { t: 0.22, s: -0.25 },
];
const bollards = [
  { t: 0.03, s: 2.36 },
  { t: 0.8, s: 2.36 },
];
/** Flowerbeds on the lawn strips (z=0) in front of the hedge and along the near lawn. */
const flowerBeds = [
  { t: 0.24, s: -0.85, count: 7, hue: 1 },
  { t: 0.5, s: -0.85, count: 6, hue: 3 },
  { t: 0.7, s: -0.85, count: 7, hue: 0 },
  { t: 0.22, s: 3.12, count: 5, hue: 2 },
  { t: 0.6, s: 3.14, count: 5, hue: 4 },
  { t: 0.95, s: 3.1, count: 5, hue: 1 },
];

/** Pedestrian corridor of the zebra crossing: the bars plus ~12 units either side, kerb to kerb. */
export const crosswalkClearance = {
  t: [0.381, 0.474],
  s: [1.1, 3.2],
} as const;

type Footprint = { kind: string; t0: number; t1: number; s0: number; s1: number };
const around = (kind: string, t: number, s: number, dt: number, ds: number): Footprint => ({
  kind,
  t0: t - dt,
  t1: t + dt,
  s0: s - ds,
  s1: s + ds,
});
/** Ground footprint of every decorative item in road coordinates (canopies included). */
export const environmentFootprints: readonly Footprint[] = [
  ...farTrees.map((e) => around('tree', e.t, e.s, 0.036 * (e.size ?? 1), 0.1)),
  ...nearTrees.map((e) => around('tree', e.t, e.s, 0.036 * (e.size ?? 1), 0.1)),
  ...lawnShrubs.map((e) => around('shrub', e.t, e.s, 0.024 * (e.size ?? 1), 0.06)),
  ...planters.map((e) => ({ kind: 'planter', t0: e.t, t1: e.t + 0.04, s0: e.s, s1: e.s + 0.28 })),
  ...benches.map((e) => ({ kind: 'bench', t0: e.t, t1: e.t + 0.045, s0: e.s, s1: e.s + 0.1 })),
  ...lamps.map((e) => around('lamp', e.t, e.s, 0.02, 0.05)),
  ...bollards.map((e) => around('bollard', e.t, e.s, 0.01, 0.04)),
  ...flowerBeds.map((e) => around('flowers', e.t, e.s, 0.017, 0.06)),
];

const byDepth = <T extends { t: number; s: number }>(items: readonly T[]) =>
  [...items].sort((a, b) => screen(a.t, a.s)[1] - screen(b.t, b.s)[1]);

/** Every tall piece of scenery with its screen box; none may touch a stage caption. */
export const environmentBoxes: readonly {
  kind: string;
  box: readonly [number, number, number, number];
}[] = [
  ...farTrees.map((tree) => ({ kind: 'tree', box: treeBox(tree) })),
  ...nearTrees.map((tree) => ({ kind: 'tree', box: treeBox(tree) })),
  ...lawnShrubs.map((shrub) => ({ kind: 'shrub', box: shrubBox(shrub) })),
  ...planters.map((p) => ({ kind: 'planter', box: planterBox(p) })),
  ...lamps.map((p) => ({ kind: 'lamp', box: lampBox(p) })),
  ...bollards.map((p) => ({ kind: 'bollard', box: bollardBox(p) })),
  ...benches.map((p) => ({ kind: 'bench', box: benchBox(p) })),
  ...flowerBeds.map((p) => ({ kind: 'flowers', box: flowerBox(p) })),
];

/** Conservative caption rectangle for a stage label and its loss line. */
export const captionBoxes = Object.values(stageLabelPositions).map(
  ([x, y]) => [x - 110, y - 18, x + 110, y + 26] as const,
);

const ZEBRA_START = 0.393;
const ZEBRA_STEP = 0.0125;
const ZEBRA_BARS = 6;

function Crosswalk() {
  return (
    <g data-env="crosswalk">
      {Array.from({ length: ZEBRA_BARS }, (_, i) => {
        const t = ZEBRA_START + i * ZEBRA_STEP;
        return (
          <polygon
            key={i}
            points={quad(t, t + ZEBRA_STEP * 0.52, ROAD_FAR + 0.08, ROAD_NEAR - 0.06)}
            fill="#f4f7f9"
          />
        );
      })}
    </g>
  );
}

function paving(s0: number, s1: number, step: number, z: number) {
  const joints: string[] = [];
  for (let t = 0; t <= 1.0001; t += step) {
    joints.push(polyline([at(n(t), s0, z), at(n(t), s1, z)]));
  }
  return joints.join('');
}

/** Lawn, hedge, sidewalks, kerbs, asphalt road with markings and the trees behind the poles. */
export function Ground() {
  return (
    <g aria-hidden="true" pointerEvents="none" data-scene-environment="ground">
      {/* Slab edges give the street a little thickness. */}
      <polygon points={faceAcross(T0, T1, NEAR_EDGE, -9, 0)} fill="#b9c8ae" />
      <polygon points={faceAlong(T1, FAR_EDGE, NEAR_EDGE, -9, 0)} fill="#a7b89c" />
      {/* Lawn (mown bands) with the buildings' yards; the street lies in front of it. */}
      <polygon points={quad(T0, T1, FAR_EDGE, -1.45)} fill="#c7ddb9" />
      <polygon points={quad(T0, T1, -1.45, -0.95)} fill="#d3e6c7" />
      <polygon points={quad(T0, T1, -0.95, YARD_END)} fill="#dcebd0" />
      {byDepth(farTrees).map((tree) => (
        <Tree key={`${tree.t}-${tree.s}`} {...tree} />
      ))}
      <Hedge t0={0.2} t1={0.8} s0={-1.07} s1={-0.97} bumps={12} />
      {/* Short paved paths from each building to the sidewalk. */}
      <polygon
        points={points([
          [13, 58, 0.3],
          [37, 58, 0.3],
          [37, 126, 0.3],
          [13, 126, 0.3],
        ])}
        fill="#e9ebe6"
      />
      <polygon
        points={points([
          [843, -340, 0.3],
          [867, -340, 0.3],
          [867, -290, 0.3],
          [843, -290, 0.3],
        ])}
        fill="#e9ebe6"
      />
      {/* Far sidewalk with paving joints and its kerb. */}
      <polygon points={quad(T0, T1, YARD_END, ROAD_FAR, SIDEWALK_Z)} fill="#e9ebe6" />
      <path
        d={paving(YARD_END, ROAD_FAR, 0.04, SIDEWALK_Z)}
        stroke="#d3d8d4"
        strokeWidth={0.8}
        fill="none"
      />
      <polygon points={faceAcross(T0, T1, ROAD_FAR, 0, SIDEWALK_Z)} fill="#aab3b8" />
      <path
        d={polyline([at(T0, ROAD_FAR, SIDEWALK_Z), at(T1, ROAD_FAR, SIDEWALK_Z)])}
        stroke="#ffffff"
        strokeWidth={1.2}
        fill="none"
      />
      {/* Asphalt road. */}
      <polygon points={quad(T0, T1, ROAD_FAR, ROAD_NEAR)} fill="#b3bcc4" />
      <polygon points={quad(T0, T1, ROAD_FAR, ROAD_FAR + 0.07)} fill="#8f9aa4" fillOpacity={0.5} />
      <path
        d={polyline([at(T0, ROAD_FAR + 0.06, 0.1), at(T1, ROAD_FAR + 0.06, 0.1)])}
        stroke="#f4f7f9"
        strokeWidth={1.4}
        fill="none"
      />
      <path
        d={polyline([at(T0, ROAD_NEAR - 0.06, 0.1), at(T1, ROAD_NEAR - 0.06, 0.1)])}
        stroke="#f4f7f9"
        strokeWidth={1.4}
        fill="none"
      />
      {/* The centre line stops before the two lower captions, which sit on the asphalt. */}
      <path
        d={polyline([
          at(T0, (ROAD_FAR + ROAD_NEAR) / 2, 0.1),
          at(0.8, (ROAD_FAR + ROAD_NEAR) / 2, 0.1),
        ])}
        stroke="#ffffff"
        strokeWidth={2.2}
        strokeDasharray="16 12"
        fill="none"
      />
      <Crosswalk />
      {/* Near sidewalk, its outer kerb and the near lawn. */}
      <polygon points={quad(T0, T1, ROAD_NEAR, NEAR_WALK_END, SIDEWALK_Z)} fill="#eceee9" />
      <path
        d={paving(ROAD_NEAR, NEAR_WALK_END, 0.04, SIDEWALK_Z)}
        stroke="#d3d8d4"
        strokeWidth={0.8}
        fill="none"
      />
      <path
        d={polyline([at(T0, ROAD_NEAR, SIDEWALK_Z), at(T1, ROAD_NEAR, SIDEWALK_Z)])}
        stroke="#aab3b8"
        strokeWidth={1.6}
        fill="none"
      />
      <polygon points={faceAcross(T0, T1, NEAR_WALK_END, 0, SIDEWALK_Z)} fill="#aab3b8" />
      <polygon points={quad(T0, T1, NEAR_WALK_END, NEAR_EDGE)} fill="#d7e8c9" />
      {flowerBeds.map((bed) => (
        <FlowerBed key={`${bed.t}-${bed.s}`} {...bed} />
      ))}
      {planters.map((planter) => (
        <Planter key={`${planter.t}-${planter.s}`} {...planter} />
      ))}
      {benches.map((bench) => (
        <Bench key={bench.t} {...bench} />
      ))}
      {byDepth([
        ...lawnShrubs.map((spec) => ({ ...spec, kind: 'shrub' as const })),
        ...nearTrees.map((spec) => ({ ...spec, kind: 'tree' as const })),
      ]).map(({ kind, ...spec }) =>
        kind === 'tree' ? (
          <Tree key={`${spec.t}-${spec.s}`} {...spec} />
        ) : (
          <Shrub key={`${spec.t}-${spec.s}`} {...spec} />
        ),
      )}
      {lamps.map((lamp) => (
        <StreetLamp key={lamp.t} {...lamp} />
      ))}
    </g>
  );
}

/** Small pieces drawn after the equipment; none touches a caption, a cable or a stage. */
export function Foreground() {
  return (
    <g aria-hidden="true" pointerEvents="none" data-scene-environment="foreground">
      {bollards.map((bollard) => (
        <Bollard key={bollard.t} {...bollard} />
      ))}
    </g>
  );
}
