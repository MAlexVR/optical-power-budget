import type { Location } from '@/domain/optical-budget';
import { routesFor } from './geometry';
import { Central, Closure, House, Nap, Pole } from './scene-parts';

/** Crops of the real scene (same solids, same projection) framed on each network section. */
const VIEWBOX: Record<Location, string> = {
  central: '8 167 253 190',
  feeder: '232 168 240 180',
  closure: '515 206 250 188',
  distribution: '718 260 240 180',
  nap: '887 331 210 158',
  drop: '945 345 370 278',
  home: '982 358 387 290',
};

/** Neighbouring cables stay visible so the selected cable reads as part of one continuous path. */
const CONTEXT: Record<Location, Location[]> = {
  central: ['central'],
  feeder: ['feeder'],
  closure: ['feeder', 'closure', 'distribution'],
  distribution: ['closure', 'distribution', 'nap'],
  nap: ['distribution', 'nap', 'drop'],
  drop: ['nap', 'drop', 'home'],
  home: ['drop', 'home'],
};

export default function StageCloseUp({
  stage,
  title,
  ratio = 32,
  secondRatio = null,
}: {
  stage: Location;
  title: string;
  ratio?: number;
  secondRatio?: number | null;
}) {
  const routes = routesFor(secondRatio !== null);
  return (
    <svg viewBox={VIEWBOX[stage]} role="img" aria-label={title} data-illustration={stage}>
      {stage === 'central' && <Central />}
      {stage === 'feeder' && <Pole x={190} y={-95} />}
      {stage === 'closure' && (
        <>
          <Pole x={440} y={-220} />
          <Closure ratio={ratio} />
        </>
      )}
      {stage === 'distribution' && <Pole x={565} y={-282} />}
      {(stage === 'nap' || stage === 'drop') && (
        <>
          <Pole x={706} y={-353} />
          <Nap ratio={secondRatio} />
        </>
      )}
      {(stage === 'drop' || stage === 'home') && <House />}
      {CONTEXT[stage].map((id) => {
        const active = id === stage;
        return (
          <g key={id} opacity={active ? 1 : 0.5}>
            <path
              d={routes[id]}
              fill="none"
              stroke="#344e66"
              strokeWidth={active ? 7 : 6}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={routes[id]}
              fill="none"
              stroke="#1266bd"
              strokeWidth={active ? 4.2 : 3.4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        );
      })}
    </svg>
  );
}
