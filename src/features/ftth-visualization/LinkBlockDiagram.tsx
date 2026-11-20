import { useId, type CSSProperties } from 'react';
import {
  calculateLink,
  powerProfile,
  type LinkDirection,
  type LinkStatus,
  type Location,
  type Scenario,
} from '@/domain/optical-budget';
import { linkStatusLabels, locations } from '@/features/optical-budget/labels';
import styles from './LinkBlockDiagram.module.css';

type Props = { scenario: Scenario; showExtender?: boolean; variant?: 'screen' | 'report' };

const fmt = (value: number, digits = 2) =>
  value
    .toLocaleString('es-CO', { minimumFractionDigits: digits, maximumFractionDigits: digits })
    .replace('-', '−');
const dbm = (value: number) => `${fmt(value)} dBm`;

const STATUS: Record<LinkStatus, { text: string; icon: string; tone: string }> = {
  ok: { text: linkStatusLabels.ok, icon: '✓', tone: 'ok' },
  'reserve-low': { text: linkStatusLabels['reserve-low'], icon: '!', tone: 'warn' },
  'below-sensitivity': { text: linkStatusLabels['below-sensitivity'], icon: '✕', tone: 'bad' },
  overload: { text: linkStatusLabels.overload, icon: '✕', tone: 'bad' },
};

type Look = Record<string, string | number>;
const INK = '#1a2433';
const MUTED = '#3d4b5f';
const REPORT_LOOK: Record<string, Look> = {
  node: { fill: '#f1f5fa', stroke: '#3a4a60', strokeWidth: 1.5 },
  nodeDashed: { fill: '#ffffff', stroke: '#3a4a60', strokeWidth: 1.5, strokeDasharray: '6 4' },
  nodeTitle: { fill: INK, fontSize: 12, fontWeight: 700 },
  nodeSub: { fill: MUTED, fontSize: 10 },
  link: { stroke: '#3a4a60', strokeWidth: 2 },
  ref: { fill: INK, fontSize: 12, fontWeight: 700 },
  refCap: { fill: MUTED, fontSize: 11 },
  refLine: { stroke: '#3a4a60', strokeWidth: 1.5, strokeDasharray: '3 2' },
  arrowDown: { stroke: '#1266bd', strokeWidth: 3 },
  arrowUp: { stroke: '#b45309', strokeWidth: 3 },
  markDown: { fill: '#1266bd' },
  markUp: { fill: '#b45309' },
  txtDown: { fill: '#0f5aa6', fontSize: 12 },
  txtUp: { fill: '#92400e', fontSize: 12 },
  loss: { fill: MUTED, fontSize: 11 },
  note: { fill: MUTED, fontSize: 13, fontStyle: 'italic' },
};
/** Layout of the report variant: the whole viewBox scaled to the page width, nothing scrolls. */
const REPORT_BOX: Record<string, { style: CSSProperties }> = {
  figure: { style: { margin: 0 } },
  viewport: { style: { overflow: 'visible' } },
  svg: { style: { display: 'block', width: '100%', height: 'auto' } },
};
const BADGE_TONES: Record<string, { fill: string; stroke: string; text: string }> = {
  ok: { fill: '#dcfce7', stroke: '#166534', text: '#14532d' },
  warn: { fill: '#fef3c7', stroke: '#92400e', text: '#78350f' },
  bad: { fill: '#fee2e2', stroke: '#b91c1c', text: '#7f1d1d' },
};

type Node = { key: string; location?: Location; title: string[]; sub?: string[]; dashed?: boolean };

const WIDTH = 1180;
const MARGIN = 135;
const NODE_W = 90;
const NODE_Y = 52;
const NODE_H = 84;

function Badge({
  x,
  y,
  status,
  report,
}: {
  x: number;
  y: number;
  status: LinkStatus;
  report: boolean;
}) {
  const s = STATUS[status];
  const tone = BADGE_TONES[s.tone]!;
  return (
    <g className={report ? undefined : styles[`badge-${s.tone}`]} data-status={status}>
      <rect
        x={x}
        y={y}
        width={126}
        height={22}
        rx={11}
        {...(report ? { fill: tone.fill, stroke: tone.stroke, strokeWidth: 1 } : {})}
      />
      <text
        x={x + 63}
        y={y + 15}
        textAnchor="middle"
        {...(report ? { fill: tone.text, fontSize: 12, fontWeight: 700 } : {})}
      >
        {`${s.icon} ${s.text}`}
      </text>
    </g>
  );
}

export default function LinkBlockDiagram({
  scenario,
  showExtender = false,
  variant = 'screen',
}: Props) {
  const report = variant === 'report';
  // The report is rasterised by html-to-image, which loses CSS-module classes: use presentation attributes.
  const v = (name: string) =>
    report ? (REPORT_BOX[name] ?? REPORT_LOOK[name]) : { className: styles[name] };
  // Unique marker ids: the page and the report preview can both render this diagram.
  const uid = useId().replace(/:/g, '');
  const link = calculateLink(scenario);
  if (!link.valid) return null;
  const profile = link.available ? powerProfile(scenario) : null;
  const ratio = (index: number) => scenario.splitters[index]?.ratio;
  const km = (location: Location) =>
    scenario.fibres.filter((f) => f.location === location).reduce((sum, f) => sum + f.lengthKm, 0);
  const lossAt = (direction: 'downstream' | 'upstream', location: Location): number => {
    const wl = direction === 'downstream' ? '1490' : '1310';
    let loss = 0;
    for (const f of scenario.fibres)
      if (f.location === location) loss += f.lengthKm * f.attenuation[wl];
    for (const c of scenario.connections) if (c.location === location) loss += c.count * c.lossDb;
    for (const s of scenario.splitters) if (s.location === location) loss += s.lossDb;
    return loss;
  };
  const step = (direction: 'downstream' | 'upstream', location: Location) =>
    profile?.[direction].steps.find((s) => s.location === location);

  const nodes: Node[] = [
    {
      key: 'olt',
      title: ['OLT · SFP'],
      sub: [
        scenario.opticalClass === 'custom' ? 'personalizado' : `clase ${scenario.opticalClass}`,
        'Tx 1490',
        'Rx 1310 ráfaga',
      ],
    },
    ...(showExtender
      ? [
          {
            key: 'extender',
            title: ['Extensor', 'de alcance'],
            sub: ['OA/SOA u OEO', 'G.984.6'],
            dashed: true,
          },
        ]
      : []),
    { key: 'central', location: 'central', title: ['ODF'], sub: ['pares ODF'] },
    {
      key: 'feeder',
      location: 'feeder',
      title: ['Cable', 'alimentador'],
      sub: [`${fmt(km('feeder'))} km`],
    },
    {
      key: 'closure',
      location: 'closure',
      title: ['Cierre', `divisor 1:${ratio(0) ?? '—'}`],
      sub: ['empalmes'],
    },
    {
      key: 'distribution',
      location: 'distribution',
      title: ['Distribución'],
      sub: [`${fmt(km('distribution'))} km`],
    },
    {
      key: 'nap',
      location: 'nap',
      title: ratio(1) ? ['NAP', `divisor 1:${ratio(1)}`] : ['NAP'],
      sub: ratio(1) ? undefined : ['sin 2.º divisor'],
    },
    { key: 'drop', location: 'drop', title: ['Acometida'], sub: [`${fmt(km('drop'))} km`] },
    {
      key: 'home',
      location: 'home',
      title: ['ONU/ONT', '· SFP'],
      sub: ['Tx 1310 ráfaga', 'Rx 1490'],
    },
  ];
  const gap = (WIDTH - 2 * MARGIN - nodes.length * NODE_W) / (nodes.length - 1);
  const xOf = (i: number) => MARGIN + i * (NODE_W + gap);
  const cx = (i: number) => xOf(i) + NODE_W / 2;

  const rows = [
    {
      dir: 'downstream' as const,
      y: 196,
      label: '↓ Descendente 1490 nm · OLT → ONU',
      tone: 'down',
    },
    { dir: 'upstream' as const, y: 290, label: '↑ Ascendente 1310 nm · ONU → OLT', tone: 'up' },
  ];
  const first = 0;
  const last = nodes.length - 1;
  const dirData = (dir: 'downstream' | 'upstream'): LinkDirection | null =>
    link.available ? link[dir] : null;

  return (
    <figure
      {...v('figure')}
      data-testid="link-diagram"
      aria-labelledby={report ? undefined : `link-diagram-cap-${uid}`}
    >
      {!report && (
        <figcaption id={`link-diagram-cap-${uid}`} className="sr-only">
          Diagrama de bloques del enlace
        </figcaption>
      )}
      {!report && (
        <div className={styles.compact}>
          {link.available ? (
            <dl className={styles.endpoints} aria-label="Potencia en los extremos">
              {rows.map(({ dir, label, tone }) => {
                const result = link[dir];
                const transmitter = dir === 'downstream' ? link.power.olt : link.power.onu;
                return (
                  <div key={dir}>
                    <dt className={styles[tone]}>{label}</dt>
                    <dd>
                      <span>Tx {dbm(transmitter.txMin)}</span>
                      <strong>Rx {dbm(result.prxMin)}</strong>
                      <span>{STATUS[result.status].text}</span>
                    </dd>
                  </div>
                );
              })}
            </dl>
          ) : (
            <p className={styles.legend}>Completa las potencias de los módulos para ver los dBm.</p>
          )}
          <ol className={styles.route} role="list" aria-label="Ruta de la OLT a la ONT">
            {nodes.map((node) => {
              const location = node.location;
              return (
                <li className={styles.stage} key={node.key}>
                  <strong>{node.title.join(' ')}</strong>
                  {(node.sub || node.key === 'home' || node.key === 'olt') && (
                    <p className={styles.stageDetail}>
                      {[
                        ...(node.sub ?? []),
                        node.key === 'olt' ? 'S/R-CG' : node.key === 'home' ? 'R/S-CG' : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  )}
                  {location && (
                    <dl className={styles.stageLevels}>
                      {rows.map(({ dir, tone }) => {
                        const level = step(dir, location);
                        return (
                          <div key={dir}>
                            <dt className={styles[tone]}>
                              {dir === 'downstream' ? '↓ 1490 nm' : '↑ 1310 nm'}
                            </dt>
                            <dd>
                              <span>Pérdida {fmt(lossAt(dir, location))} dB</span>
                              {level && <span>Nivel {dbm(level.minLevel)}</span>}
                            </dd>
                          </div>
                        );
                      })}
                    </dl>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      )}
      <div
        {...v('viewport')}
        {...(report ? {} : { tabIndex: 0, role: 'group', 'aria-label': 'Diagrama desplazable' })}
      >
        <svg
          viewBox={`0 0 ${WIDTH} ${link.available ? 335 : 360}`}
          {...v('svg')}
          aria-hidden="true"
        >
          <defs>
            <marker
              id={`ld-down-${uid}`}
              markerWidth="8"
              markerHeight="8"
              refX="7"
              refY="4"
              orient="auto"
            >
              <path d="M0 0 L8 4 L0 8 z" {...v('markDown')} />
            </marker>
            <marker
              id={`ld-up-${uid}`}
              markerWidth="8"
              markerHeight="8"
              refX="7"
              refY="4"
              orient="auto"
            >
              <path d="M0 0 L8 4 L0 8 z" {...v('markUp')} />
            </marker>
          </defs>
          {nodes.slice(0, -1).map((n, i) => (
            <line
              key={`c-${n.key}`}
              {...v('link')}
              x1={xOf(i) + NODE_W}
              y1={NODE_Y + NODE_H / 2}
              x2={xOf(i + 1)}
              y2={NODE_Y + NODE_H / 2}
            />
          ))}
          {nodes.map((n, i) => (
            <g key={n.key} data-node={n.key}>
              <rect
                {...v(n.dashed ? 'nodeDashed' : 'node')}
                x={xOf(i)}
                y={NODE_Y}
                width={NODE_W}
                height={NODE_H}
                rx={8}
              />
              {n.title.map((t, k) => (
                <text
                  key={t}
                  {...v('nodeTitle')}
                  x={cx(i)}
                  y={NODE_Y + 24 + k * 15}
                  textAnchor="middle"
                >
                  {t}
                </text>
              ))}
              {n.sub?.map((t, k) => (
                <text
                  key={t}
                  {...v('nodeSub')}
                  x={cx(i)}
                  y={NODE_Y + NODE_H - 8 - ((n.sub?.length ?? 1) - 1 - k) * 12}
                  textAnchor="middle"
                >
                  {t}
                </text>
              ))}
            </g>
          ))}
          <text {...v('ref')} x={xOf(first) + NODE_W / 2} y={NODE_Y - 24} textAnchor="middle">
            S/R-CG
          </text>
          <text {...v('ref')} x={xOf(last) + NODE_W / 2} y={NODE_Y - 24} textAnchor="middle">
            R/S-CG
          </text>
          <text {...v('refCap')} x={WIDTH / 2} y={16} textAnchor="middle">
            Puntos de referencia según la figura 2 de la UIT-T G.984.1: S/R-CG en la OLT, R/S-CG en
            la ONU
          </text>
          <line {...v('refLine')} x1={cx(first)} y1={NODE_Y - 18} x2={cx(first)} y2={NODE_Y} />
          <line {...v('refLine')} x1={cx(last)} y1={NODE_Y - 18} x2={cx(last)} y2={NODE_Y} />

          {rows.map(({ dir, y, label, tone }) => {
            const down = dir === 'downstream';
            const d = dirData(dir);
            const tx = down ? link.available && link.power.olt : link.available && link.power.onu;
            return (
              <g key={dir} data-direction={dir}>
                <text
                  {...v(tone === 'down' ? 'txtDown' : 'txtUp')}
                  x={WIDTH / 2}
                  y={y - 14}
                  textAnchor="middle"
                  fontWeight={700}
                >
                  {label}
                </text>
                <line
                  {...v(tone === 'down' ? 'arrowDown' : 'arrowUp')}
                  x1={down ? MARGIN - 6 : WIDTH - MARGIN + 6}
                  y1={y}
                  x2={down ? WIDTH - MARGIN + 6 : MARGIN - 6}
                  y2={y}
                  markerEnd={`url(#ld-${down ? 'down' : 'up'}-${uid})`}
                />
                {nodes.map((n, i) => {
                  if (!n.location) return null;
                  const loss = lossAt(dir, n.location);
                  const s = step(dir, n.location);
                  return (
                    <g key={n.key} data-step={n.location}>
                      <text {...v('loss')} x={cx(i)} y={y + 20} textAnchor="middle">
                        {loss === 0 ? `${fmt(0)} dB` : `−${fmt(loss)} dB`}
                      </text>
                      {s ? (
                        <text
                          {...v(tone === 'down' ? 'txtDown' : 'txtUp')}
                          x={cx(i)}
                          y={y + 36}
                          textAnchor="middle"
                        >
                          {dbm(s.minLevel)}
                        </text>
                      ) : null}
                    </g>
                  );
                })}
                {d && tx ? (
                  <>
                    <text
                      {...v(tone === 'down' ? 'txtDown' : 'txtUp')}
                      x={down ? MARGIN / 2 - 4 : WIDTH - MARGIN / 2 + 4}
                      y={y + 4}
                      textAnchor="middle"
                    >
                      {`Tx ${dbm(tx.txMin)}`}
                    </text>
                    <text
                      {...v(tone === 'down' ? 'txtDown' : 'txtUp')}
                      x={down ? WIDTH - MARGIN / 2 + 4 : MARGIN / 2 - 4}
                      y={y + 4}
                      textAnchor="middle"
                      fontWeight={700}
                    >
                      {`Rx ${dbm(d.prxMin)}`}
                    </text>
                    <Badge
                      report={report}
                      x={down ? WIDTH - MARGIN / 2 + 4 - 63 : MARGIN / 2 - 4 - 63}
                      y={y + 12}
                      status={d.status}
                    />
                  </>
                ) : null}
              </g>
            );
          })}
          {!link.available ? (
            <text {...v('note')} x={WIDTH / 2} y={345} textAnchor="middle">
              Introduce las potencias de los transceptores para ver los niveles en dBm
            </text>
          ) : null}
        </svg>
      </div>
      <p
        {...(report
          ? { style: { margin: '8px 0 0', fontSize: 12, color: MUTED } }
          : { className: styles.legend })}
      >
        Nivel = potencia tras cada tramo con la potencia mínima de transmisión (caso peor).
      </p>
      <ul
        {...(report
          ? { style: { margin: '6px 0 0', paddingLeft: 18, fontSize: 12, color: MUTED } }
          : { className: styles.notes })}
      >
        <li>Cada par acoplado (conector–adaptador–conector) cuenta 0,5 dB, no cada conector.</li>
        <li>
          Los módulos SFP de la OLT y de la ONU/ONT (clase y hoja de datos) fijan Tx, sensibilidad y
          sobrecarga.
        </li>
        {showExtender ? (
          <li>
            Un EDFA amplifica la banda C (1530–1565 nm): no amplifica 1490 ni 1310 nm. En GPON solo
            aparece en la superposición de vídeo a 1550 nm; para alargar el alcance se usa un
            extensor a mitad de tramo (OA/SOA u OEO, G.984.6).
          </li>
        ) : null}
      </ul>
      {/* A hidden table is not clipped by itself: wrap it so it cannot widen the page. */}
      {report ? null : (
        <div className={`sr-only ${styles.wideOnly}`}>
          <table>
            <caption>Pérdidas y niveles de potencia por ubicación</caption>
            <thead>
              <tr>
                <th scope="col">Ubicación</th>
                <th scope="col">Pérdida descendente (dB)</th>
                <th scope="col">Nivel descendente (dBm)</th>
                <th scope="col">Pérdida ascendente (dB)</th>
                <th scope="col">Nivel ascendente (dBm)</th>
              </tr>
            </thead>
            <tbody>
              {nodes
                .filter((n) => n.location)
                .map((n) => {
                  const l = n.location as Location;
                  const d = step('downstream', l);
                  const u = step('upstream', l);
                  return (
                    <tr key={l}>
                      <th scope="row">{locations[l]}</th>
                      <td>{fmt(lossAt('downstream', l))}</td>
                      <td>{d ? fmt(d.minLevel) : 'sin datos'}</td>
                      <td>{fmt(lossAt('upstream', l))}</td>
                      <td>{u ? fmt(u.minLevel) : 'sin datos'}</td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      )}
      {link.available && !report ? (
        <p className={`sr-only ${styles.wideOnly}`}>
          {`Descendente: recibe ${dbm(link.downstream.prxMin)}, ${STATUS[link.downstream.status].text}. Ascendente: recibe ${dbm(link.upstream.prxMin)}, ${STATUS[link.upstream.status].text}.`}
        </p>
      ) : null}
    </figure>
  );
}
