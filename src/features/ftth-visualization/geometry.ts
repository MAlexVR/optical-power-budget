/** One projection keeps equipment, support hardware and cable terminals aligned. */
export type Point3 = readonly [number, number, number];
export type Point2 = readonly [number, number];

/** Rounded so server and browser trigonometry serialise identical markup (no hydration drift). */
const round = (value: number) => Math.round(value * 100) / 100;

export function project([x, y, z]: Point3): Point2 {
  return [round(100 + ((x - y) * Math.sqrt(3)) / 2), round(335 + (x + y) / 2 - z)];
}

export function points(vertices: readonly Point3[]): string {
  return vertices.map((vertex) => project(vertex).join(',')).join(' ');
}

export function line(vertices: readonly Point3[]): string {
  return vertices
    .map((vertex, index) => `${index ? 'L' : 'M'}${project(vertex).join(' ')}`)
    .join(' ');
}

export const ports = {
  olt: [38, -2, 126],
  odf: [38, -2, 91],
  exit: [72, -12, 114],
  feederPole: [190, -95, 147],
  closureIn: [377, -195, 131],
  plcIn: [410, -195, 131],
  plcOut: [436, -195, 131],
  closureOut: [460, -195, 131],
  distributionPole: [565, -282, 147],
  napIn: [682, -345, 125],
  napOut: [702, -345, 108],
  houseEntry: [797, -357, 103],
  rosette: [812, -357, 92],
  ont: [833, -357, 62],
} as const satisfies Record<string, Point3>;

const f = project(ports.feederPole);
const c = project(ports.closureIn);
const e = project(ports.exit);

// The reserve is an excursion of this single cable, not a second cable or branch.
export const feederPath = `M${e[0]} ${e[1]} Q${(e[0] + f[0]) / 2} ${f[1] + 21} ${f[0]} ${f[1]} C${f[0] + 15} ${f[1] + 7} ${f[0] + 37} ${f[1] + 16} ${f[0] + 37} ${f[1] + 45} C${f[0] + 37} ${f[1] + 82} ${f[0] - 4} ${f[1] + 82} ${f[0] - 4} ${f[1] + 45} C${f[0] - 4} ${f[1] + 20} ${f[0] + 15} ${f[1] + 14} ${f[0] + 17} ${f[1] + 3} Q${(f[0] + c[0]) / 2} ${c[1] + 20} ${c[0]} ${c[1]}`;

export const centralPath = line([ports.olt, ports.odf, ports.exit]);
export const closurePath = line([ports.closureIn, ports.plcIn, ports.plcOut, ports.closureOut]);
const d = project(ports.distributionPole);
const co = project(ports.closureOut);
const ni = project(ports.napIn);
export const distributionPath = `M${co[0]} ${co[1]} Q${(co[0] + d[0]) / 2} ${d[1] + 21} ${d[0]} ${d[1]} Q${(d[0] + ni[0]) / 2} ${ni[1] + 24} ${ni[0]} ${ni[1]}`;
export const napPath = line([ports.napIn, [690, -345, 117], ports.napOut]);
const no = project(ports.napOut);
const h = project(ports.houseEntry);
export const dropPath = `M${no[0]} ${no[1]} Q${(no[0] + h[0]) / 2} ${Math.max(no[1], h[1]) + 24} ${h[0]} ${h[1]}`;
export const homePath = line([ports.houseEntry, ports.rosette, [812, -357, 62], ports.ont]);

export const routePaths = {
  central: centralPath,
  feeder: feederPath,
  closure: closurePath,
  distribution: distributionPath,
  nap: napPath,
  drop: dropPath,
  home: homePath,
};

export const selectedRoute = [
  centralPath,
  feederPath,
  closurePath,
  distributionPath,
  napPath,
  dropPath,
  homePath,
]
  .map((path, index) => (index ? path.replace(/^M/, 'L') : path))
  .join(' ');

/** Where each stage caption is drawn (title baseline); the scenery keeps clear of these spots. */
export const stageLabelPositions: Record<keyof typeof routePaths, readonly [number, number]> = {
  central: [135, 435],
  feeder: [348, 419],
  closure: [660, 489],
  distribution: [826, 520],
  nap: [990, 566],
  drop: [1090, 640],
  home: [1262, 684],
};

export function routesFor(secondSplitter: boolean) {
  return {
    ...routePaths,
    nap: secondSplitter
      ? line([ports.napIn, [686, -345, 127], [698, -345, 127], ports.napOut])
      : napPath,
  };
}

export function continuousRoute(paths: Record<keyof typeof routePaths, string>): string {
  return Object.values(paths)
    .map((path, index) => (index ? path.replace(/^M/, 'L') : path))
    .join(' ');
}
