'use client';

import {
  useEffect,
  useLayoutEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type CSSProperties,
} from 'react';
import { continuousRoute, line, points, routePaths, routesFor } from './geometry';
import { Play, Pause, Square, RotateCcw, Route, ZoomIn, ZoomOut, ArrowUpDown } from 'lucide-react';
import { NETWORK_STAGE_PALETTE } from '@/lib/network-stages';
import styles from './FtthScene.module.css';
import { Central, Closure, House, Nap, Pole } from './scene-parts';

export interface FtthSceneProps {
  selected: string;
  onSelect: (id: string) => void;
  onPreview?: (id: string | null) => void;
  previewed?: string | null;
  showEquipmentNotes?: boolean;
  splitRatio: number;
  secondSplitRatio: number | null;
  losses: Record<string, number>;
}

type StageId = keyof typeof routePaths;
type Bounds = readonly [number, number, number, number];
const text = {
  title: 'Una fibra. Una ruta óptica seleccionada.',
  hint: 'Selecciona equipos en la escena o en la lista de etapas. Usa la barra horizontal para explorar.',
  play: 'Reproducir ruta',
  pause: 'Pausar',
  reset: 'Reiniciar',
  stop: 'Detener',
  signals: '↓ 1490 nm descendente (OLT → ONU) · ↑ 1310 nm ascendente (ONU → OLT)',
  zoomIn: 'Acercar',
  zoomOut: 'Alejar',
  route: 'Resaltar ruta completa',
  caption: 'Recorrido conceptual de la señal: no simula el campo óptico real. No está a escala.',
  selectedPath: 'Ruta seleccionada',
  other: 'Otras salidas del splitter · excluidas del cálculo',
  view: 'Escena de red FTTH',
  meta: {
    central: 'Rack y distribuidor',
    feeder: 'Cable aéreo con reserva',
    closure: 'PLC 1:32',
    distribution: 'Cable aéreo',
    nap: 'Terminal en poste',
    drop: 'Cable drop aéreo',
    home: 'Roseta, ONT y portátil',
  },
  stages: {
    central: 'OLT + ODF',
    feeder: 'Feeder + reserva',
    closure: 'Cierre de empalme',
    distribution: 'Distribución',
    nap: 'CTO / NAP',
    drop: 'Acometida (cable drop)',
    home: 'Roseta + ONT',
  },
  description:
    'Una ruta continua va desde la OLT, pasa por el ODF, el feeder aéreo con su reserva integrada, un cierre con splitter PLC, el cable de distribución, la NAP en poste, la acometida aérea, la roseta y la ONT. Las otras salidas del splitter no se suman al cálculo.',
} as const;

const hitAreas: Record<StageId, readonly [number, number, number, number]> = {
  central: [12, 110, 248, 305],
  feeder: [280, 200, 130, 190],
  closure: [577, 253, 185, 160],
  distribution: [768, 311, 125, 186],
  nap: [956, 343, 120, 179],
  drop: [1068, 442, 94, 62],
  home: [1070, 315, 250, 290],
};
const labelPositions: Record<StageId, readonly [number, number]> = {
  central: [135, 435],
  feeder: [348, 419],
  closure: [660, 489],
  distribution: [826, 520],
  nap: [990, 566],
  drop: [1090, 640],
  home: [1262, 684],
};

function safeRatio(ratio: number): number {
  return [2, 4, 8, 16, 32, 64].includes(ratio) ? ratio : 2;
}

const MAX_ZOOM = 3;

type Direction = 'both' | 'down' | 'up';
const directionLabel: Record<Direction, string> = {
  both: 'ambos',
  down: 'descendente',
  up: 'ascendente',
};
const nextDirection: Record<Direction, Direction> = { both: 'down', down: 'up', up: 'both' };

export default function FtthScene({
  selected,
  onSelect,
  onPreview,
  previewed = null,
  showEquipmentNotes = true,
  splitRatio,
  secondSplitRatio,
  losses,
}: FtthSceneProps) {
  const [hovered, setHovered] = useState<StageId | null>(null);
  const [bounds, setBounds] = useState<Partial<Record<StageId, Bounds>>>({});
  const t = text;
  const id = useId();
  const figure = useRef<HTMLElement>(null);
  const [playback, setPlayback] = useState<'stopped' | 'playing' | 'paused'>('stopped');
  const [visible, setVisible] = useState(true);
  const [restart, setRestart] = useState(0);
  const [direction, setDirection] = useState<Direction>('both');
  const [zoom, setZoom] = useState(1);
  const viewport = useRef<HTMLDivElement>(null);
  const zoomRef = useRef(1);
  const zoomAnchor = useRef<{ fraction: number; offset: number } | null>(null);
  const [wholeRoute, setWholeRoute] = useState(false);
  const ratio = safeRatio(splitRatio);
  const secondRatio = secondSplitRatio === null ? null : safeRatio(secondSplitRatio);
  const activePaths = routesFor(secondRatio !== null);
  const completeRoute = continuousRoute(activePaths);
  const stageIds = Object.keys(activePaths) as StageId[];

  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  // Keep the point under the fingers fixed while pinching.
  useLayoutEffect(() => {
    const element = viewport.current;
    const anchor = zoomAnchor.current;
    if (!element || !anchor) return;
    element.scrollLeft = anchor.fraction * element.scrollWidth - anchor.offset;
    zoomAnchor.current = null;
  }, [zoom]);

  // Two-finger pinch zooms the scene; one finger keeps scrolling the page or panning natively.
  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    let start: { distance: number; zoom: number } | null = null;
    const spread = (touches: TouchList) =>
      Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);
    const onStart = (event: TouchEvent) => {
      if (event.touches.length === 2)
        start = { distance: spread(event.touches), zoom: zoomRef.current };
    };
    const onMove = (event: TouchEvent) => {
      if (event.touches.length !== 2 || !start || start.distance === 0) return;
      event.preventDefault();
      const next = Math.min(
        MAX_ZOOM,
        Math.max(1, (start.zoom * spread(event.touches)) / start.distance),
      );
      // At a zoom limit nothing re-renders, so a stored anchor would be applied by a later zoom.
      if (next === zoomRef.current) return;
      const rect = element.getBoundingClientRect();
      const offset = (event.touches[0].clientX + event.touches[1].clientX) / 2 - rect.left;
      zoomAnchor.current = {
        fraction: (element.scrollLeft + offset) / element.scrollWidth,
        offset,
      };
      setZoom(next);
    };
    const onEnd = (event: TouchEvent) => {
      if (event.touches.length < 2) start = null;
    };
    element.addEventListener('touchstart', onStart, { passive: true });
    element.addEventListener('touchmove', onMove, { passive: false });
    element.addEventListener('touchend', onEnd);
    element.addEventListener('touchcancel', onEnd);
    return () => {
      element.removeEventListener('touchstart', onStart);
      element.removeEventListener('touchmove', onMove);
      element.removeEventListener('touchend', onEnd);
      element.removeEventListener('touchcancel', onEnd);
    };
  }, []);

  useEffect(() => {
    if (!figure.current || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(Boolean(entry?.isIntersecting)),
    );
    observer.observe(figure.current);
    return () => observer.disconnect();
  }, []);

  /** Outlines and tips follow the rendered equipment, not hand-typed rectangles. */
  useLayoutEffect(() => {
    const root = figure.current;
    if (!root) return;
    const next: Partial<Record<StageId, Bounds>> = {};
    for (const id of stageIds) {
      const group = root.querySelector<SVGGElement>(
        `[data-stage="${id}"] [data-measured-equipment]`,
      );
      if (typeof group?.getBBox !== 'function') continue;
      let box = group.getBBox();
      if (box.width < 1 || box.height < 1) {
        const cable = root.querySelector<SVGPathElement>(
          `[data-stage="${id}"] path[data-selected-optical-path]`,
        );
        if (cable) box = cable.getBBox();
      }
      if (box.width < 1 || box.height < 1) continue;
      next[id] = [box.x - 10, box.y - 10, box.width + 20, box.height + 20];
    }
    setBounds((previous) => (JSON.stringify(previous) === JSON.stringify(next) ? previous : next));
  }, [ratio, secondRatio, stageIds]);

  const select = (stage: StageId) => {
    setWholeRoute(false);
    onPreview?.(null);
    onSelect(stage);
  };
  const keyboardSelect = (event: KeyboardEvent<SVGGElement>, stage: StageId) => {
    if (event.key === 'Escape') onPreview?.(null);
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      select(stage);
    }
  };
  const stageMeta = (stage: StageId) =>
    stage === 'closure'
      ? `PLC 1:${ratio}`
      : stage === 'nap'
        ? secondRatio
          ? `PLC 1:${secondRatio}`
          : 'Terminal en poste'
        : t.meta[stage];
  const stageName = (stage: StageId) =>
    `${t.stages[stage]}${stage === 'closure' ? ` · PLC 1:${ratio}` : stage === 'nap' && secondRatio ? ` · PLC 1:${secondRatio}` : ''}`;
  const formattedLoss = (stage: StageId) => {
    const loss = losses[stage];
    return typeof loss === 'number' && Number.isFinite(loss)
      ? `${loss.toFixed(2).replace('.', ',')} dB`
      : '— dB';
  };
  const tipStage = hovered;
  const tipLabel = tipStage ? `${stageName(tipStage)} · ${formattedLoss(tipStage)}` : '';
  const tipWidth = Math.max(110, tipLabel.length * 8.4 + 28);
  const tipBox = tipStage ? (bounds[tipStage] ?? hitAreas[tipStage]) : null;
  const tipX = tipBox
    ? Math.min(1340 - tipWidth / 2 - 6, Math.max(tipWidth / 2 + 6, tipBox[0] + tipBox[2] / 2))
    : 0;
  const tipY = tipBox ? Math.max(130, tipBox[1] - 6) : 0;
  const stageStyle = (stageId: StageId) =>
    ({
      '--stage-accent': NETWORK_STAGE_PALETTE[stageId].accent,
      '--stage-soft': NETWORK_STAGE_PALETTE[stageId].soft,
    }) as CSSProperties;
  const stage = (stageId: StageId, children: ReactNode, supports?: ReactNode) => {
    const [x, y, width, height] = bounds[stageId] ?? hitAreas[stageId];
    const [labelX, labelY] = labelPositions[stageId];
    return (
      <g
        key={stageId}
        className={styles.stage}
        style={stageStyle(stageId)}
        data-stage={stageId}
        data-previewed={previewed === stageId}
        onPointerEnter={(event) => {
          if (event.pointerType !== 'touch') onPreview?.(stageId);
          setHovered(stageId);
        }}
        onPointerLeave={() => {
          onPreview?.(null);
          setHovered(null);
        }}
        onFocus={() => {
          onPreview?.(stageId);
          setHovered(stageId);
        }}
        onBlur={() => {
          onPreview?.(null);
          setHovered(null);
        }}
        role="button"
        tabIndex={0}
        aria-pressed={selected === stageId && !wholeRoute}
        aria-label={`${stageName(stageId)}, ${formattedLoss(stageId)}`}
        onClick={() => select(stageId)}
        onKeyDown={(event) => keyboardSelect(event, stageId)}
      >
        <rect
          data-equipment-outline=""
          className={styles.focusOutline}
          x={x}
          y={y}
          width={width}
          height={height}
          rx={14}
          pointerEvents="none"
        />
        {supports}
        <g data-measured-equipment="">{children}</g>
        {stageId === 'drop' && (
          <path
            d={activePaths[stageId]}
            fill="none"
            stroke="transparent"
            strokeWidth={26}
            strokeLinecap="round"
          />
        )}
        <path
          d={activePaths[stageId]}
          className={styles.cable}
          data-internal={['central', 'closure', 'nap', 'home'].includes(stageId)}
        />
        <path
          d={activePaths[stageId]}
          className={styles.fibre}
          data-selected-optical-path={stageId}
          data-internal={['central', 'closure', 'nap', 'home'].includes(stageId)}
        />
        <text x={labelX} y={labelY} textAnchor="middle" className={styles.label}>
          {stageIds.indexOf(stageId) + 1}. {t.stages[stageId]}
        </text>
        <text x={labelX} y={labelY + 20} textAnchor="middle" className={styles.loss}>
          {formattedLoss(stageId)}
          {stageId === 'closure'
            ? ` · 1:${ratio}`
            : stageId === 'nap' && secondRatio
              ? ` · 1:${secondRatio}`
              : ''}
        </text>
      </g>
    );
  };

  return (
    <figure
      className={styles.figure}
      data-playback-state={playback}
      ref={figure}
      aria-labelledby={`${id}-heading`}
    >
      <div className={styles.header}>
        <span className={styles.figureNumber}>FIG. 01 · GPON / FTTH</span>
        <strong id={`${id}-heading`}>{t.title}</strong>
      </div>
      <div className={styles.viewport} ref={viewport}>
        <svg
          className={styles.canvas}
          viewBox="0 85 1340 640"
          width={1340 * zoom}
          style={{ width: `${100 * zoom}%` }}
          aria-label={t.view}
          aria-describedby={`${id}-desc`}
        >
          <desc id={`${id}-desc`}>{t.description}</desc>
          <polygon
            points={points([
              [-55, 70, 0],
              [900, -408, 0],
              [930, -349, 0],
              [-25, 129, 0],
            ])}
            fill="#e8edf0"
          />
          <path
            d={line([
              [-40, 111, 0.2],
              [915, -367, 0.2],
            ])}
            fill="none"
            stroke="#cad3d9"
            strokeWidth={1.5}
          />
          <path
            d={line([
              [-42, 100, 0.2],
              [913, -378, 0.2],
            ])}
            fill="none"
            stroke="#ffffff"
            strokeWidth={1.2}
            strokeDasharray="15 11"
          />
          {stage('central', <Central />)}
          {stage('feeder', <Pole x={190} y={-95} />)}
          {stage('closure', <Closure ratio={ratio} />, <Pole x={440} y={-220} />)}
          {stage('distribution', <Pole x={565} y={-282} />)}
          {stage('nap', <Nap ratio={secondRatio} />, <Pole x={706} y={-353} />)}
          {stage('home', <House />)}
          {stage('drop', null)}
          {wholeRoute && (
            <path
              d={completeRoute}
              fill="none"
              stroke="#1266bd"
              strokeWidth={4.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              pointerEvents="none"
            />
          )}
          {playback !== 'stopped' && direction !== 'up' && (
            <path
              key={`down-${restart}`}
              d={completeRoute}
              className={styles.signal}
              data-signal-pulse=""
              data-playing={playback === 'playing'}
              data-visible={visible}
            />
          )}
          {playback !== 'stopped' && direction !== 'down' && (
            <path
              key={`up-${restart}`}
              d={completeRoute}
              className={`${styles.signal} ${styles.signalUp}`}
              data-signal-upstream=""
              data-playing={playback === 'playing'}
              data-visible={visible}
            />
          )}
          {tipStage && (
            <g
              className={styles.tip}
              transform={`translate(${tipX} ${tipY})`}
              pointerEvents="none"
              aria-hidden="true"
              data-testid="stage-tip"
            >
              <rect x={-tipWidth / 2} y={-34} width={tipWidth} height={34} rx={9} />
              <path d="M -7 0 L 0 8 L 7 0 Z" />
              <text x={0} y={-12} textAnchor="middle">
                {tipLabel}
              </text>
            </g>
          )}
        </svg>
      </div>
      <p className={styles.signalLegend} data-signal-legend="">
        <span aria-hidden="true" className={styles.swatchDown} />
        <span aria-hidden="true" className={styles.swatchUp} />
        <span>{t.signals}</span>
      </p>
      <p className={styles.touchHint}>Pellizca para acercar · arrastra para mover</p>
      {showEquipmentNotes && (selected === 'home' || selected === 'nap') && (
        <div className={styles.equipmentNotes} role="note">
          <strong>
            {selected === 'home' ? 'Instalación en la vivienda' : 'Terminal de acceso en poste'}
          </strong>
          <p>
            {selected === 'home'
              ? '1 · La roseta está fijada a la pared junto al ingreso de fibra. 2 · La ONU/ONT está sobre la mesa, conectada por latiguillo óptico. 3 · Ethernet conecta la ONU/ONT al portátil; este cable de servicio no entra en el cálculo de pérdidas ópticas.'
              : 'La puerta abierta muestra adaptadores SC/APC, organización de fibra y prensaestopas. Soportes y abrazaderas fijan la terminal al poste. El segundo PLC aparece solo cuando se configura.'}
          </p>
        </div>
      )}
      <div className={styles.toolbar} aria-label="Controles de ruta y zoom">
        <div className={styles.playbackControls}>
          <button
            type="button"
            className={styles.playButton}
            onClick={() => {
              if (playback === 'stopped') setRestart((value) => value + 1);
              setPlayback('playing');
            }}
            aria-pressed={playback === 'playing'}
          >
            <Play size={16} aria-hidden="true" />
            {t.play}
          </button>
          <button
            type="button"
            onClick={() => setPlayback('paused')}
            disabled={playback !== 'playing'}
          >
            <Pause size={16} aria-hidden="true" />
            {t.pause}
          </button>
          <button
            type="button"
            className={styles.stopButton}
            onClick={() => {
              setPlayback('stopped');
              setRestart((value) => value + 1);
            }}
            disabled={playback === 'stopped'}
          >
            <Square size={15} aria-hidden="true" />
            {t.stop}
          </button>
          <button
            type="button"
            onClick={() => {
              setRestart((value) => value + 1);
              setPlayback('playing');
            }}
          >
            <RotateCcw size={16} aria-hidden="true" />
            {t.reset}
          </button>
        </div>
        <button
          type="button"
          onClick={() => setDirection((value) => nextDirection[value])}
          aria-pressed={direction !== 'both'}
        >
          <ArrowUpDown size={16} aria-hidden="true" />
          Sentido: {directionLabel[direction]}
        </button>
        <button
          type="button"
          onClick={() => setWholeRoute((value) => !value)}
          aria-pressed={wholeRoute}
        >
          <Route size={16} aria-hidden="true" />
          {t.route}
        </button>
        <div className={styles.zoomControls}>
          <span className={styles.zoomLabel}>{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={() => setZoom((value) => Math.max(1, value - 0.25))}
            aria-label={t.zoomOut}
            disabled={zoom <= 1}
          >
            <ZoomOut size={17} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((value) => Math.min(MAX_ZOOM, value + 0.25))}
            aria-label={t.zoomIn}
            disabled={zoom >= MAX_ZOOM}
          >
            <ZoomIn size={17} aria-hidden="true" />
          </button>
        </div>
      </div>
      <ul className={styles.stages} aria-label="Etapas de la red">
        {stageIds.map((stageId, index) => (
          <li key={stageId}>
            <button
              type="button"
              className={styles.stageButton}
              style={stageStyle(stageId)}
              data-previewed={previewed === stageId}
              onPointerEnter={(event) => {
                if (event.pointerType !== 'touch') onPreview?.(stageId);
              }}
              onPointerLeave={() => onPreview?.(null)}
              onFocus={() => onPreview?.(stageId)}
              onBlur={() => onPreview?.(null)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') onPreview?.(null);
              }}
              aria-pressed={selected === stageId && !wholeRoute}
              onClick={() => select(stageId)}
            >
              <span className={styles.stageHead}>
                <span className={styles.stageNumber}>{index + 1}</span>
                <span className={styles.stageLoss}>{formattedLoss(stageId)}</span>
              </span>
              <span className={styles.stageName}>{t.stages[stageId]}</span>
              <span className={styles.stageMeta}>{stageMeta(stageId)}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className={styles.liveHint}>
        {onPreview
          ? 'Pasa el cursor o enfoca para ver componentes; haz clic para fijar una sección. Desplaza horizontalmente para explorar.'
          : t.hint}
      </p>
      <figcaption className={styles.footer}>
        <div className={styles.legend}>
          <span>
            <i />
            {t.selectedPath}
          </span>
          <span>
            <i className={styles.muted} />
            {t.other}
          </span>
        </div>
        <span>{t.caption}</span>
      </figcaption>
    </figure>
  );
}
