'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useFieldArray, useForm, useWatch, type UseFormRegisterReturn } from 'react-hook-form';
import {
  ArrowDownToLine,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  GitCompareArrows,
  Network,
  Plus,
  RotateCcw,
  CircleHelp,
  CircleX,
  Eraser,
  FileText,
  PencilLine,
  FolderOpen,
  UsersRound,
  Save,
  SlidersHorizontal,
  TriangleAlert,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import {
  calculate,
  calculateLink,
  DEFAULT_SCENARIO,
  LOCATIONS,
  OPTICAL_CLASSES,
  parseScenarioJson,
  presetPower,
  type LinkDirection,
  type LinkStatus,
  type MeasuredDirection,
  type Location,
  type Scenario,
} from '@/domain/optical-budget';
import FtthScene from '@/features/ftth-visualization/FtthScene';
import LinkBlockDiagram from '@/features/ftth-visualization/LinkBlockDiagram';
import StageLearningPanel from '@/features/ftth-visualization/learning/StageLearningPanel';
import BudgetFormulaPanel from '@/features/ftth-visualization/learning/BudgetFormulaPanel';
import { sources } from '@/features/references/sources';
import { downloadScenario, readScenarios, saveScenario } from '@/features/scenarios/storage';
import { Button } from '@/components/ui/button';
import NumberField from '@/components/molecules/NumberField';
import Metric from '@/components/atoms/Metric';
import Workspace from '@/components/templates/Workspace';
import { createEmptyDraft } from './empty-draft';
import { withPower } from './with-power';
import { sanitizeLinkInputs, withLinkDefaults } from './link-inputs';
import { NETWORK_STAGE_PALETTE } from '@/lib/network-stages';
import { describeIssues } from './friendly-errors';
import { descriptions, locations, mechanismLabels, statusLabels } from './labels';
import ReportInfoModal from '@/features/report/ReportInfoModal';
import ReportPreviewModal from '@/features/report/ReportPreviewModal';
import { emptyReportInfo, readReportInfo, type ReportInfo } from '@/features/report/report-info';

const cloneDefault = () => withLinkDefaults(structuredClone(DEFAULT_SCENARIO));
const prepare = (scenario: Scenario) => withLinkDefaults(withPower(scenario));

type LinkMode = NonNullable<Scenario['linkMode']>;
const LINK_MODES: { id: LinkMode; label: string; hint: string }[] = [
  {
    id: 'conservative',
    label: 'Conservador (mínimo garantizado)',
    hint: 'Tx mínima garantizada, sensibilidad y pérdidas máximas: el peor caso del diseño.',
  },
  {
    id: 'nominal',
    label: 'Nominal (potencia típica)',
    hint: 'Usa la potencia típica de transmisión que tú introduces: el caso esperado, no el garantizado.',
  },
  {
    id: 'measured',
    label: 'Medido (enlace existente)',
    hint: 'Compara las lecturas de potencia de un enlace instalado con la pérdida calculada.',
  },
];

const measuredStatusView = {
  ok: { label: 'Nivel de recepción correcto', tone: 'ok', Icon: CheckCircle2 },
  'below-sensitivity': { label: 'Por debajo de la sensibilidad', tone: 'bad', Icon: CircleX },
  overload: { label: 'Sobrecarga', tone: 'bad', Icon: Zap },
} as const;

const verdictText = {
  consistent: 'Coherente con el cálculo',
  higher:
    'La pérdida real es mayor que la calculada: limpia e inspecciona los conectores y revisa curvaturas (FTTH Handbook, pp. 204 y 264)',
  lower: 'La pérdida real es menor que la calculada: revisa los supuestos de atenuación y de pares',
} as const;

const dbmInput = {
  type: 'number',
  step: '0.01',
  inputMode: 'decimal',
} as const;

function DbmField({
  label,
  registration,
  placeholder,
}: {
  label: string;
  registration: UseFormRegisterReturn;
  placeholder?: string;
}) {
  // NumberField forces min=0; transmit and receive levels in dBm are usually negative.
  return (
    <label className="number-field">
      <span>{label}</span>
      <span className="input-unit">
        <input aria-label={label} placeholder={placeholder} {...dbmInput} {...registration} />
        <span>dBm</span>
      </span>
    </label>
  );
}

const linkStatusView: Record<LinkStatus, { label: string; tone: string; Icon: typeof Zap }> = {
  ok: { label: 'Cumple', tone: 'ok', Icon: CheckCircle2 },
  'reserve-low': { label: 'Reserva baja', tone: 'warn', Icon: TriangleAlert },
  'below-sensitivity': { label: 'Por debajo de la sensibilidad', tone: 'bad', Icon: CircleX },
  overload: { label: 'Sobrecarga', tone: 'bad', Icon: Zap },
};

type PowerKey =
  | `power.${'olt' | 'onu'}.${'txMin' | 'txMax' | 'rxSensitivity' | 'rxOverload'}`
  | `power.pathPenalty.${'downstream' | 'upstream'}`;

const POWER_FIELDS: { name: PowerKey; label: string; unit: string }[] = [
  { name: 'power.olt.txMin', label: 'OLT · potencia de transmisión mín. (1490 nm)', unit: 'dBm' },
  { name: 'power.olt.txMax', label: 'OLT · potencia de transmisión máx. (1490 nm)', unit: 'dBm' },
  {
    name: 'power.olt.rxSensitivity',
    label: 'OLT · sensibilidad del receptor (1310 nm)',
    unit: 'dBm',
  },
  { name: 'power.olt.rxOverload', label: 'OLT · sobrecarga del receptor (1310 nm)', unit: 'dBm' },
  { name: 'power.onu.txMin', label: 'ONU · potencia de transmisión mín. (1310 nm)', unit: 'dBm' },
  { name: 'power.onu.txMax', label: 'ONU · potencia de transmisión máx. (1310 nm)', unit: 'dBm' },
  {
    name: 'power.onu.rxSensitivity',
    label: 'ONU · sensibilidad del receptor (1490 nm)',
    unit: 'dBm',
  },
  { name: 'power.onu.rxOverload', label: 'ONU · sobrecarga del receptor (1490 nm)', unit: 'dBm' },
  {
    name: 'power.pathPenalty.downstream',
    label: 'Penalización de camino descendente (dB)',
    unit: 'dB',
  },
  {
    name: 'power.pathPenalty.upstream',
    label: 'Penalización de camino ascendente (dB)',
    unit: 'dB',
  },
];

const POWER_GROUPS: { id: string; heading?: string; match: (name: PowerKey) => boolean }[] = [
  {
    id: 'olt',
    heading: 'Módulo SFP de la OLT · Tx 1490 nm continuo · Rx 1310 nm en ráfaga',
    match: (name) => name.startsWith('power.olt.'),
  },
  {
    id: 'onu',
    heading: 'Módulo de la ONU / ONT · Tx 1310 nm en ráfaga · Rx 1490 nm',
    match: (name) => name.startsWith('power.onu.'),
  },
  { id: 'path', match: (name) => name.startsWith('power.pathPenalty.') },
];

function ToolButton({
  label,
  tip,
  tone,
  edge,
  disabled,
  onClick,
  children,
}: {
  label: string;
  tip: string;
  tone?: 'save' | 'report';
  edge?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className={['tool-btn', tone ? `tool-${tone}` : '', edge ? 'tool-edge' : '']
        .filter(Boolean)
        .join(' ')}
      aria-label={label}
      data-tip={`${label} · ${tip}`}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export default function Calculator() {
  const [selected, setSelected] = useState<Location>('closure');
  const [previewed, setPreviewed] = useState<Location | null>(null);
  const displayedStage = previewed ?? selected;
  const [tab, setTab] = useState<'design' | 'learn' | 'references'>('design');
  const [saved, setSaved] = useState<Scenario[]>([]);
  const [compare, setCompare] = useState<Scenario | null>(null);
  const [notice, setNotice] = useState('');
  const [reportInfo, setReportInfo] = useState<ReportInfo>(emptyReportInfo);
  const [reportOpen, setReportOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [reportDate, setReportDate] = useState(() => new Date());
  const [showExtender, setShowExtender] = useState(false);
  const [grouping, setGrouping] = useState<'mechanism' | 'location'>('mechanism');
  const [update, setUpdate] = useState<ServiceWorker | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const { control, register, reset, setValue, getValues } = useForm<Scenario>({
    defaultValues: cloneDefault(),
    mode: 'onChange',
  });
  const form = useWatch({ control }) as Scenario;
  const connections = useFieldArray({ control, name: 'connections' });
  const splitters = useFieldArray({ control, name: 'splitters' });
  // Empty optional inputs are NaN in the form: only the sanitized scenario leaves the editor.
  const clean = sanitizeLinkInputs(form);
  const mode: LinkMode = clean.linkMode ?? 'conservative';
  const result = calculate(clean);
  const problems = result.valid ? [] : describeIssues(result.issues, clean);
  const link = calculateLink(clean);
  const compared = compare ? calculate(sanitizeLinkInputs(compare)) : null;
  const number = (value: number) =>
    value.toLocaleString('es-CO', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  useEffect(() => {
    document.documentElement.dataset.hydrated = 'true';
  }, []);
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        if (reg.waiting) setUpdate(reg.waiting);
        reg.addEventListener('updatefound', () => {
          const worker = reg.installing;
          worker?.addEventListener('statechange', () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller)
              setUpdate(worker);
          });
        });
      })
      .catch(() => {
        /* Offline caching is optional when browser policy disallows it. */
      });
  }, []);
  function openManual() {
    window.dispatchEvent(new CustomEvent('open-manual'));
  }
  function openReportInfo() {
    setReportInfo(readReportInfo());
    setReportOpen(true);
  }
  function openPreview() {
    setReportInfo(readReportInfo());
    setReportDate(new Date());
    setPreviewOpen(true);
  }
  function showError() {
    setNotice(
      'No se pudo completar la operación. Revisa el archivo, los permisos de almacenamiento y los valores.',
    );
  }
  function selectClass(value: Scenario['opticalClass']) {
    setValue('opticalClass', value);
    if (value !== 'custom') {
      setValue('minBudget', OPTICAL_CLASSES[value].min);
      setValue('maxBudget', OPTICAL_CLASSES[value].max);
      setValue('power', presetPower(value));
      // A typical Tx entered for another class may fall outside the new guaranteed range.
      setValue('nominal', { oltTx: Number.NaN, onuTx: Number.NaN });
    }
  }
  function loadExample() {
    reset(cloneDefault());
    setCompare(null);
    setNotice('Ejemplo educativo cargado: pérdida de 22,10 dB y margen restante de 2,90 dB.');
  }
  function clearInputs() {
    reset(createEmptyDraft(getValues()));
    setCompare(null);
    setNotice(
      'Datos borrados. Se conservaron el perfil óptico, la dirección, la longitud de onda y los límites del equipo. Los escenarios guardados no cambiaron. Completa los campos vacíos para calcular.',
    );
  }
  function stageStyle(location: Location): CSSProperties {
    const palette = NETWORK_STAGE_PALETTE[location];
    return { '--stage-accent': palette.accent, '--stage-soft': palette.soft } as CSSProperties;
  }
  function save() {
    try {
      setSaved(saveScenario(sanitizeLinkInputs(getValues())));
      setNotice('Escenario guardado en este dispositivo.');
    } catch {
      showError();
    }
  }
  async function importFile(file: File | undefined) {
    if (!file) return;
    try {
      if (file.size > 131072) throw new Error('size');
      const imported = parseScenarioJson(await file.text());
      reset(prepare(imported));
      setNotice('Escenario validado e importado.');
    } catch {
      showError();
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  }
  function sourceLabel() {
    return 'Supuesto educativo editable. Verifica el componente instalado y su longitud de onda.';
  }
  const locationOptions = LOCATIONS.map((id) => (
    <option key={id} value={id}>
      {locations[id]}
    </option>
  ));
  const dbm = (value: number) => `${number(value)} dBm`;
  function linkRow(d: LinkDirection, single = false) {
    const down = d.direction === 'downstream';
    const { label, tone, Icon } = linkStatusView[d.status];
    return (
      <div className="link-row" key={d.direction} data-testid={`link-${d.direction}`}>
        <h4>
          {down ? '↓ Descendente · 1490 nm · OLT → ONU' : '↑ Ascendente · 1310 nm · ONU → OLT'}
        </h4>
        <dl>
          <div>
            <dt>Pérdida a {d.wavelength} nm</dt>
            <dd>{number(d.loss)} dB</dd>
          </div>
          <div>
            <dt>Potencia recibida</dt>
            <dd>
              {single
                ? `Prx ${number(d.prxMin)} dBm (Tx típica ${number(d.txMin)} dBm)`
                : `Prx ${number(d.prxMin)} … ${number(d.prxMax)} dBm`}
            </dd>
          </div>
          <div>
            <dt>Límite del receptor</dt>
            <dd>
              sensibilidad {dbm(d.sensitivity)} (+ penalización {number(d.penalty)} dB) · sobrecarga{' '}
              {dbm(d.overload)}
            </dd>
          </div>
          <div>
            <dt>Margen tras la reserva</dt>
            <dd>{number(d.margin)} dB</dd>
          </div>
        </dl>
        <span className={`link-chip link-chip-${tone}`}>
          <Icon size={15} aria-hidden="true" />
          {label}
        </span>
      </div>
    );
  }
  function linkVerdict(pair: { downstream: LinkDirection; upstream: LinkDirection }) {
    const failing = [pair.downstream, pair.upstream].filter((d) => d.status !== 'ok');
    if (failing.length === 0) return 'El enlace funciona en ambos sentidos.';
    const name = (d: LinkDirection) =>
      d.direction === 'downstream' ? 'descendente (1490 nm)' : 'ascendente (1310 nm)';
    const broken = failing.filter((d) => d.status !== 'reserve-low');
    if (broken.length === 0)
      return `El enlace funciona, pero sin reserva suficiente en sentido ${failing.map(name).join(' y ')}.`;
    return `No funciona en sentido ${broken.map(name).join(' ni en sentido ')}.`;
  }
  function measuredRow(m: MeasuredDirection) {
    const down = m.direction === 'downstream';
    const status = m.rxStatus ? measuredStatusView[m.rxStatus] : null;
    return (
      <div className="link-row" key={m.direction} data-testid={`measured-${m.direction}`}>
        <h4>
          {down
            ? '↓ Descendente · 1490 nm · OLT Tx → ONU Rx'
            : '↑ Ascendente · 1310 nm · ONU Tx → OLT Rx'}
        </h4>
        <dl>
          {m.measuredLoss !== undefined && m.delta !== undefined && (
            <>
              <div>
                <dt>Pérdida medida (Tx − Rx)</dt>
                <dd>{number(m.measuredLoss)} dB</dd>
              </div>
              <div>
                <dt>Pérdida calculada</dt>
                <dd>{number(m.calculatedLoss)} dB</dd>
              </div>
              <div>
                <dt>Diferencia (Δ)</dt>
                <dd>{number(m.delta)} dB</dd>
              </div>
            </>
          )}
          {m.rx !== undefined && (
            <div>
              <dt>Nivel recibido</dt>
              <dd>{dbm(m.rx)}</dd>
            </div>
          )}
        </dl>
        {m.verdict && (
          <p
            className={`link-verdict ${m.verdict === 'consistent' ? 'link-verdict-ok' : 'link-verdict-bad'}`}
          >
            {verdictText[m.verdict]}
          </p>
        )}
        {status && (
          <span className={`link-chip link-chip-${status.tone}`}>
            <status.Icon size={15} aria-hidden="true" />
            {status.label}
          </span>
        )}
      </div>
    );
  }
  const losses = result.valid ? result.byLocation : {};
  const scaleMax = result.valid ? Math.max(1, clean.maxBudget, result.total) : 1;
  const splitAssumptions: Record<number, number> = {
    2: 3.8,
    4: 7.2,
    8: 10.5,
    16: 13.8,
    32: 17,
    64: 21,
  };
  return (
    <>
      <div className="app-bars">
        <nav className="top-nav" aria-label="Navegación principal">
          {(['design', 'learn', 'references'] as const).map((id, i) => (
            <button
              key={id}
              aria-current={tab === id ? 'page' : undefined}
              onClick={() => setTab(id)}
            >
              {i === 0 ? (
                <SlidersHorizontal size={16} />
              ) : i === 1 ? (
                <BookOpen size={16} />
              ) : (
                <Network size={16} />
              )}{' '}
              {i === 0
                ? 'Área de diseño'
                : i === 1
                  ? 'Notas de aprendizaje'
                  : 'Fuentes y metodología'}
            </button>
          ))}
          <button type="button" className="nav-manual" onClick={openManual}>
            <CircleHelp size={16} />
            Manual de uso
          </button>
        </nav>
        <div
          className="app-toolbar"
          id="scenario-toolbar"
          role="toolbar"
          aria-label="Escenarios e informe"
        >
          <label className="tool-name" htmlFor="scenario-name">
            <span className="tool-name-label">
              <PencilLine size={16} aria-hidden="true" />
              Nombre del proyecto
            </span>
            <input
              id="scenario-name"
              aria-label="Nombre del proyecto"
              placeholder="Escribe aquí el nombre de tu proyecto"
              maxLength={80}
              {...register('name')}
            />
          </label>
          <ToolButton
            label="Guardar localmente"
            tip="Guardar el proyecto en este navegador con el nombre indicado"
            tone="save"
            disabled={!result.valid}
            onClick={save}
          >
            <Save size={18} />
          </ToolButton>
          <span className="tool-divider" aria-hidden="true" />
          <ToolButton
            label="Exportar JSON"
            tip="Descargar el escenario como archivo JSON portátil"
            disabled={!result.valid}
            onClick={() => {
              try {
                downloadScenario(sanitizeLinkInputs(getValues()));
              } catch {
                showError();
              }
            }}
          >
            <ArrowDownToLine size={18} />
          </ToolButton>
          <ToolButton
            label="Importar JSON"
            tip="Cargar un escenario desde un archivo JSON validado"
            onClick={() => fileRef.current?.click()}
          >
            <Upload size={18} />
          </ToolButton>
          <input
            type="file"
            accept=".json,application/json"
            aria-label="Importar archivo de escenario"
            className="sr-only"
            ref={fileRef}
            onChange={(e) => void importFile(e.target.files?.[0])}
          />
          <ToolButton
            label="Abrir biblioteca"
            tip="Ver los diseños guardados en este navegador"
            onClick={() => {
              try {
                setSaved(readScenarios());
                setNotice('Biblioteca local cargada.');
              } catch {
                showError();
              }
            }}
          >
            <FolderOpen size={18} />
          </ToolButton>
          <span className="tool-divider" aria-hidden="true" />
          <ToolButton
            label="Datos del informe"
            edge
            tip="Instructor, programa, ficha y aprendices del informe"
            onClick={openReportInfo}
          >
            <UsersRound size={18} />
          </ToolButton>
          <ToolButton
            label="Generar informe PDF"
            edge
            tip="Vista previa y descarga del informe en PDF"
            tone="report"
            onClick={openPreview}
          >
            <FileText size={18} />
          </ToolButton>
          <div className="tool-data" id="input-actions">
            <Button className="button-danger" onClick={clearInputs}>
              <Eraser size={16} />
              Borrar datos
            </Button>
            <Button className="button-success" onClick={loadExample}>
              <RotateCcw size={16} />
              Cargar ejemplo
            </Button>
          </div>
        </div>
      </div>
      <Workspace>
        <div className="page-heading">
          <div>
            <h1>Presupuesto óptico GPON</h1>
            <p>
              Calcula la pérdida entre la OLT y la ONT y comprueba la potencia en ambos sentidos.
            </p>
          </div>
          {tab === 'design' && (
            <nav className="workspace-shortcuts" aria-label="Secciones del cálculo">
              <a href="#parameters">Editar parámetros</a>
              <a href="#budget-results">Ver resultados</a>
            </nav>
          )}
        </div>
        {update && (
          <div className="notice">
            Hay una actualización lista. Guarda el escenario antes de recargar.
            <Button
              onClick={() => {
                update.postMessage('ACTIVATE_UPDATE');
                navigator.serviceWorker.addEventListener(
                  'controllerchange',
                  () => window.location.reload(),
                  { once: true },
                );
              }}
            >
              Aplicar actualización
            </Button>
          </div>
        )}
        {notice && (
          <div className="notice" role="status">
            {notice}
            <button aria-label="Cerrar mensaje" onClick={() => setNotice('')}>
              <X size={16} />
            </button>
          </div>
        )}
        {tab === 'design' && (
          <>
            <div className="design-grid">
              <section className="scene-card panel">
                <div className="panel-heading">
                  <div>
                    <h2>Ruta de la OLT a la ONT</h2>
                    <p className="workspace-caption">
                      Selecciona un tramo para consultar sus pérdidas.
                    </p>
                  </div>
                </div>
                <FtthScene
                  selected={selected}
                  onSelect={(id) => {
                    setSelected(id as Location);
                    setPreviewed(null);
                  }}
                  onPreview={(id) => setPreviewed(id === selected ? null : (id as Location | null))}
                  previewed={previewed}
                  showEquipmentNotes={false}
                  splitRatio={form.splitters?.[0]?.ratio ?? 32}
                  secondSplitRatio={form.splitters?.[1]?.ratio ?? null}
                  losses={losses}
                />
                <StageLearningPanel
                  stage={displayedStage}
                  title={locations[displayedStage]}
                  description={descriptions[displayedStage]}
                  scenario={clean}
                  result={result}
                  preview={previewed !== null}
                  onReferences={() => {
                    setPreviewed(null);
                    setTab('references');
                  }}
                />
                <BudgetFormulaPanel scenario={clean} result={result} />
              </section>
              <aside
                id="budget-results"
                tabIndex={-1}
                className="results-card panel"
                aria-label="Resultados del presupuesto"
              >
                <div className="panel-heading">
                  <div>
                    <h2>Resultados</h2>
                    <p className="workspace-caption">
                      Pérdida a {form.wavelength} nm ·{' '}
                      {form.direction === 'downstream' ? 'descendente' : 'ascendente'}
                    </p>
                  </div>
                </div>
                <div aria-live="polite" aria-atomic="true">
                  {result.valid ? (
                    <>
                      <div className={`status status-${result.status}`}>
                        {result.status === 'sufficient' ? (
                          <CheckCircle2 size={17} aria-hidden="true" />
                        ) : (
                          <TriangleAlert size={17} aria-hidden="true" />
                        )}
                        {statusLabels[result.status]}
                      </div>
                      <div className="total-loss">
                        <span>Pérdida total de la ruta</span>
                        <strong data-testid="total-loss">
                          {number(result.total)}
                          <small> dB</small>
                        </strong>
                      </div>
                      <p className="budget-range">
                        Intervalo del perfil: {clean.minBudget.toLocaleString('es-CO')}–
                        {clean.maxBudget.toLocaleString('es-CO')} dB
                      </p>
                      <div className="budget-range-track" aria-hidden="true">
                        <span
                          className="budget-range-window"
                          style={{
                            left: `${(clean.minBudget / scaleMax) * 100}%`,
                            width: `${((clean.maxBudget - clean.minBudget) / scaleMax) * 100}%`,
                          }}
                        />
                        <span
                          className="budget-range-marker"
                          style={{ left: `${(result.total / scaleMax) * 100}%` }}
                        />
                      </div>
                      <div className="metric-row">
                        <Metric label="Margen restante" value={number(result.margin)} unit="dB" />
                        <Metric
                          label="Reserva de ingeniería"
                          value={number(form.reserve)}
                          unit="dB"
                        />
                      </div>
                    </>
                  ) : (
                    <div className="invalid" role="alert">
                      <strong>Faltan datos para calcular</strong>
                      <p>
                        Corrige los campos indicados o usa «Cargar ejemplo» para probar el cálculo.
                      </p>
                      <div className="invalid-groups">
                        {problems.map((group) => (
                          <section key={group.section} className="invalid-group">
                            <h4>
                              {group.number ? (
                                <span className="section-number">{group.number}</span>
                              ) : (
                                <span className="invalid-dot" aria-hidden="true" />
                              )}
                              {group.title}
                            </h4>
                            <ul>
                              {group.entries.map((entry) => (
                                <li key={entry.place}>
                                  <strong>{entry.place}</strong>
                                  <ul>
                                    {entry.actions.map((todo) => (
                                      <li key={todo}>{todo}</li>
                                    ))}
                                  </ul>
                                </li>
                              ))}
                            </ul>
                          </section>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                {result.valid && (
                  <section className="link-card" data-testid="bidirectional-link">
                    <h3>Enlace bidireccional</h3>
                    <fieldset className="mode-fieldset">
                      <legend>Modo de cálculo del enlace</legend>
                      {LINK_MODES.map((m) => (
                        <label className="mode-option" key={m.id}>
                          <input type="radio" value={m.id} {...register('linkMode')} />
                          <span>
                            <strong>{m.label}</strong>
                            <small>{m.hint}</small>
                          </span>
                        </label>
                      ))}
                    </fieldset>
                    {link.valid && link.available ? (
                      <>
                        {mode === 'conservative' && (
                          <>
                            {linkRow(link.downstream)}
                            {linkRow(link.upstream)}
                            <p
                              className={`link-verdict ${link.ok ? 'link-verdict-ok' : 'link-verdict-bad'}`}
                            >
                              {linkVerdict(link)}
                            </p>
                          </>
                        )}
                        {mode === 'nominal' && (
                          <>
                            <fieldset className="power-fieldset">
                              <legend>Potencia típica de transmisión (dBm)</legend>
                              <div className="power-grid">
                                <DbmField
                                  label="OLT · potencia típica de transmisión (dBm)"
                                  placeholder="p. ej. 3"
                                  registration={register('nominal.oltTx', { valueAsNumber: true })}
                                />
                                <DbmField
                                  label="ONU · potencia típica de transmisión (dBm)"
                                  placeholder="p. ej. 3"
                                  registration={register('nominal.onuTx', { valueAsNumber: true })}
                                />
                              </div>
                            </fieldset>
                            {link.nominal ? (
                              <>
                                {linkRow(link.nominal.downstream, true)}
                                {linkRow(link.nominal.upstream, true)}
                                <p
                                  className={`link-verdict ${link.nominal.downstream.status === 'ok' && link.nominal.upstream.status === 'ok' ? 'link-verdict-ok' : 'link-verdict-bad'}`}
                                >
                                  {linkVerdict(link.nominal)}
                                </p>
                              </>
                            ) : (
                              <p className="field-note">
                                Introduce la potencia típica del fabricante o de tus mediciones; las
                                hojas de datos solo publican mínimo y máximo.
                              </p>
                            )}
                          </>
                        )}
                        {mode === 'measured' && (
                          <>
                            <fieldset className="power-fieldset">
                              <legend>Lecturas del enlace existente (dBm)</legend>
                              <div className="power-grid">
                                <DbmField
                                  label="OLT Tx (dBm)"
                                  registration={register('measured.olt.tx', {
                                    valueAsNumber: true,
                                  })}
                                />
                                <DbmField
                                  label="OLT Rx (dBm, por ONU)"
                                  registration={register('measured.olt.rx', {
                                    valueAsNumber: true,
                                  })}
                                />
                                <DbmField
                                  label="ONU Tx (dBm)"
                                  registration={register('measured.onu.tx', {
                                    valueAsNumber: true,
                                  })}
                                />
                                <DbmField
                                  label="ONU Rx (dBm)"
                                  registration={register('measured.onu.rx', {
                                    valueAsNumber: true,
                                  })}
                                />
                                <NumberField
                                  label="Exactitud de la lectura (dB)"
                                  unit="dB"
                                  step="0.1"
                                  registration={register('measured.uncertainty', {
                                    valueAsNumber: true,
                                  })}
                                />
                              </div>
                              <p className="field-note">
                                ≈3 dB si lees el equipo (DDM/OMCI); ≈0,5 dB con medidor de potencia
                                calibrado.
                              </p>
                            </fieldset>
                            {link.measured &&
                            (link.measured.downstream || link.measured.upstream) ? (
                              <>
                                {link.measured.downstream && measuredRow(link.measured.downstream)}
                                {link.measured.upstream && measuredRow(link.measured.upstream)}
                              </>
                            ) : (
                              <p className="field-note">
                                Introduce al menos una lectura (Tx y Rx de un sentido) para
                                compararla con el cálculo.
                              </p>
                            )}
                          </>
                        )}
                      </>
                    ) : (
                      <p className="field-note">
                        Introduce las potencias de los transceptores (clase personalizada) para
                        evaluar el enlace.
                      </p>
                    )}
                    <a className="link-diagram-anchor" href="#link-diagram">
                      Ver el diagrama de bloques del enlace
                    </a>
                  </section>
                )}
                <div className="breakdown">
                  <div className="breakdown-heading">
                    <h3>Desglose de pérdidas</h3>
                  </div>
                  <div className="breakdown-group">
                    <label htmlFor="breakdown-grouping">Agrupar la pérdida</label>
                    <select
                      id="breakdown-grouping"
                      aria-label="Agrupación del desglose"
                      aria-describedby="breakdown-help"
                      value={grouping}
                      onChange={(e) => setGrouping(e.target.value as typeof grouping)}
                    >
                      <option value="mechanism">Por mecanismo (qué la causa)</option>
                      <option value="location">Por ubicación (dónde ocurre)</option>
                    </select>
                    <p className="breakdown-help" id="breakdown-help" data-testid="breakdown-help">
                      {grouping === 'mechanism'
                        ? 'Por mecanismo: agrupa por la causa física de la pérdida (fibra, pares de conectores, empalmes de fusión y splitters). Son las cuatro causas que suman la pérdida total.'
                        : 'Por ubicación: agrupa por el lugar de la red donde ocurre (central, alimentador, cierre, distribución, NAP, acometida y vivienda). Es la misma pérdida total, repartida por tramo.'}
                    </p>
                  </div>
                  {result.valid &&
                    Object.entries(
                      grouping === 'mechanism' ? result.byMechanism : result.byLocation,
                    ).map(([key, value], i) => (
                      <div className="loss-row" key={key}>
                        <span>
                          <i
                            className={`loss-dot tone-${i % 4}`}
                            style={
                              grouping === 'location'
                                ? { background: NETWORK_STAGE_PALETTE[key as Location].accent }
                                : undefined
                            }
                          />
                          {grouping === 'mechanism'
                            ? mechanismLabels[key as keyof typeof result.byMechanism]
                            : `${LOCATIONS.indexOf(key as Location) + 1} · ${locations[key as Location]}`}
                        </span>
                        <strong>
                          {number(value)} <small>dB</small>
                        </strong>
                        <div
                          className={`loss-bar tone-${i % 4}`}
                          style={{
                            width: `${result.total ? (value / result.total) * 100 : 0}%`,
                            ...(grouping === 'location'
                              ? { background: NETWORK_STAGE_PALETTE[key as Location].accent }
                              : {}),
                          }}
                        />
                      </div>
                    ))}
                </div>
              </aside>
            </div>
            <section className="panel parameters" id="parameters" tabIndex={-1}>
              <div className="panel-heading">
                <div>
                  <h2>Parámetros de la ruta</h2>
                  <p className="workspace-caption">
                    Los resultados se actualizan al editar los campos.
                  </p>
                </div>
              </div>
              <form onSubmit={(e) => e.preventDefault()} noValidate>
                <div className="profile-grid">
                  <label>
                    Perfil óptico
                    <select
                      aria-label="Perfil óptico"
                      value={form.opticalClass}
                      onChange={(e) => selectClass(e.target.value as Scenario['opticalClass'])}
                    >
                      <option value="B+">GPON B+ · 13–28 dB</option>
                      <option value="C+">GPON C+ · 17–32 dB</option>
                      <option value="D">GPON D (UIT-T, informativo) · 20–35 dB</option>
                      <option value="custom">Límites de equipo personalizados</option>
                    </select>
                  </label>
                  <label>
                    Dirección / longitud de onda
                    <select
                      aria-label="Dirección / longitud de onda"
                      value={form.direction}
                      onChange={(e) => {
                        const direction = e.target.value as Scenario['direction'];
                        setValue('direction', direction);
                        setValue('wavelength', direction === 'downstream' ? 1490 : 1310);
                      }}
                    >
                      <option value="downstream">Descendente · 1490 nm</option>
                      <option value="upstream">Ascendente · 1310 nm</option>
                    </select>
                  </label>
                  <NumberField
                    label="Reserva de ingeniería"
                    unit="dB"
                    registration={register('reserve', { valueAsNumber: true })}
                  />
                  {form.opticalClass === 'custom' && (
                    <>
                      <NumberField
                        label="Pérdida mínima"
                        unit="dB"
                        registration={register('minBudget', { valueAsNumber: true })}
                      />
                      <NumberField
                        label="Pérdida máxima"
                        unit="dB"
                        registration={register('maxBudget', { valueAsNumber: true })}
                      />
                    </>
                  )}
                </div>
                <p className="field-note">
                  {form.opticalClass === 'custom'
                    ? 'Los límites personalizados son supuestos editables: verifica las fichas de la OLT/ONT antes de usarlos.'
                    : 'ITU-T G.984.2 (2019): B+ tabla A.2; C+ tabla V.3 y D tabla V.4 (apéndice informativo). Son intervalos ODN, no una combinación de equipos homologada.'}
                </p>
                <p className="field-note">
                  “C++” no es una clase de la UIT-T: es una etiqueta de fabricantes con rangos
                  distintos. Para ese módulo usa «personalizado» con los datos de su hoja de datos
                  (UIT-T G.984.2 define B+, C+ y D).
                </p>
                <p className="field-note">
                  C+ y D suponen FEC (BER previo 10⁻⁴); B+ se especifica para BER 10⁻¹⁰.
                </p>
                <fieldset className="power-fieldset">
                  <legend>Potencias de los transceptores (dBm)</legend>
                  <p className="field-note">
                    dBm es potencia absoluta; la penalización de camino va en dB. Valores por
                    defecto de ITU-T G.984.2 (B+: tabla A.1; C+: tabla V.1; D: tabla V.2). Solo se
                    editan con el perfil personalizado; verifica la hoja de datos del SFP/ONT.
                  </p>
                  <p className="field-note">
                    32 dB (presupuesto, pérdida) no es −32 dBm (sensibilidad): la sensibilidad es un
                    nivel de potencia absoluto; el presupuesto es una diferencia entre niveles.
                  </p>
                  <p className="field-note" data-testid="module-class-line">
                    {`Clase del módulo: ${form.opticalClass === 'custom' ? 'personalizado' : form.opticalClass} (UIT-T G.984.2)`}
                  </p>
                  <p className="field-note">
                    Un módulo «C++» o de un fabricante concreto se introduce como personalizado con
                    los datos de su hoja.
                  </p>
                  {POWER_GROUPS.map((group) => (
                    <div
                      className="power-group"
                      role="group"
                      aria-labelledby={`power-group-${group.id}`}
                      key={group.id}
                    >
                      {group.heading ? (
                        <h4 className="power-group-title" id={`power-group-${group.id}`}>
                          {group.heading}
                        </h4>
                      ) : null}
                      <div className="power-grid">
                        {POWER_FIELDS.filter((f) => group.match(f.name)).map((field) => (
                          <label className="number-field" key={field.name}>
                            <span>{field.label}</span>
                            <span className="input-unit">
                              <input
                                aria-label={field.label}
                                type="number"
                                step="0.01"
                                disabled={form.opticalClass !== 'custom'}
                                {...register(field.name, { valueAsNumber: true })}
                              />
                              <span>{field.unit}</span>
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </fieldset>
                <fieldset>
                  <legend>
                    <span className="section-number">1</span>
                    Tramos de fibra
                  </legend>
                  <p className="field-note">
                    {sourceLabel()} Las longitudes incluyen reservas y latiguillos. No se evalúa la
                    superposición de vídeo a 1550 nm.
                  </p>
                  <div className="fibre-grid">
                    {form.fibres?.map((f, i) => (
                      <div
                        className={`segment-card ${selected === f.location ? 'selected' : ''}`}
                        key={f.id}
                        style={stageStyle(f.location)}
                      >
                        <button
                          type="button"
                          className="segment-title"
                          aria-pressed={selected === f.location}
                          onClick={() => setSelected(f.location)}
                        >
                          <span className="stage-number">{LOCATIONS.indexOf(f.location) + 1}</span>
                          {locations[f.location]}
                          <ChevronRight size={14} />
                        </button>
                        <NumberField
                          label={`${locations[f.location]} · longitud`}
                          unit="km"
                          registration={register(`fibres.${i}.lengthKm`, { valueAsNumber: true })}
                        />
                        <NumberField
                          label={`${locations[f.location]} · α ${form.wavelength}`}
                          unit="dB/km"
                          step="0.001"
                          registration={register(`fibres.${i}.attenuation.${form.wavelength}`, {
                            valueAsNumber: true,
                          })}
                        />
                        <label className="source-field">
                          Fuente / supuesto
                          <input {...register(`fibres.${i}.source`)} />
                        </label>
                        <span className="segment-loss">
                          {result.valid
                            ? number(f.lengthKm * f.attenuation[String(form.wavelength) as '1490'])
                            : '—'}{' '}
                          dB
                        </span>
                      </div>
                    ))}
                  </div>
                </fieldset>
                <div className="lower-inputs">
                  <fieldset>
                    <legend>
                      <span className="section-number">2</span>
                      Conexiones y empalmes
                    </legend>
                    <p className="field-note">
                      Cuenta cada par de conectores una sola vez. Agrupa por ubicación o usa
                      cantidad = 1 para componentes individuales.
                    </p>
                    <p className="callout" role="note">
                      Cada par acoplado cuenta 0,5 dB — no cada conector. Dos conectores enfrentados
                      en un adaptador son 1 par = 0,5 dB, no 1 dB.
                    </p>
                    <p className="field-note">
                      El conector del puerto del SFP del OLT forma parte de la potencia especificada
                      del transceptor (UIT-T G.984.1 / G.983.1): cuenta los pares a partir del ODF.
                      Para un diseño más conservador añade un par en «Central».
                    </p>
                    {connections.fields.map((field, i) => (
                      <div className="connection-row" key={field.id}>
                        <label>
                          Tipo
                          <select {...register(`connections.${i}.kind`)}>
                            <option value="connector">Par de conectores</option>
                            <option value="splice">Empalme de fusión</option>
                          </select>
                        </label>
                        <label>
                          Ubicación
                          <select {...register(`connections.${i}.location`)}>
                            {locationOptions}
                          </select>
                        </label>
                        <NumberField
                          label={`Cantidad ${i + 1}`}
                          unit="×"
                          step="1"
                          registration={register(`connections.${i}.count`, { valueAsNumber: true })}
                        />
                        <NumberField
                          label={`Pérdida unitaria ${i + 1}`}
                          unit="dB"
                          registration={register(`connections.${i}.lossDb`, {
                            valueAsNumber: true,
                          })}
                        />
                        <Button
                          type="button"
                          aria-label={`Eliminar conexión ${i + 1}`}
                          onClick={() => connections.remove(i)}
                        >
                          <X size={14} />
                        </Button>
                        <label className="connection-source">
                          Fuente / supuesto
                          <input {...register(`connections.${i}.source`)} />
                        </label>
                      </div>
                    ))}
                    <Button
                      type="button"
                      disabled={connections.fields.length >= 200}
                      onClick={() =>
                        connections.append({
                          id: crypto.randomUUID(),
                          location: selected,
                          kind: 'connector',
                          count: 1,
                          lossDb: 0.5,
                          source: 'Editable educational assumption',
                        })
                      }
                    >
                      <Plus size={14} />
                      Añadir conexión / empalme
                    </Button>
                  </fieldset>
                  <fieldset>
                    <legend>
                      <span className="section-number">3</span>
                      Etapas de división
                    </legend>
                    <p className="field-note">
                      Se atraviesa una salida por etapa. La relación no determina la pérdida real.
                      Revisa si la ficha ya incluye conectores.
                    </p>
                    {splitters.fields.map((field, i) => (
                      <div className="splitter-card" key={field.id}>
                        <div className="splitter-heading">
                          <strong>
                            Etapa {i + 1} · {i === 0 ? 'Cierre' : 'NAP'}
                          </strong>
                          {i === 1 && (
                            <Button
                              type="button"
                              aria-label="Eliminar segundo splitter"
                              onClick={() => splitters.remove(i)}
                            >
                              <X size={14} />
                            </Button>
                          )}
                        </div>
                        <div className="splitter-fields">
                          <label>
                            Relación de división
                            <select
                              aria-label={`Relación de división ${i + 1}`}
                              value={form.splitters?.[i]?.ratio ?? 32}
                              onChange={(e) => {
                                const ratio = Number(
                                  e.target.value,
                                ) as Scenario['splitters'][number]['ratio'];
                                setValue(`splitters.${i}.ratio`, ratio);
                                setValue(`splitters.${i}.lossDb`, splitAssumptions[ratio]);
                                setValue(
                                  `splitters.${i}.source`,
                                  'Editable educational assumption; verify exact PLC datasheet',
                                );
                              }}
                            >
                              {[2, 4, 8, 16, 32, 64].map((r) => (
                                <option key={r} value={r}>
                                  1:{r}
                                </option>
                              ))}
                            </select>
                          </label>
                          <NumberField
                            label={`Pérdida splitter ${i + 1}`}
                            unit="dB"
                            registration={register(`splitters.${i}.lossDb`, {
                              valueAsNumber: true,
                            })}
                          />
                        </div>
                        <label className="source-field">
                          Fuente / supuesto
                          <input {...register(`splitters.${i}.source`)} />
                        </label>
                      </div>
                    ))}
                    {splitters.fields.length < 2 && (
                      <Button
                        type="button"
                        onClick={() =>
                          splitters.append({
                            id: crypto.randomUUID(),
                            location: 'nap',
                            ratio: 2,
                            lossDb: 3.8,
                            source: 'Editable educational assumption; verify exact PLC datasheet',
                          })
                        }
                      >
                        <Plus size={14} />
                        Añadir splitter NAP opcional
                      </Button>
                    )}
                  </fieldset>
                </div>
              </form>
            </section>
            <section className="panel link-diagram-panel" id="link-diagram">
              <div className="panel-heading">
                <div>
                  <h2>Diagrama de bloques del enlace</h2>
                </div>
              </div>
              <div className="link-diagram-body">
                <label className="check-field">
                  <input
                    type="checkbox"
                    checked={showExtender}
                    onChange={(e) => setShowExtender(e.target.checked)}
                  />
                  Mostrar extensor de alcance (informativo)
                </label>
                <p className="field-note">
                  Un EDFA de banda C no amplifica 1490/1310 nm; para extender el alcance se usa un
                  extensor OA/SOA u OEO (UIT-T G.984.6). No entra en el cálculo.
                </p>
                <LinkBlockDiagram scenario={clean} showExtender={showExtender} />
              </div>
            </section>
            {(saved.length > 0 || (compared && compare)) && (
              <section className="panel scenarios" id="scenario-library" tabIndex={-1}>
                {saved.length > 0 && (
                  <div className="saved-list">
                    {saved.map((scenario, i) => (
                      <div key={`${scenario.name}-${i}`}>
                        <strong>{scenario.name}</strong>
                        <Button onClick={() => reset(prepare(structuredClone(scenario)))}>
                          Cargar
                        </Button>
                        <Button onClick={() => setCompare(scenario)}>
                          <GitCompareArrows size={14} />
                          Comparar
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
                {compared && compare && (
                  <div className="comparison">
                    <h3>Diseño actual frente al guardado: {compare.name}</h3>
                    {result.valid && compared.valid ? (
                      <>
                        <p>
                          Pérdida total: {number(result.total)} / {number(compared.total)} dB
                        </p>
                        <p>
                          Actual menos guardado · pérdida Δ ={' '}
                          {number(result.total - compared.total)} dB · {'margen Δ'} ={' '}
                          {number(result.margin - compared.margin)} dB
                        </p>
                        <p>
                          Compara dirección, longitud de onda, perfil y supuestos antes de
                          interpretar diferencias.
                        </p>
                      </>
                    ) : (
                      <p>Ambos escenarios deben ser válidos.</p>
                    )}
                    <Button onClick={() => setCompare(null)}>Cerrar comparación</Button>
                  </div>
                )}
              </section>
            )}
          </>
        )}
        {tab === 'learn' && (
          <section className="panel learning">
            <h2>Cómo interpretar el presupuesto óptico</h2>
            <div className="learning-grid">
              <article>
                <h3>dB ≠ dBm</h3>
                <p>
                  dB describe una relación: L = 10 log₁₀(Pin/Pout). Una pérdida de 3 dB deja
                  aproximadamente la mitad de la potencia. dBm es potencia absoluta respecto a 1 mW.
                  Resta pérdidas en dB a la potencia emitida en dBm para estimar la potencia
                  recibida.
                </p>
              </article>
              <article>
                <h3>Ejemplo educativo resuelto</h3>
                <ol>
                  <li>10 km × 0,35 dB/km = 3,50 dB</li>
                  <li>2 × 0,50 dB = 1,00 dB</li>
                  <li>6 × 0,10 dB = 0,60 dB</li>
                  <li>1:32 PLC = 17,00 dB</li>
                  <li>L = 3,50 + 1,00 + 0,60 + 17,00 = 22,10 dB</li>
                  <li>M = 28,00 − 22,10 − 3,00 = 2,90 dB</li>
                </ol>
                <p>
                  Fuente: ejemplo de aula. Los valores son supuestos ilustrativos, no límites
                  normativos ni mediciones de campo.
                </p>
              </article>
              <article data-testid="mechanisms-note">
                <h3>La pérdida se suma solo por cuatro mecanismos</h3>
                <p>
                  Cada decibelio de pérdida física viene de uno de estos cuatro elementos, y cada
                  uno se cuenta una sola vez:
                </p>
                <ol>
                  <li>
                    <strong>Fibra:</strong> longitud × atenuación a la longitud de onda del
                    escenario (dB/km).
                  </li>
                  <li>
                    <strong>Conectores:</strong> cada par de conectores acoplados cuenta una vez.
                  </li>
                  <li>
                    <strong>Empalmes de fusión:</strong> cada unión permanente de dos fibras.
                  </li>
                  <li>
                    <strong>Splitters:</strong> solo las etapas que atraviesa la ruta (no todas las
                    salidas).
                  </li>
                </ol>
                <p>
                  <strong>Lo que no se suma:</strong> el cierre, los postes, la NAP, la roseta y la
                  ONT no tienen una pérdida propia; solo cuentan la fibra, los conectores, los
                  empalmes o el splitter que contienen. Así se evita contar dos veces el mismo
                  componente. La reserva de ingeniería es un margen de previsión aparte, no es
                  atenuación.
                </p>
              </article>
              <article data-testid="sfp-note">
                <h3>Módulos SFP en GPON</h3>
                <p>
                  Los extremos del enlace son transceptores ópticos enchufables (SFP) o equivalentes
                  integrados. Cada uno transmite y recibe por una sola fibra con distinta longitud
                  de onda.
                </p>
                <div className="table-scroll">
                  <table className="sfp-table">
                    <caption className="sr-only">Módulos ópticos de la OLT y de la ONU/ONT</caption>
                    <thead>
                      <tr>
                        <th scope="col">Módulo</th>
                        <th scope="col">Transmite</th>
                        <th scope="col">Recibe</th>
                        <th scope="col">Qué mirar en su hoja de datos</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <th scope="row">OLT (SFP GPON, SC)</th>
                        <td>1490 nm continuo</td>
                        <td>1310 nm en ráfaga (APD)</td>
                        <td>
                          Clase, Tx mín./máx., sensibilidad, sobrecarga, rango dinámico de ráfaga,
                          temperatura, DDM
                        </td>
                      </tr>
                      <tr>
                        <th scope="row">ONU / ONT (integrado o stick SFP)</th>
                        <td>1310 nm en ráfaga</td>
                        <td>1490 nm continuo</td>
                        <td>Clase, Tx mín./máx., sensibilidad, sobrecarga, conector, DDM</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p>
                  <strong>Misma clase no es el mismo módulo:</strong> fabricantes distintos publican
                  los mismos límites B+ (Tx +1,5/+5 dBm, sensibilidad −28 dBm, sobrecarga −8 dBm)
                  pero difieren en temperatura (comercial o industrial) y en el rango dinámico de
                  ráfaga. “C++” no figura entre las clases UIT-T: es una etiqueta de fabricantes.
                </p>
                <p>
                  En la hoja de datos localiza: potencia de transmisión media mínima y máxima,
                  sensibilidad mínima, sobrecarga mínima, penalización, longitud de onda, tasa de
                  extinción (OLT &gt; 8,2 dB; ONU &gt; 10 dB), clase, temperatura, DDM y conector.
                </p>
                <p>
                  La UIT-T no exige UPC ni APC; el FTTH Handbook señala que en FTTH se usan
                  generalmente APC por su pérdida de retorno y que un APC no se acopla con un PC. La
                  ODN debe cumplir ORL &gt; 32 dB. Introduce esos valores en “Potencias de los
                  transceptores” (perfil personalizado).
                </p>
              </article>
              <article data-testid="updown-note">
                <h3>Ascendente y descendente</h3>
                <p>
                  Prx(dBm) = Ptx(dBm) − L(dB). El peor caso usa la Tx mínima y la sensibilidad; el
                  mejor caso usa la Tx máxima y la sobrecarga. Sensibilidad ≠ sobrecarga: la primera
                  es la potencia mínima que el receptor necesita; la segunda, la máxima que tolera
                  sin saturarse.
                </p>
                <p>
                  Cada sentido tiene su propia longitud de onda y su propia atenuación de fibra:
                  1490 nm hacia abajo (OLT → ONU) y 1310 nm hacia arriba (ONU → OLT) comparten una
                  sola fibra mediante multiplexación por longitud de onda (WDM).
                </p>
              </article>
              <article data-testid="extender-note">
                <h3>EDFA y extensores de alcance</h3>
                <p>
                  Un EDFA amplifica la banda C (≈ 1530–1565 nm). El GPON usa 1490 nm hacia abajo y
                  1310 nm hacia arriba, fuera de esa banda: un EDFA colocado después de la OLT no
                  amplifica esas señales. Solo aparece en la superposición de vídeo a 1550 nm.
                </p>
                <p>
                  Para llegar más lejos, la UIT-T G.984.6 define un extensor a mitad de tramo
                  (amplificador óptico, en la práctica SOA, o regenerador OEO). Con un extensor el
                  presupuesto se divide en dos tramos, cada uno con su propia pérdida y sus propios
                  puntos de referencia; esta calculadora lo dibuja de forma informativa y no lo
                  incluye en el cálculo.
                </p>
              </article>
              <article data-testid="modes-note">
                <h3>Teórico, conservador y medido</h3>
                <p>
                  Hay tres formas de calcular el enlace: <strong>conservador</strong> (Tx mínima
                  garantizada, sensibilidad y pérdidas máximas), <strong>nominal</strong> (con la
                  potencia típica que tú introduces) y <strong>medido</strong> (lecturas de un
                  enlace ya instalado comparadas con la pérdida calculada).
                </p>
                <p>
                  Los límites de la norma son valores garantizados de peor caso que ya incluyen
                  temperatura y envejecimiento (UIT-T G.984.2, 8.2). Un módulo real transmite dentro
                  del intervalo; las hojas de datos no publican un valor típico.
                </p>
                <p>32 dB (presupuesto, pérdida) no es −32 dBm (sensibilidad).</p>
                <p>
                  Lectura del equipo: ±2–3 dB (G.984.2 Anexo B; SFF-8472); certifica con un medidor
                  calibrado.
                </p>
                <p>
                  La reserva (≈3 dB según la FOA) cubre la degradación del enlace; el envejecimiento
                  del transceptor ya está en los límites, no lo cuentes dos veces.
                </p>
              </article>
              <article>
                <h3>Prueba un segundo diseño</h3>
                <p>
                  Guarda el ejemplo y aumenta el feeder 5 km a 0,35 dB/km: la pérdida aumenta 1,75
                  dB hasta 23,85 dB y el margen baja a 1,15 dB. Con 10 km adicionales, la pérdida
                  llega a 25,60 dB: dentro de B+, pero sin reserva suficiente (−0,60 dB). Con 20 km
                  adicionales, alcanza 29,10 dB y supera B+.
                </p>
              </article>
            </div>
            <h3>Glosario</h3>
            <dl className="glossary">
              {[
                ['OLT', 'Terminal de línea óptica en la central.'],
                ['ODF', 'Distribuidor óptico para terminaciones de fibra.'],
                [
                  'ODN',
                  'Red óptica de distribución: árbol de fibras con splitters, filtros y otros dispositivos pasivos entre la OLT y las ONT (UIT-T G.984.1, 3.2.6).',
                ],
                [
                  'Trayecto óptico',
                  'Todos los elementos en serie entre los puntos de referencia S y R: la fibra, los conectores, los empalmes y los splitters que atraviesa la señal (UIT-T G.Sup39, 6.4; G.984.2, 8.2.7). La escena muestra un trayecto de la ODN.',
                ],
                [
                  'Presupuesto de potencia',
                  'Diferencia entre la potencia que entrega el transmisor y la que necesita el receptor. La pérdida del trayecto (en dB) debe caber dentro de ese presupuesto; no son lo mismo: el presupuesto es lo que permite el enlace y la pérdida es lo que consume el trayecto.',
                ],
                ['PLC', 'Splitter de circuito óptico planar.'],
                [
                  'CTO / NAP',
                  'Terminal de distribución/acceso óptico; una caja, no una pérdida fija.',
                ],
                ['ONT', 'Terminal de red óptica en la vivienda.'],
                [
                  'Par acoplado',
                  'Dos conectores enfrentados en un adaptador: cuentan como un solo par (0,5 dB), no como dos conectores.',
                ],
                [
                  'Potencia recibida (Prx)',
                  'Potencia en dBm que llega al receptor: Prx = Ptx − pérdida. Debe estar entre la sensibilidad y la sobrecarga.',
                ],
                [
                  'Sensibilidad vs presupuesto',
                  'La sensibilidad es un nivel absoluto en dBm (p. ej. −28 dBm); el presupuesto es una pérdida en dB (p. ej. 28 dB). 32 dB no es −32 dBm.',
                ],
                [
                  'Mínimo garantizado vs típico',
                  'La norma y las hojas de datos garantizan un mínimo y un máximo de potencia; el valor típico no se publica y debe medirlo o aportarlo el usuario.',
                ],
                [
                  'EDFA',
                  'Amplificador óptico de fibra dopada con erbio. Su banda de ganancia útil es la C (≈ 1530–1565 nm, UIT-T G.Sup39), así que no amplifica 1490 nm (descendente) ni 1310 nm (ascendente) del GPON. En GPON aparece solo en la superposición de vídeo a 1550 nm.',
                ],
                [
                  'Extensor de alcance',
                  'Equipo a mitad de tramo que alarga el alcance de una PON: amplificador óptico (en la práctica SOA) o regenerador OEO, con puntos S′/R′ y R′/S′ propios (UIT-T G.984.6). Con un extensor el presupuesto se divide en dos tramos.',
                ],
                [
                  'S/R y R/S',
                  'Puntos de referencia de la UIT-T G.984.1: S/R en la fibra justo después del conector del equipo emisor y R/S justo antes del conector del equipo receptor. El conector del equipo queda fuera de la ventana de pérdida del ODN.',
                ],
                [
                  'DDM / OMCI',
                  'Monitorización digital del transceptor (SFF-8472) y del ONU (UIT-T G.988): informan la potencia de transmisión y de recepción en dBm con una exactitud de ±2–3 dB; sirven para tendencias, no para certificar.',
                ],
                [
                  'SFP (módulo transceptor)',
                  'Small Form-factor Pluggable: transceptor óptico enchufable (SFF-8472, origen en el INF-8074 de 2000). SFP+ es la variante de 10 Gbit/s (SFF-8431) y no se usa en GPON.',
                ],
                [
                  'Módulo de la OLT (SFP GPON)',
                  'Un solo conector SC y una fibra: transmite de forma continua a 1490 nm y recibe a 1310 nm en modo ráfaga con un fotodiodo de avalancha (APD). Su hoja de datos fija Tx, sensibilidad y sobrecarga.',
                ],
                [
                  'Módulo de la ONU / ONT (stick SFP)',
                  'Transmite a 1310 nm en ráfaga y recibe a 1490 nm de forma continua. Puede ir integrado en la ONT o ser un «stick» SFP enchufable (p. ej. 1310 nm Tx / 1490 nm Rx, SC/APC).',
                ],
                [
                  'Modo ráfaga (burst mode)',
                  'Cada ONU solo emite en su ventana de tiempo ascendente, así que el receptor de la OLT debe tener alta sensibilidad y gran rango dinámico (UIT-T G.984.2, 8.3.2) para tramas con potencias distintas.',
                ],
                [
                  'BiDi / una fibra (WDM)',
                  'El multiplexor por longitud de onda va dentro del módulo: 1490 nm baja y 1310 nm sube por la misma fibra. Bandas UIT-T G.984.2, 8.2.5: 1480–1500 nm descendente y 1260–1360 nm ascendente.',
                ],
                [
                  'Clase del módulo (B+, C+, D, «C++»)',
                  'B+ (anexo normativo), C+ y D (apéndice informativo) son clases de la UIT-T G.984.2. «C++» no es una clase de la UIT-T: es una etiqueta de fabricantes con rangos distintos. Misma clase no implica mismo módulo: compara la hoja de datos.',
                ],
                [
                  'SC/UPC y SC/APC',
                  'UPC: pulido plano; APC: pulido angular. La UIT-T no exige uno u otro; el FTTH Handbook indica que en FTTH se usa generalmente APC por su pérdida de retorno y que un APC no se acopla con un PC. La ODN exige ORL > 32 dB.',
                ],
                [
                  'ONU y ONT',
                  'Según la UIT-T G.984.1 (3.2.8), una ONT es un único dispositivo de abonado que termina un extremo de la ODN y es un caso particular de ONU.',
                ],
                [
                  'Tasa de extinción',
                  'Razón entre la potencia del nivel «1» y del «0» del transmisor. UIT-T G.984.2: OLT Tx > 8,2 dB (Tabla 2c) y ONU Tx > 10 dB (Tabla 2f-1). Es un dato de la hoja de datos del módulo.',
                ],
                ['SC/APC', 'Formato de conector óptico de contacto físico angular.'],
              ].map(([term, definition]) => (
                <div key={term}>
                  <dt>{term}</dt>
                  <dd>{definition}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
        {tab === 'references' && (
          <section className="panel references" id="technical-source">
            <h2>Fuentes y metodología de cálculo</h2>
            <p>
              Las pérdidas del ejemplo son supuestos de aula, no mediciones. Para un proyecto real,
              usa las fichas de los componentes instalados.
            </p>
            <div className="methodology">
              <code>Lf = Σ Dj αj · Lc = Σ lc,k · Ls = Σ ls,m · Lsplit = Σ Lsplit,i</code>
              <p>
                Longitudes en km; atenuación en dB/km; pérdidas, presupuesto, reserva y margen en
                dB. Las vistas por mecanismo y ubicación reagrupan los mismos registros. El mínimo
                se compara con la pérdida física, no con pérdida más reserva. Solo contribuye la
                ruta seleccionada.
              </p>
            </div>
            {sources.map((source) => (
              <article key={source.id}>
                <span className="source-kind">{source.kind}</span>
                <p>
                  {source.author}. ({source.year}). <em>{source.title}</em> ({source.version}).
                </p>
                <p>{source.locator}</p>
                {source.url && (
                  <a href={source.url} target="_blank" rel="noreferrer">
                    Consultar referencia primaria <ArrowRight size={13} />
                  </a>
                )}
              </article>
            ))}
            <p>
              Los documentos originales permanecen en docs/. La infografía PNG no define valores
              válidos por defecto: sus categorías CTO y drop/ONT pueden duplicar mecanismos físicos.
            </p>
          </section>
        )}
        <ReportPreviewModal
          open={previewOpen}
          onOpenChange={setPreviewOpen}
          scenario={clean}
          result={result}
          info={reportInfo}
          generatedAt={reportDate}
          onEditInfo={() => {
            setPreviewOpen(false);
            openReportInfo();
          }}
        />
        <ReportInfoModal
          open={reportOpen}
          info={reportInfo}
          onOpenChange={setReportOpen}
          onSave={setReportInfo}
        />
      </Workspace>
    </>
  );
}
