import { line, points, ports, project, type Point3 } from './geometry';
import { NETWORK_STAGE_PALETTE } from '@/lib/network-stages';
import styles from './FtthScene.module.css';

type BoxProps = {
  x: number;
  y: number;
  z?: number;
  width: number;
  depth: number;
  height: number;
  tone?:
    | 'concrete'
    | 'metal'
    | 'dark'
    | 'wall'
    | 'green'
    | 'white'
    | 'wood'
    | 'brick'
    | 'black'
    | 'yellow'
    | 'red';
};

const tones = {
  concrete: ['#d8ddd9', '#b9c2c0', '#a3afad'],
  metal: ['#dbe3e9', '#b7c5d1', '#92a6b7'],
  dark: ['#4b6175', '#32485b', '#21384a'],
  wall: ['#f0ede6', '#dedbd2', '#c4c7c3'],
  green: ['#6aa88b', '#478769', '#31674f'],
  white: ['#ffffff', '#e5ebef', '#c3ced8'],
  wood: ['#e9dcc4', '#d6c4a6', '#bda985'],
  brick: ['#c98f78', '#b0765f', '#945f4b'],
  black: ['#3b4147', '#2a2f34', '#1b1e21'],
  yellow: ['#f6cf3d', '#dcae22', '#b78c14'],
  red: ['#d9534f', '#b93a37', '#8f2b29'],
} as const;

/** Three visible faces share vertices instead of independently positioned artwork. */
function IsoBox({ x, y, z = 0, width: w, depth: d, height: h, tone = 'metal' }: BoxProps) {
  const [top, front, side] = tones[tone];
  return (
    <g stroke="#657b8d" strokeWidth="0.7" strokeLinejoin="round">
      <polygon
        points={points([
          [x, y + d, z],
          [x + w, y + d, z],
          [x + w, y + d, z + h],
          [x, y + d, z + h],
        ])}
        fill={front}
      />
      <polygon
        points={points([
          [x + w, y, z],
          [x + w, y + d, z],
          [x + w, y + d, z + h],
          [x + w, y, z + h],
        ])}
        fill={side}
      />
      <polygon
        points={points([
          [x, y, z + h],
          [x + w, y, z + h],
          [x + w, y + d, z + h],
          [x, y + d, z + h],
        ])}
        fill={top}
      />
    </g>
  );
}

const TAU = Math.PI * 2;
type Rgb = readonly [number, number, number];
const mixColor = (a: Rgb, b: Rgb, t: number) =>
  `rgb(${a.map((value, index) => Math.round(value + (b[index]! - value) * t)).join(',')})`;
const LIGHT: Point3 = [-0.35, 0.45, 0.82];
const lit = (n: Point3) => {
  const length = Math.hypot(...LIGHT);
  return Math.max(0, Math.min(1, (n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) / length));
};
/** The scene camera looks along (1, 1, 1): only faces with a positive component sum are seen. */
const facesCamera = (n: Point3) => n[0] + n[1] + n[2] > 0;

const circlePoints = (cx: number, cy: number, z: number, r: number, n = 24): Point3[] =>
  Array.from({ length: n }, (_, i) => [
    cx + r * Math.cos((i / n) * TAU),
    cy + r * Math.sin((i / n) * TAU),
    z,
  ]);

/** A circular frustum drawn from sampled sections, so shafts read as round and tapered. */
function Frustum({
  cx,
  cy,
  z0,
  z1,
  r0,
  r1,
  dark,
  light,
  rings = [],
}: {
  cx: number;
  cy: number;
  z0: number;
  z1: number;
  r0: number;
  r1: number;
  dark: Rgb;
  light: Rgb;
  rings?: number[];
}) {
  const n = 28;
  const radiusAt = (z: number) => r0 + ((r1 - r0) * (z - z0)) / (z1 - z0);
  const ring = (z: number, r = radiusAt(z)): Point3[] =>
    Array.from({ length: n }, (_, i) => [
      cx + r * Math.cos((i / n) * TAU),
      cy + r * Math.sin((i / n) * TAU),
      z,
    ]);
  const bottom = ring(z0);
  const top = ring(z1);
  const slope = (r0 - r1) / (z1 - z0);
  return (
    <g>
      {bottom.map((_, i) => {
        const a = ((i + 0.5) / n) * TAU;
        const normal: Point3 = [Math.cos(a), Math.sin(a), slope];
        if (!facesCamera(normal)) return null;
        const j = (i + 1) % n;
        const fill = mixColor(dark, light, lit(normal));
        return (
          <polygon
            key={i}
            points={points([bottom[i]!, bottom[j]!, top[j]!, top[i]!])}
            fill={fill}
            stroke={fill}
            strokeWidth={0.5}
          />
        );
      })}
      {rings.map((z) => (
        <polygon
          key={z}
          data-circular-section=""
          points={points(ring(z))}
          fill="none"
          stroke="#7d8d90"
          strokeWidth={0.5}
          strokeOpacity={0.6}
        />
      ))}
      <polygon
        data-circular-section=""
        points={points(top)}
        fill={mixColor(dark, light, 1)}
        stroke="#8b999b"
        strokeWidth={0.5}
      />
    </g>
  );
}

/** Cylinder or frustum lying along the x axis, drawn from sampled sections. */
function XCylinder({
  x0,
  x1,
  yc,
  zc,
  r0,
  r1,
  dark,
  light,
  cap = false,
}: {
  x0: number;
  x1: number;
  yc: number;
  zc: number;
  r0: number;
  r1: number;
  dark: Rgb;
  light: Rgb;
  cap?: boolean;
}) {
  const n = 22;
  const ring = (x: number, r: number): Point3[] =>
    Array.from({ length: n }, (_, i) => [
      x,
      yc + r * Math.cos((i / n) * TAU),
      zc + r * Math.sin((i / n) * TAU),
    ]);
  const a = ring(x0, r0);
  const b = ring(x1, r1);
  const slope = (r0 - r1) / (x1 - x0);
  return (
    <g>
      {a.map((_, i) => {
        const angle = ((i + 0.5) / n) * TAU;
        const normal: Point3 = [slope, Math.cos(angle), Math.sin(angle)];
        if (!facesCamera(normal)) return null;
        const j = (i + 1) % n;
        const fill = mixColor(dark, light, lit(normal));
        return (
          <polygon
            key={i}
            points={points([a[i]!, a[j]!, b[j]!, b[i]!])}
            fill={fill}
            stroke={fill}
            strokeWidth={0.4}
          />
        );
      })}
      <polygon
        data-circular-section=""
        points={points(b)}
        fill={cap ? mixColor(dark, light, 0.35) : mixColor(dark, light, 0.12)}
        stroke="#0d0f11"
        strokeWidth={0.5}
      />
    </g>
  );
}

function Dot({
  at,
  radius = 1.7,
  color = '#52687b',
}: {
  at: Point3;
  radius?: number;
  color?: string;
}) {
  const [cx, cy] = project(at);
  return <circle cx={cx} cy={cy} r={radius} fill={color} />;
}

export function Pole({ x, y }: { x: number; y: number }) {
  const shaftRadius = (z: number) => 8 - ((z - 5) / 170) * 3.4;
  return (
    <g data-equipment="pole">
      <Frustum
        cx={x}
        cy={y}
        z0={0}
        z1={5}
        r0={14}
        r1={13}
        dark={[150, 160, 158]}
        light={[222, 227, 223]}
      />
      <Frustum
        cx={x}
        cy={y}
        z0={5}
        z1={16}
        r0={10.5}
        r1={8.6}
        dark={[140, 152, 150]}
        light={[226, 231, 227]}
      />
      <g data-pole-part="tapered-shaft">
        <Frustum
          cx={x}
          cy={y}
          z0={16}
          z1={175}
          r0={shaftRadius(16)}
          r1={4.6}
          dark={[132, 146, 146]}
          light={[236, 240, 236]}
          rings={[40, 90]}
        />
      </g>
      {/* Climbing steps: galvanised pegs driven through the shaft. */}
      {[36, 56, 76, 96].map((z) => (
        <g key={z}>
          <path
            d={line([
              [x - 3, y + shaftRadius(z) - 1, z],
              [x - 3, y + shaftRadius(z) + 7, z],
            ])}
            stroke="#52646e"
            strokeWidth={2.2}
            strokeLinecap="round"
          />
          <Dot at={[x - 3, y + shaftRadius(z) + 7, z]} radius={1.5} color="#8fa0aa" />
        </g>
      ))}
      {/* Copper earthing conductor stapled down the shaft. */}
      <path
        d={line(
          [20, 60, 100, 140, 168].map((z): Point3 => [
            x + shaftRadius(z) * 0.72,
            y + shaftRadius(z) * 0.72,
            z,
          ]),
        )}
        fill="none"
        stroke="#b8762f"
        strokeWidth={1.3}
      />
      {[40, 80, 120].map((z) => (
        <Dot
          key={z}
          at={[x + shaftRadius(z) * 0.72, y + shaftRadius(z) * 0.72, z]}
          radius={1.1}
          color="#6f5a3f"
        />
      ))}
      <IsoBox
        x={x - 5}
        y={y + shaftRadius(58) - 0.6}
        z={52}
        width={10}
        depth={1.4}
        height={12}
        tone="white"
      />
      <path
        d={line([
          [x - 4, y + shaftRadius(58) + 0.9, 62],
          [x + 4, y + shaftRadius(58) + 0.9, 62],
        ])}
        stroke="#e0a526"
        strokeWidth={2}
      />
      {[110, 143].map((z) => (
        <g key={z} data-pole-part="mounting-band">
          <polygon
            data-circular-section=""
            points={points(circlePoints(x, y, z, shaftRadius(z) + 0.9))}
            fill="none"
            stroke="#697f8b"
            strokeWidth={2.6}
            strokeLinejoin="round"
          />
          <IsoBox
            x={x - 3}
            y={y + shaftRadius(z)}
            z={z - 2.5}
            width={6}
            depth={2.4}
            height={6}
            tone="metal"
          />
          {[-1.6, 1.6].map((dx) => (
            <Dot key={dx} at={[x + dx, y + shaftRadius(z) + 2.6, z]} radius={0.9} color="#334854" />
          ))}
        </g>
      ))}
      <g data-pole-part="crossarm-brace">
        {[-1, 1].map((sign) => (
          <g key={sign}>
            <path
              d={line([
                [x + sign * 6, y - 5, 130],
                [x + sign * 23, y - 5, 146],
              ])}
              fill="none"
              stroke="#5d7280"
              strokeWidth={3}
              strokeLinecap="round"
            />
            <path
              d={line([
                [x + sign * 6, y - 5, 130.8],
                [x + sign * 23, y - 5, 146.8],
              ])}
              fill="none"
              stroke="#c9d4da"
              strokeWidth={0.8}
            />
            <Dot at={[x + sign * 6, y - 5, 130]} radius={1.5} color="#2f4350" />
            <Dot at={[x + sign * 22, y - 5, 145.5]} radius={1.4} color="#2f4350" />
          </g>
        ))}
        {/* Galvanised steel angle with a bolted flange and a mid-span through-bolt. */}
        <IsoBox x={x - 26} y={y - 9} z={145} width={52} depth={7} height={3.2} tone="metal" />
        <IsoBox x={x - 26} y={y - 9} z={148.2} width={52} depth={1.6} height={3} tone="metal" />
        <path
          d={line([
            [x - 25, y - 2, 146.2],
            [x + 26, y - 2, 146.2],
          ])}
          stroke="#ebf0f1"
          strokeWidth={0.8}
        />
        {[-14, 0, 14].map((dx) => (
          <Dot key={dx} at={[x + dx, y - 2.4, 146.6]} radius={0.95} color="#42586a" />
        ))}
        {[-19, 19].map((dx) => (
          <g key={dx}>
            <Frustum
              cx={x + dx}
              cy={y - 5.5}
              z0={149}
              z1={152}
              r0={2.4}
              r1={2.4}
              dark={[88, 100, 108]}
              light={[168, 180, 188]}
            />
            <Frustum
              cx={x + dx}
              cy={y - 5.5}
              z0={152}
              z1={157}
              r0={4}
              r1={2.6}
              dark={[170, 150, 124]}
              light={[247, 238, 224]}
              rings={[153.8, 155.4]}
            />
          </g>
        ))}
      </g>
      <g data-pole-part="cable-clamp">
        <IsoBox x={x - 9} y={y - 3} z={143} width={18} depth={5} height={3} tone="dark" />
        <path
          d={line([
            [x - 8, y, 147],
            [x + 8, y, 147],
          ])}
          stroke="#d9e2e6"
          strokeWidth={4}
          strokeLinecap="round"
        />
        <path
          d={line([
            [x - 8, y, 147],
            [x + 8, y, 147],
          ])}
          stroke="#3f5361"
          strokeWidth={2}
          strokeLinecap="round"
        />
        {[-7, 7].map((dx) => (
          <Dot key={dx} at={[x + dx, y + 2, 145]} radius={0.85} />
        ))}
      </g>
    </g>
  );
}

function Rack() {
  const label = (text: string, at: Point3) => {
    const [lx, ly] = project(at);
    return (
      <text
        x={lx}
        y={ly}
        fontSize={4.6}
        fontWeight={700}
        fill="#e9eef2"
        transform={`rotate(30 ${lx} ${ly})`}
      >
        {text}
      </text>
    );
  };
  return (
    <g>
      <IsoBox x={-6} y={-30} z={6} width={68} depth={36} height={4} tone="dark" />
      <IsoBox x={-4} y={-28} z={10} width={64} depth={32} height={146} tone="dark" />
      <IsoBox x={0} y={-24} z={14} width={54} depth={22} height={134} />
      {/* Fan tray: two axial fans seen from above. */}
      <IsoBox x={0} y={-22} z={148} width={54} depth={20} height={6} tone="dark" />
      {[14, 40].map((fx) => (
        <g key={fx}>
          <polygon
            data-circular-section=""
            points={points(circlePoints(fx, -12, 154.4, 8))}
            fill="#1d2b36"
            stroke="#5b7080"
            strokeWidth={0.7}
          />
          <polygon
            data-circular-section=""
            points={points(circlePoints(fx, -12, 154.6, 2.6, 16))}
            fill="#8ea0ac"
          />
          {[0, 1, 2, 3, 4].map((blade) => {
            const angle = (blade / 5) * TAU;
            return (
              <path
                key={blade}
                d={line([
                  [fx + 2.6 * Math.cos(angle), -12 + 2.6 * Math.sin(angle), 154.7],
                  [fx + 7 * Math.cos(angle + 0.5), -12 + 7 * Math.sin(angle + 0.5), 154.7],
                ])}
                stroke="#6f8494"
                strokeWidth={1.2}
              />
            );
          })}
        </g>
      ))}
      {/* OLT chassis: four line cards with SFP cages and status LEDs. */}
      <IsoBox x={0} y={-22} z={110} width={54} depth={20} height={36} tone="dark" />
      {[0, 1, 2, 3].map((card) => {
        const cx = 3 + card * 12.5;
        return (
          <g key={card}>
            <IsoBox x={cx} y={-4.4} z={113} width={11} depth={2} height={30} tone="white" />
            {[0, 1].map((cage) => (
              <g key={cage}>
                <IsoBox
                  x={cx + 2}
                  y={-5.6}
                  z={130 - cage * 7}
                  width={7}
                  depth={1.6}
                  height={4.6}
                  tone="metal"
                />
                <Dot at={[cx + 4, -3.9, 132.2 - cage * 7]} radius={0.8} color="#2f6fc2" />
                <Dot at={[cx + 7.6, -3.9, 132.2 - cage * 7]} radius={0.8} color="#2f6fc2" />
              </g>
            ))}
            <IsoBox x={cx + 2} y={-5.4} z={115} width={7} depth={1.2} height={3} tone="dark" />
            <Dot at={[cx + 2.6, -3.6, 124]} radius={0.7} color="#58c26e" />
            <Dot at={[cx + 5, -3.6, 124]} radius={0.7} color="#e3a92b" />
            <Dot at={[cx + 7.4, -3.6, 124]} radius={0.7} color="#58c26e" />
          </g>
        );
      })}
      {label('OLT', [3, -2, 140.4])}
      {/* ODF: patch panel with SC/APC adapters and a finger duct for slack. */}
      <IsoBox x={0} y={-22} z={77} width={54} depth={20} height={28} tone="white" />
      {[80, 90].map((z) => (
        <g key={z}>
          {[6, 12, 18, 24, 30, 36, 42, 48].map((ax) => (
            <g key={ax}>
              <IsoBox x={ax - 2} y={-4.6} z={z} width={4} depth={2.4} height={6} tone="green" />
              <Dot at={[ax, -2.1, z + 3]} radius={0.7} color="#1f4a35" />
            </g>
          ))}
        </g>
      ))}
      {label('ODF', [3, -2, 97.4])}
      <IsoBox x={2} y={-6} z={106} width={50} depth={3} height={3} tone="dark" />
      {[6, 14, 22, 30, 38, 46].map((fx) => (
        <path
          key={fx}
          d={line([
            [fx, -2.9, 106],
            [fx, -2.9, 109],
          ])}
          stroke="#a7b6c1"
          strokeWidth={1}
        />
      ))}
      {/* Lower shelves: switch, power shelf and battery unit with vents. */}
      {[43, 61].map((z) => (
        <g key={z}>
          <IsoBox x={2} y={-20} z={z} width={50} depth={18} height={14} tone="dark" />
          {[8, 17, 26, 35, 44].map((x) => (
            <Dot key={x} at={[x, -2, z + 7]} radius={1} />
          ))}
          {[0, 1, 2, 3].map((vent) => (
            <path
              key={vent}
              d={line([
                [28, -1.9, z + 3 + vent * 2.6],
                [49, -1.9, z + 3 + vent * 2.6],
              ])}
              stroke="#5c7080"
              strokeWidth={0.7}
            />
          ))}
        </g>
      ))}
      <IsoBox x={2} y={-20} z={20} width={50} depth={18} height={20} tone="dark" />
      {[0, 1, 2, 3, 4, 5].map((vent) => (
        <path
          key={vent}
          d={line([
            [6, -1.9, 26 + vent * 2.6],
            [48, -1.9, 26 + vent * 2.6],
          ])}
          stroke="#53687a"
          strokeWidth={0.7}
        />
      ))}
      {[3, 51].map((x) => (
        <g key={x}>
          <IsoBox x={x - 1} y={-2} z={14} width={2} depth={2} height={134} tone="dark" />
          {Array.from({ length: 16 }, (_, index) => (
            <Dot key={index} at={[x, 0, 20 + index * 8]} radius={0.7} color="#adbbc6" />
          ))}
        </g>
      ))}
      {[9, 18, 27, 47].map((x, index) => (
        <path
          key={x}
          d={line([
            [x, -1, 126],
            [x, 2 + index * 1.5, 115],
            [x + 3, 3 + index * 1.5, 101],
            [x, -1, 91],
          ])}
          fill="none"
          stroke="#bd9d43"
          strokeWidth={1.1}
          strokeLinejoin="round"
        />
      ))}
      {[-1, 55].map((x) => (
        <Frustum
          key={x}
          cx={x}
          cy={-1}
          z0={0}
          z1={6}
          r0={3}
          r1={2.4}
          dark={[40, 52, 62]}
          light={[120, 134, 144]}
        />
      ))}
    </g>
  );
}

export function Central() {
  return (
    <g>
      <IsoBox x={-40} y={-40} width={130} depth={100} height={6} tone="concrete" />
      {[-20, 0, 20, 40, 60, 80].map((jx) => (
        <path
          key={`jx-${jx}`}
          d={line([
            [jx, -40, 6],
            [jx, 60, 6],
          ])}
          stroke="#bcc6c2"
          strokeWidth={0.6}
        />
      ))}
      {[-20, 0, 20, 40].map((jy) => (
        <path
          key={`jy-${jy}`}
          d={line([
            [-40, jy, 6],
            [90, jy, 6],
          ])}
          stroke="#bcc6c2"
          strokeWidth={0.6}
        />
      ))}
      <IsoBox x={-40} y={-40} z={6} width={130} depth={5} height={167} tone="wall" />
      <IsoBox x={-40} y={-35} z={6} width={5} depth={95} height={167} tone="wall" />
      <Rack />
      <IsoBox x={-40} y={-40} z={168} width={130} depth={5} height={5} tone="wall" />
      <IsoBox x={-40} y={-35} z={168} width={5} depth={95} height={5} tone="wall" />
      {/* Overhead cable tray carries the patch cord from the rack to the wall exit. */}
      <IsoBox x={56} y={-16} z={141} width={22} depth={9} height={2.4} tone="metal" />
      {[60, 66, 72].map((rx) => (
        <path
          key={rx}
          d={line([
            [rx, -16, 143.4],
            [rx, -7, 143.4],
          ])}
          stroke="#7d909c"
          strokeWidth={0.9}
        />
      ))}
      <IsoBox x={61} y={-17} z={106} width={17} depth={12} height={17} tone="dark" />
      <polygon
        data-circular-section=""
        points={points(circlePoints(69.5, -11, 123.4, 6.5))}
        fill="#e3e8ea"
        stroke="#6f8390"
        strokeWidth={0.8}
      />
    </g>
  );
}

/** Rounded plans use the scene projection, including the open lid and its hinge axis. */
function roundedPlan(
  x: number,
  y: number,
  w: number,
  d: number,
  radius: number,
): [number, number][] {
  return [
    [x + w - radius, y + radius],
    [x + w - radius, y + d - radius],
    [x + radius, y + d - radius],
    [x + radius, y + radius],
  ].flatMap(([cx, cy], corner) =>
    Array.from({ length: 9 }, (_, step): [number, number] => {
      const angle = ((-90 + corner * 90 + (step * 90) / 8) * Math.PI) / 180;
      return [cx! + radius * Math.cos(angle), cy! + radius * Math.sin(angle)];
    }),
  );
}

function ShellPlate({
  x,
  y,
  z,
  width,
  depth,
  height,
  radius,
  fill = '#364552',
}: {
  x: number;
  y: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  radius: number;
  fill?: string;
}) {
  const plan = roundedPlan(x, y, width, depth, radius);
  return (
    <g stroke="#1e2b35" strokeWidth={0.7} strokeLinejoin="round">
      <polygon points={points(plan.map(([px, py]) => [px, py, z]))} fill="#192b38" />
      {plan.slice(0, 24).map(([px, py], index) => {
        const next = plan[(index + 1) % plan.length]!;
        return (
          <polygon
            key={index}
            points={points([
              [px, py, z],
              [next[0], next[1], z],
              [next[0], next[1], z + height],
              [px, py, z + height],
            ])}
            fill={index < 9 ? '#24343f' : '#2d3d48'}
            stroke="none"
          />
        );
      })}
      <polygon points={points(plan.map(([px, py]) => [px, py, z + height]))} fill={fill} />
    </g>
  );
}

export function Closure({ ratio }: { ratio: number }) {
  const x0 = 363;
  const x1 = 473;
  const yc = -195;
  const zc = 128;
  const radius = 24;
  const steps = 16;
  const lift = (105 * Math.PI) / 180;
  const hingeY = yc - radius;
  type YZ = readonly [number, number];
  const rotate = ([a, b]: YZ): YZ => [
    a * Math.cos(lift) - b * Math.sin(lift),
    a * Math.sin(lift) + b * Math.cos(lift),
  ];
  const liftPoint = ([y, z]: YZ): YZ => {
    const [dy, dz] = rotate([y - hingeY, z - zc]);
    return [hingeY + dy, zc + dz];
  };
  const lowerAt = (a: number): YZ => [yc - radius * Math.cos(a), zc - radius * Math.sin(a)];
  const upperAt = (a: number): YZ => [yc - radius * Math.cos(a), zc + radius * Math.sin(a)];
  const outerDark: Rgb = [14, 16, 19];
  const outerLight: Rgb = [74, 82, 90];
  const innerDark: Rgb = [30, 34, 38];
  const innerLight: Rgb = [104, 112, 120];
  const at = (x: number, [y, z]: YZ): Point3 => [x, y, z];
  /** Half-cylinder shell as sampled quads: far (interior) faces first, near faces last. */
  const shell = (section: (a: number) => YZ, upper: boolean, opened: boolean) => {
    const quads = Array.from({ length: steps }, (_, i) => {
      const a0 = (i / steps) * Math.PI;
      const a1 = ((i + 1) / steps) * Math.PI;
      const mid = (a0 + a1) / 2;
      const base: YZ = [-Math.cos(mid), (upper ? 1 : -1) * Math.sin(mid)];
      const [ny, nz] = opened ? rotate(base) : base;
      const outward: Point3 = [0, ny, nz];
      const map = (p: YZ) => (opened ? liftPoint(p) : p);
      const p0 = map(section(a0));
      const p1 = map(section(a1));
      const visibleOuter = facesCamera(outward);
      return {
        key: i,
        outer: visibleOuter,
        points: points([at(x0, p0), at(x1, p0), at(x1, p1), at(x0, p1)]),
        fill: visibleOuter
          ? mixColor(outerDark, outerLight, lit(outward))
          : mixColor(innerDark, innerLight, lit([0, -ny, -nz])),
      };
    });
    return [...quads.filter((q) => !q.outer), ...quads.filter((q) => q.outer)].map((q) => (
      <polygon key={q.key} points={q.points} fill={q.fill} stroke={q.fill} strokeWidth={0.5} />
    ));
  };
  const capPoints = (x: number, section: (a: number) => YZ, opened: boolean) =>
    points(
      Array.from({ length: steps + 1 }, (_, i) => {
        const p = section((i / steps) * Math.PI);
        return at(x, opened ? liftPoint(p) : p);
      }),
    );
  const outputOffset = (index: number) =>
    ((index % 2 ? -1 : 1) * (Math.floor(index / 2) + 1) * 30) / ratio;
  return (
    <g data-equipment="splice-closure">
      {/* Mounting straps wrap the lower shell and clamp it to the pole. */}
      {[390, 444].map((x) => (
        <g key={x}>
          <path
            d={line([
              [x, yc, zc - radius - 1],
              [440, -220, 112],
            ])}
            stroke="#687985"
            strokeWidth={4}
            fill="none"
          />
          <polygon
            data-circular-section=""
            points={points(
              Array.from({ length: steps + 1 }, (_, i) => {
                const [y, z] = lowerAt((i / steps) * Math.PI);
                const k = (radius + 1.2) / radius;
                return [x, yc + (y - yc) * k, zc + (z - zc) * k] as Point3;
              }),
            )}
            fill="none"
            stroke="#d3dadf"
            strokeWidth={3.6}
            strokeLinejoin="round"
          />
        </g>
      ))}
      <g data-closure-part="hinged-lid">
        <g data-closure-part="lifted-curved-shell">
          {shell(upperAt, true, true)}
          {/* Moulded transverse ribs of the dome cover. */}
          {[372, 382, 392, 402, 412, 422, 432, 442, 452, 462].map((rx) => (
            <path
              key={rx}
              d={line(
                Array.from({ length: steps + 1 }, (_, i) =>
                  at(rx, liftPoint(upperAt((i / steps) * Math.PI))),
                ),
              )}
              fill="none"
              stroke="#5b656e"
              strokeWidth={1.3}
              strokeOpacity={0.75}
            />
          ))}
          {/* Stainless-steel clamps with tightening blocks. */}
          {[390, 444].map((rx) => (
            <g key={rx}>
              <path
                d={line(
                  Array.from({ length: steps + 1 }, (_, i) =>
                    at(rx, liftPoint(upperAt((i / steps) * Math.PI))),
                  ),
                )}
                fill="none"
                stroke="#cfd7dc"
                strokeWidth={3.4}
              />
              <path
                d={line(
                  Array.from({ length: steps + 1 }, (_, i) =>
                    at(rx, liftPoint(upperAt((i / steps) * Math.PI))),
                  ),
                )}
                fill="none"
                stroke="#6f7e88"
                strokeWidth={0.8}
              />
              <Dot at={at(rx, liftPoint(upperAt(Math.PI * 0.78)))} radius={2.2} color="#9aa8b1" />
            </g>
          ))}
          <polygon
            data-circular-section=""
            points={capPoints(x0, upperAt, true)}
            fill="#8195a2"
            stroke="#31434f"
            strokeWidth={0.8}
          />
          <polygon
            data-circular-section=""
            points={capPoints(x1, upperAt, true)}
            fill="#2d3f4b"
            stroke="#172935"
            strokeWidth={0.8}
          />
          <path
            d={line([
              [x0, ...liftPoint([yc + radius, zc])],
              [x1, ...liftPoint([yc + radius, zc])],
            ])}
            stroke="#b4c1c9"
            strokeWidth={2.4}
          />
        </g>
        {[x0 + 10, x1 - 10].map((x) => (
          <g key={x}>
            <path
              d={line([
                [x - 6, hingeY, zc],
                [x + 6, hingeY, zc],
              ])}
              stroke="#9caab3"
              strokeWidth={5}
              strokeLinecap="round"
            />
            <Dot at={[x + 6, hingeY, zc]} radius={2} color="#e1e7eb" />
          </g>
        ))}
      </g>
      <g data-closure-part="longitudinal-cutaway">
        {shell(lowerAt, false, false)}
        {[372, 382, 392, 402, 412, 422, 432, 442, 452, 462].map((rx) => (
          <path
            key={rx}
            d={line(
              Array.from({ length: steps + 1 }, (_, i) => at(rx, lowerAt((i / steps) * Math.PI))),
            )}
            fill="none"
            stroke="#59636c"
            strokeWidth={1.2}
            strokeOpacity={0.7}
          />
        ))}
        <polygon
          data-circular-section=""
          points={capPoints(x0, lowerAt, false)}
          fill="#8ea1ad"
          stroke="#31434f"
          strokeWidth={0.8}
        />
        <path
          d={line([
            [x0, yc - radius, zc],
            [x1, yc - radius, zc],
          ])}
          stroke="#b4c1c9"
          strokeWidth={2.4}
        />
      </g>
      <g data-closure-part="splice-tray">
        <ShellPlate
          x={376}
          y={-213}
          z={124}
          width={80}
          depth={36}
          height={3}
          radius={17.5}
          fill="#e6eae9"
        />
        <path
          d={line(roundedPlan(381, -208, 70, 26, 13).map(([x, y]) => [x, y, 127.4])) + ' Z'}
          stroke="#aebcb3"
          strokeWidth={1}
          fill="none"
        />
        {[
          [398, -195, 15, 7],
          [434, -195, 15, 7],
        ].map(([ex, ey, rx, ry]) => (
          <polygon
            key={ex}
            data-circular-section=""
            points={points(
              Array.from({ length: 24 }, (_, i): Point3 => [
                ex! + rx! * Math.cos((i / 24) * TAU),
                ey! + ry! * Math.sin((i / 24) * TAU),
                127.6,
              ]),
            )}
            fill="none"
            stroke="#c7a437"
            strokeWidth={0.8}
          />
        ))}
        {[-9, -3, 3, 9].map((dy, index) => (
          <IsoBox
            key={index}
            x={408 + (index % 2) * 17}
            y={-195 + dy - 1.2}
            z={127.4}
            width={13}
            depth={2.4}
            height={2.4}
            tone="yellow"
          />
        ))}
        <IsoBox x={423} y={-213} z={127.4} width={3.2} depth={36} height={3} tone="black" />
        <IsoBox x={422} y={-179} z={127.4} width={5} depth={6} height={1.4} tone="red" />
      </g>
      <IsoBox x={440} y={-205} z={125} width={14} depth={20} height={9} tone="white" />
      <text
        x={project([441, -198, 135])[0]}
        y={project([441, -198, 135])[1]}
        fontSize={5}
        fill="#475c69"
        transform={`rotate(30 ${project([441, -198, 135]).join(' ')})`}
      >
        PLC 1:{ratio}
      </text>
      {/* The selected port is shared with the continuous route; every muted tail lands on its own gland. */}
      {Array.from({ length: ratio - 1 }, (_, index) => {
        const offset = outputOffset(index);
        return (
          <g key={index}>
            <path
              className={styles.branch}
              data-splitter-output="other"
              d={line([
                [436, -195 + offset * 0.85, 131],
                [446, -195 + offset, 131],
                [460, -195 + offset, 131],
              ])}
            />
            <g data-closure-output-port="other">
              <Dot at={[460, -195 + offset, 131]} radius={ratio > 16 ? 0.45 : 1} color="#6c7e89" />
            </g>
          </g>
        );
      })}
      <g data-closure-output-port="selected">
        <Dot at={ports.closureOut} radius={2} color="#1266bd" />
      </g>
      <polygon
        data-circular-section=""
        points={capPoints(x1, lowerAt, false)}
        fill="#2d3f4b"
        stroke="#172935"
        strokeWidth={0.8}
      />
      <path
        d={line([
          [x1, yc + radius, zc],
          [x1, yc - radius, zc],
        ])}
        stroke="#b4c1c9"
        strokeWidth={2.4}
      />
      <XCylinder
        x0={x0 - 3}
        x1={x0}
        yc={yc}
        zc={zc}
        r0={radius + 2.5}
        r1={radius + 2.5}
        dark={[10, 12, 14]}
        light={[70, 78, 86]}
      />
      {[
        [yc, 131],
        [yc - 10, 140],
        [yc + 10, 140],
        [yc - 10, 121],
        [yc + 10, 121],
      ].map(([ty, tz], index) => (
        <XCylinder
          key={index}
          x0={x0 - 18}
          x1={x0 - 3}
          yc={ty!}
          zc={tz!}
          r0={4.4}
          r1={4.4}
          dark={[10, 12, 14]}
          light={[84, 92, 100]}
          cap={index === 0}
        />
      ))}
      <XCylinder
        x0={x1}
        x1={x1 + 10}
        yc={yc}
        zc={zc}
        r0={radius}
        r1={radius - 7}
        dark={[10, 12, 14]}
        light={[78, 86, 94]}
        cap
      />
      <XCylinder
        x0={x1 + 8}
        x1={x1 + 20}
        yc={yc}
        zc={131}
        r0={4.4}
        r1={4.4}
        dark={[10, 12, 14]}
        light={[84, 92, 100]}
        cap
      />
      {[386, 452].map((x) => (
        <g key={x}>
          <IsoBox
            x={x}
            y={yc + radius - 3}
            z={zc - 14}
            width={8}
            depth={5}
            height={14}
            tone="metal"
          />
          <Dot at={[x + 4, yc + radius + 2, zc - 8]} radius={1.2} color="#c1cbd1" />
        </g>
      ))}
    </g>
  );
}

export function Nap({ ratio }: { ratio: number | null }) {
  /** Circle lying on the enclosure's back plate (x–z plane). */
  const plateRing = (cx: number, cz: number, r: number): Point3[] =>
    Array.from({ length: 24 }, (_, i) => [
      cx + r * Math.cos((i / 24) * TAU),
      -360.8,
      cz + r * Math.sin((i / 24) * TAU),
    ]);
  return (
    <g data-equipment="nap">
      {/* Rear saddles align with the pole's lower and upper mounting bands. */}
      {[105, 139].map((z) => (
        <g key={z}>
          <IsoBox x={700} y={-356} z={z} width={11} depth={5} height={4} tone="dark" />
          <path
            d={line([
              [701, -353, z + 2],
              [706, -353, z + 2],
            ])}
            stroke="#9cabb5"
            strokeWidth={2}
          />
        </g>
      ))}
      {/* Black UV-stabilised polymer shell: back, side walls, floor and lid; no rain hood. */}
      <IsoBox x={675} y={-367} z={87} width={47} depth={3} height={60} tone="black" />
      <IsoBox x={675} y={-364} z={87} width={3} depth={36} height={60} tone="black" />
      <IsoBox x={719} y={-364} z={87} width={3} depth={36} height={60} tone="black" />
      <IsoBox x={678} y={-364} z={87} width={41} depth={36} height={3} tone="black" />
      <IsoBox x={678} y={-364} z={144} width={41} depth={36} height={3} tone="black" />
      {/* Moulded base plate with two fibre spools. */}
      <IsoBox x={679} y={-364} z={91} width={39} depth={3} height={52} tone="white" />
      {[690, 707].map((cx) => (
        <g key={cx}>
          {[8.4, 5.8, 3.2].map((r, index) => (
            <polygon
              key={r}
              data-circular-section=""
              points={points(plateRing(cx, 106, r))}
              fill={index === 0 ? '#f7f9fa' : 'none'}
              stroke="#98a6b0"
              strokeWidth={0.7}
            />
          ))}
          <polygon
            data-circular-section=""
            points={points(plateRing(cx, 106, 7.1))}
            fill="none"
            stroke="#c9a232"
            strokeWidth={0.9}
          />
        </g>
      ))}
      {/* Splice/adapter module with eight SC/APC adapters, as in a 16-port APC terminal. */}
      <IsoBox x={681} y={-358} z={117} width={36} depth={9} height={26} tone="metal" />
      <path
        d={line([
          [682, -348.8, 125],
          [716, -348.8, 125],
        ])}
        stroke="#9fb0ba"
        strokeWidth={0.8}
      />
      {Array.from({ length: 8 }, (_, column) => {
        const x = 683 + column * 4.3;
        return (
          <g key={column} data-nap-adapter="">
            <IsoBox x={x} y={-349} z={118} width={3.4} depth={4} height={8} tone="green" />
            <Dot at={[x + 1.7, -344.7, 122]} radius={0.9} color="#213d32" />
            <path
              d={line([
                [x + 1.7, -349, 126],
                [x + 1.7, -352, 133],
                [699, -355, 138],
              ])}
              stroke="#a8b4a4"
              strokeWidth={0.55}
              fill="none"
            />
          </g>
        );
      })}
      {ratio && (
        <g>
          <IsoBox x={696} y={-361} z={95} width={12} depth={6} height={8} tone="white" />
          {Array.from({ length: ratio - 1 }, (_, index) => (
            <path
              key={index}
              data-nap-output="other"
              className={styles.branch}
              d={line([
                [702, -355, 99],
                [712, -356, 101 - (index * 8) / Math.max(1, ratio - 2)],
                [716, -352, 101 - (index * 8) / Math.max(1, ratio - 2)],
              ])}
            />
          ))}
        </g>
      )}
      {/* Cable clamps and earth strip along the bottom of the plate. */}
      {[683, 693].map((x) => (
        <g key={x}>
          <IsoBox x={x} y={-362} z={92} width={7} depth={5} height={5} tone="dark" />
          {[1.8, 5.2].map((dx) => (
            <Dot key={dx} at={[x + dx, -357, 94.6]} radius={0.8} color="#b9c6cd" />
          ))}
        </g>
      ))}
      <IsoBox x={702} y={-362} z={92} width={14} depth={4} height={4} tone="metal" />
      {Array.from({ length: 8 }, (_, index) => (
        <Dot key={index} at={[703.4 + index * 1.6, -358, 94]} radius={0.55} color="#566a78" />
      ))}
      {[684, 696, 708].map((x) => (
        <g key={x}>
          <Frustum
            cx={x}
            cy={-340}
            z0={81}
            z1={87}
            r0={2.6}
            r1={2.9}
            dark={[30, 36, 42]}
            light={[110, 120, 128]}
          />
          <polygon
            data-circular-section=""
            points={points(circlePoints(x, -340, 87.2, 3.4, 16))}
            fill="none"
            stroke="#8d9da6"
            strokeWidth={0.8}
          />
        </g>
      ))}
      {/* Side latches. */}
      {[100, 129].map((z) => (
        <IsoBox key={z} x={720} y={-346} z={z} width={3.4} depth={5} height={10} tone="metal" />
      ))}
      <g data-nap-part="open-door">
        <polygon
          points={points([
            [653, -320, 90],
            [675, -328, 90],
            [675, -328, 147],
            [653, -320, 147],
          ])}
          fill="#2a2f34"
          stroke="#171a1d"
          strokeWidth={1}
          strokeLinejoin="round"
        />
        <polygon
          points={points([
            [656, -321, 95],
            [672, -327, 95],
            [672, -327, 142],
            [656, -321, 142],
          ])}
          fill="#1d2125"
          stroke="#3d454c"
          strokeWidth={0.7}
        />
        {[104, 118, 132].map((z) => (
          <path
            key={z}
            d={line([
              [657, -321.4, z],
              [671, -327, z],
            ])}
            stroke="#3a4249"
            strokeWidth={1.4}
          />
        ))}
        {[94, 117, 138].map((z) => (
          <Frustum
            key={z}
            cx={674.5}
            cy={-328.6}
            z0={z}
            z1={z + 9}
            r0={1.8}
            r1={1.8}
            dark={[70, 78, 86]}
            light={[170, 182, 190]}
          />
        ))}
        {[100, 132].map((z) => (
          <IsoBox
            key={z}
            x={652}
            y={-322.4}
            z={z}
            width={3.4}
            depth={3.4}
            height={9}
            tone="metal"
          />
        ))}
      </g>
      <g data-nap-terminal="input">
        <Dot at={ports.napIn} radius={2.2} color="#1266bd" />
      </g>
      <g data-nap-terminal="output">
        <Dot at={ports.napOut} radius={2.2} color="#1266bd" />
      </g>
    </g>
  );
}

export function House() {
  const ethernetStart: Point3 = [849, -357, 60];
  const laptopPort: Point3 = [878, -354, 55];
  const roofBack = -431;
  const roofCut = -382;
  const ridgeX = 855;
  const roofLeft: Point3[] = [
    [774, roofBack, 134],
    [ridgeX, roofBack, 171],
    [ridgeX, roofCut, 171],
    [774, roofCut, 134],
  ];
  const roofRight: Point3[] = [
    [ridgeX, roofBack, 171],
    [936, roofBack, 134],
    [936, roofCut, 134],
    [ridgeX, roofCut, 171],
  ];
  return (
    <g>
      <IsoBox x={778} y={-427} width={154} depth={89} height={6} tone="concrete" />
      <IsoBox x={785} y={-415} z={6} width={134} depth={67} height={1.6} tone="wood" />
      <IsoBox x={785} y={-420} z={6} width={140} depth={5} height={129} tone="wall" />
      <g data-home-part="baseboards">
        <IsoBox x={791} y={-415} z={7.6} width={128} depth={1.6} height={6} tone="white" />
        <IsoBox x={791} y={-415} z={7.6} width={1.6} depth={67} height={6} tone="white" />
      </g>
      <IsoBox x={785} y={-415} z={6} width={6} depth={70} height={129} tone="wall" />
      {/* The near side is a cutaway: only a low knee wall remains so the interior is never hidden. */}
      <IsoBox x={919} y={-415} z={6} width={6} depth={70} height={30} tone="wall" />
      <IsoBox x={918} y={-417} z={35} width={8.4} depth={72} height={2.6} tone="white" />
      <g data-home-part="windows">
        {/* Framed window on the back wall, clear of the desk and the roof cut. */}
        <polygon
          points={points([
            [880, -414.2, 62],
            [908, -414.2, 62],
            [908, -414.2, 108],
            [880, -414.2, 108],
          ])}
          fill="#fbfcfd"
          stroke="#8ea1ad"
          strokeWidth={0.9}
        />
        <polygon
          points={points([
            [882.5, -414, 64.5],
            [905.5, -414, 64.5],
            [905.5, -414, 105.5],
            [882.5, -414, 105.5],
          ])}
          fill="#b9dcee"
          stroke="#7fa6bb"
          strokeWidth={0.6}
        />
        <polygon
          points={points([
            [884, -413.9, 96],
            [894, -413.9, 96],
            [894, -413.9, 104],
            [884, -413.9, 104],
          ])}
          fill="#e9f5fb"
          fillOpacity={0.85}
        />
        <path
          d={line([
            [894, -413.8, 64.5],
            [894, -413.8, 105.5],
          ])}
          stroke="#fbfcfd"
          strokeWidth={1.4}
        />
        <path
          d={line([
            [882.5, -413.8, 85],
            [905.5, -413.8, 85],
          ])}
          stroke="#fbfcfd"
          strokeWidth={1.4}
        />
        <IsoBox x={878} y={-415} z={59.4} width={32} depth={4} height={2.6} tone="white" />
      </g>
      <polygon
        data-roof-slope="left"
        points={points(roofLeft)}
        fill="#ae8470"
        stroke="#806354"
        strokeWidth={1}
      />
      <polygon
        data-roof-slope="right"
        points={points(roofRight)}
        fill="#916c5b"
        stroke="#806354"
        strokeWidth={1}
      />
      <polygon
        data-roof-part="cut-face"
        points={points([
          [774, roofCut, 134],
          [ridgeX, roofCut, 171],
          [936, roofCut, 134],
          [936, roofCut, 129],
          [ridgeX, roofCut, 165.5],
          [774, roofCut, 129],
        ])}
        fill="#efe3d8"
        stroke="#9a7d6c"
        strokeWidth={0.9}
        strokeLinejoin="round"
      />
      <path
        d={line([
          [ridgeX, roofBack, 171.4],
          [ridgeX, roofCut, 171.4],
        ])}
        stroke="#5f4034"
        strokeWidth={2.4}
        strokeLinecap="round"
      />
      {[1, 2, 3, 4, 5].map((row) => (
        <g key={`course-${row}`}>
          <path
            d={line([
              [ridgeX + row * 13.5, roofBack, 171 - row * 6.2],
              [ridgeX + row * 13.5, roofCut, 171 - row * 6.2],
            ])}
            stroke="#7d5b4b"
            strokeOpacity={0.55}
            strokeWidth={0.9}
          />
          <path
            d={line([
              [ridgeX - row * 13.5, roofBack, 171 - row * 6.2],
              [ridgeX - row * 13.5, roofCut, 171 - row * 6.2],
            ])}
            stroke="#c9a994"
            strokeOpacity={0.6}
            strokeWidth={0.9}
          />
        </g>
      ))}
      <g data-home-part="breaker-panel">
        <IsoBox x={852} y={-410} z={70} width={22} depth={3} height={30} tone="white" />
        <polygon
          points={points([
            [853.5, -406.8, 72],
            [872.5, -406.8, 72],
            [872.5, -406.8, 98],
            [853.5, -406.8, 98],
          ])}
          fill="#f3f6f8"
          stroke="#9fb0ba"
          strokeWidth={0.6}
        />
        {[0, 1, 2, 3].map((breaker) => (
          <IsoBox
            key={breaker}
            x={856 + breaker * 4}
            y={-407.6}
            z={86}
            width={2.6}
            depth={1}
            height={7}
            tone="dark"
          />
        ))}
        <path
          d={line([
            [855, -406.4, 80],
            [871, -406.4, 80],
          ])}
          stroke="#c9a232"
          strokeWidth={1.4}
        />
      </g>
      <g data-home-part="service-wall">
        <IsoBox x={790} y={-367} z={6} width={35} depth={4} height={113} tone="wall" />
        <path
          d={line([
            [794, -363, 12],
            [794, -363, 116],
          ])}
          stroke="#cbc8be"
          strokeWidth={0.8}
        />
        <IsoBox x={794} y={-363} z={100} width={6} depth={6} height={6} tone="metal" />
        <Dot at={ports.houseEntry} radius={2.2} color="#405d6d" />
      </g>
      <g data-home-part="rosette">
        <IsoBox x={804} y={-363} z={81} width={16} depth={5} height={23} tone="white" />
        <path
          d={line([
            [806, -357.8, 84],
            [818, -357.8, 84],
            [818, -357.8, 101],
            [806, -357.8, 101],
            [806, -357.8, 84],
          ])}
          stroke="#b6c2c7"
          strokeWidth={0.6}
          fill="none"
        />
        {[85, 100].map((z) => (
          <Dot key={z} at={[807, -357.5, z]} radius={0.6} />
        ))}
        <IsoBox x={810} y={-360} z={88} width={4} depth={4} height={8} tone="green" />
        <Dot at={ports.rosette} radius={1.2} color="#2b6949" />
      </g>
      {/* Shelf and rubber feet support both active customer devices. */}
      <IsoBox x={821} y={-383} z={48} width={66} depth={37} height={5} tone="wall" />
      {[824, 882].map((x) => (
        <g key={x}>
          <IsoBox x={x} y={-352} z={6} width={3} depth={4} height={42} tone="metal" />
          <path
            d={line([
              [x, -352, 34],
              [x + 3, -361, 47],
            ])}
            stroke="#879aa6"
            strokeWidth={1.2}
          />
        </g>
      ))}
      <g data-home-part="ont">
        {[829, 848].map((x) => (
          <IsoBox key={x} x={x} y={-363} z={53} width={3} depth={3} height={1.5} tone="dark" />
        ))}
        <IsoBox x={827} y={-375} z={54} width={26} depth={18} height={12} tone="white" />
        {[831, 834, 837, 840, 843, 846, 849].map((x) => (
          <path
            key={x}
            d={line([
              [x, -372, 66.2],
              [x, -366, 66.2],
            ])}
            stroke="#9dabb4"
            strokeWidth={0.65}
          />
        ))}
        <IsoBox x={831} y={-360} z={58} width={4} depth={3} height={7} tone="green" />
        <Dot at={ports.ont} radius={1.1} color="#1266bd" />
        {[839, 843, 847].map((x) => (
          <Dot key={x} at={[x, -356.8, 63]} radius={0.65} color="#39856a" />
        ))}
        <IsoBox x={847} y={-359} z={57} width={4} depth={2} height={5} tone="dark" />
        <circle
          data-home-port="ont-ethernet"
          cx={project(ethernetStart)[0]}
          cy={project(ethernetStart)[1]}
          r={0.9}
          fill="#b98127"
        />
        <path
          d={line([
            [851, -372, 65],
            [851, -372, 82],
          ])}
          stroke="#536c7c"
          strokeWidth={1.7}
        />
      </g>
      <path
        data-service="ethernet"
        d={line([ethernetStart, [857, -351, 60], [866, -349, 55], laptopPort])}
        fill="none"
        stroke="#c18d30"
        strokeWidth={1.3}
        strokeLinejoin="round"
      />
      <g data-home-part="laptop">
        <IsoBox x={857} y={-378} z={54} width={28} depth={24} height={2} tone="dark" />
        <polygon
          points={points([
            [857, -378, 56],
            [885, -378, 56],
            [885, -382, 84],
            [857, -382, 84],
          ])}
          fill="#334d60"
          stroke="#6f8796"
          strokeWidth={0.7}
        />
        <polygon
          points={points([
            [859, -378.4, 59],
            [883, -378.4, 59],
            [883, -381.6, 81],
            [859, -381.6, 81],
          ])}
          fill="#b6d9e8"
          stroke="#e0eef4"
          strokeWidth={0.4}
        />
        <polygon
          points={points([
            [861, -379, 64],
            [871, -379, 64],
            [871, -380.5, 76],
            [861, -380.5, 76],
          ])}
          fill="#f1f8fc"
        />
        <path
          d={line([
            [874, -380.5, 76],
            [881, -380.5, 76],
          ])}
          stroke="#5f9cbd"
          strokeWidth={1}
        />
        <path
          d={line([
            [874, -380, 72],
            [881, -380, 72],
          ])}
          stroke="#81b3cb"
          strokeWidth={0.8}
        />
        <path
          d={line([
            [858, -378, 56.4],
            [884, -378, 56.4],
          ])}
          stroke="#b5c2cb"
          strokeWidth={1.2}
        />
        {[0, 1, 2].flatMap((row) =>
          [0, 1, 2, 3, 4, 5].map((column) => (
            <polygon
              key={row + '-' + column}
              points={points([
                [860 + column * 3.7, -374 + row * 4, 56.2],
                [863 + column * 3.7, -374 + row * 4, 56.2],
                [863 + column * 3.7, -371.5 + row * 4, 56.2],
                [860 + column * 3.7, -371.5 + row * 4, 56.2],
              ])}
              fill="#9babb8"
            />
          )),
        )}
        <polygon
          points={points([
            [865, -360, 56.2],
            [876, -360, 56.2],
            [876, -356, 56.2],
            [865, -356, 56.2],
          ])}
          fill="#6f8596"
          stroke="#b0bec8"
          strokeWidth={0.4}
        />
        <circle
          data-home-port="laptop-ethernet"
          cx={project(laptopPort)[0]}
          cy={project(laptopPort)[1]}
          r={0.9}
          fill="#b98127"
        />
      </g>
      {(
        [
          [798, -352, 99],
          [850, -348, 75],
          [888, -354, 84],
        ] as const
      ).map((at, index) => {
        const [cx, cy] = project(at);
        return (
          <g key={index} aria-hidden="true">
            <circle
              cx={cx}
              cy={cy}
              r={5.2}
              fill={NETWORK_STAGE_PALETTE.home.accent}
              stroke="white"
              strokeWidth={1}
            />
            <text
              x={cx}
              y={cy + 2.2}
              textAnchor="middle"
              fill="white"
              fontSize={6.8}
              fontWeight={700}
            >
              {index + 1}
            </text>
          </g>
        );
      })}
      {[10, 17, 24].map((radius) => {
        const [cx, cy] = project([850, -369, 89]);
        return (
          <path
            key={radius}
            d={`M${cx - radius * 0.66} ${cy - radius * 0.55} Q${cx} ${cy - radius * 1.25} ${cx + radius * 0.66} ${cy - radius * 0.55}`}
            fill="none"
            stroke="#6f91ac"
            strokeWidth={1.4}
          />
        );
      })}
    </g>
  );
}
