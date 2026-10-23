'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import {
  Activity,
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
  Eraser,
  FileText,
  PencilLine,
  FolderOpen,
  UsersRound,
  Save,
  SlidersHorizontal,
  Upload,
  X,
} from 'lucide-react';
import {
  calculate,
  DEFAULT_SCENARIO,
  LOCATIONS,
  OPTICAL_CLASSES,
  parseScenarioJson,
  type Location,
  type Scenario,
} from '@/domain/optical-budget';
import FtthScene from '@/features/ftth-visualization/FtthScene';
import StageLearningPanel from '@/features/ftth-visualization/learning/StageLearningPanel';
import BudgetFormulaPanel from '@/features/ftth-visualization/learning/BudgetFormulaPanel';
import { sources } from '@/features/references/sources';
import { downloadScenario, readScenarios, saveScenario } from '@/features/scenarios/storage';
import { Button } from '@/components/ui/button';
import NumberField from '@/components/molecules/NumberField';
import Metric from '@/components/atoms/Metric';
import Workspace from '@/components/templates/Workspace';
import { createEmptyDraft } from './empty-draft';
import { NETWORK_STAGE_PALETTE } from '@/lib/network-stages';
import { descriptions, locations, mechanismLabels, statusLabels } from './labels';
import ReportInfoModal from '@/features/report/ReportInfoModal';
import ReportPreviewModal from '@/features/report/ReportPreviewModal';
import { emptyReportInfo, readReportInfo, type ReportInfo } from '@/features/report/report-info';

const cloneDefault = () => structuredClone(DEFAULT_SCENARIO);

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
  const result = calculate(form);
  const compared = compare ? calculate(compare) : null;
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
      setSaved(saveScenario(getValues()));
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
      reset(imported);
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
  const losses = result.valid ? result.byLocation : {};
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
                downloadScenario(getValues());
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
            <p className="eyebrow">DESDE LA CENTRAL HASTA LA VIVIENDA</p>
            <h1>Sigue la fibra. Comprende el presupuesto.</h1>
            <p>
              Explora una red GPON aérea, ajusta tu diseño y descubre cómo se distribuyen las
              pérdidas ópticas.
            </p>
          </div>
          <span className="technology-pill">
            <Activity size={15} /> GPON · {form.wavelength} nm
          </span>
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
                    <span className="eyebrow">01 / EXPLORADOR DE RED</span>
                    <h2>Una ruta óptica continua</h2>
                  </div>
                  <span className="subtle-tag">Planta aérea · Colombia</span>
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
                  scenario={form}
                  result={result}
                  preview={previewed !== null}
                  onReferences={() => {
                    setPreviewed(null);
                    setTab('references');
                  }}
                />
                <BudgetFormulaPanel scenario={form} result={result} />
              </section>
              <aside
                id="budget-results"
                tabIndex={-1}
                className="results-card panel"
                aria-label="Resultados del presupuesto"
              >
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">02 / RESULTADOS EN VIVO</span>
                    <h2>Presupuesto óptico</h2>
                  </div>
                  <Activity size={19} />
                </div>
                <div aria-live="polite" aria-atomic="true">
                  {result.valid ? (
                    <>
                      <div className={`status status-${result.status}`}>
                        <CheckCircle2 size={17} />
                        {statusLabels[result.status]}
                      </div>
                      <div className="total-loss">
                        <span>PÉRDIDA TOTAL DE LA RUTA</span>
                        <strong data-testid="total-loss">
                          {number(result.total)}
                          <small> dB</small>
                        </strong>
                        <p>Atenuación física · solo la ruta seleccionada</p>
                      </div>
                      <div className="budget-scale">
                        <div
                          style={{
                            width: `${Math.min(100, (result.total / form.maxBudget) * 100)}%`,
                          }}
                        />
                      </div>
                      <div className="scale-labels">
                        <span>0 dB</span>
                        <span>Límite {form.maxBudget} dB</span>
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
                      <strong>Datos insuficientes o inválidos</strong>
                      <p>
                        Completa los campos con valores finitos válidos. Los resultados se ocultan
                        hasta validar el modelo.
                      </p>
                      <ul>
                        {result.errors.slice(0, 4).map((e, i) => (
                          <li key={i}>{e}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
                <div className="breakdown">
                  <div className="breakdown-heading">
                    <h3>Dónde ocurre la pérdida</h3>
                    <select
                      aria-label="Agrupación del desglose"
                      value={grouping}
                      onChange={(e) => setGrouping(e.target.value as typeof grouping)}
                    >
                      <option value="mechanism">Por mecanismo</option>
                      <option value="location">Por ubicación</option>
                    </select>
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
                  <span className="eyebrow">03 / PARÁMETROS DE DISEÑO</span>
                  <h2>Construye tu presupuesto de enlace</h2>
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
                    : 'ITU-T G.984.2 (2019): B+ tabla A.2; C+ tabla V.3 (apéndice informativo). Son intervalos ODN, no una combinación de equipos homologada.'}
                </p>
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
            {(saved.length > 0 || (compared && compare)) && (
              <section className="panel scenarios" id="scenario-library" tabIndex={-1}>
                {saved.length > 0 && (
                  <div className="saved-list">
                    {saved.map((scenario, i) => (
                      <div key={`${scenario.name}-${i}`}>
                        <strong>{scenario.name}</strong>
                        <Button onClick={() => reset(structuredClone(scenario))}>Cargar</Button>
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
            <span className="eyebrow">GUÍA PARA COMPRENDER LOS NÚMEROS</span>
            <h2>Un presupuesto es un límite, no una lectura de potencia.</h2>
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
                ['ODN', 'Red óptica pasiva de distribución entre OLT y ONT.'],
                ['PLC', 'Splitter de circuito óptico planar.'],
                [
                  'CTO / NAP',
                  'Terminal de distribución/acceso óptico; una caja, no una pérdida fija.',
                ],
                ['ONT', 'Terminal de red óptica en la vivienda.'],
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
            <span className="eyebrow">EVIDENCIA ANTES QUE VALORES PREDETERMINADOS</span>
            <h2>Fuentes y metodología de cálculo</h2>
            <p>
              Las pérdidas predeterminadas son supuestos educativos editables del ejemplo de aula.
              Los valores de fabricantes son ejemplos de productos concretos, no constantes
              universales. No se aportaron mediciones de campo.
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
          scenario={form}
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
