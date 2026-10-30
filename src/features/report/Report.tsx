import type { RefObject } from 'react';
import {
  calculateLink,
  LOCATIONS,
  POWER_PRESETS,
  presetPower,
  type LinkDirection,
  type MeasuredDirection,
  type MeasuredVerdict,
  type PowerParameters,
  type Calculation,
  type Mechanism,
  type Scenario,
} from '@/domain/optical-budget';
import LinkBlockDiagram from '@/features/ftth-visualization/LinkBlockDiagram';
import {
  linkStatusLabels,
  locations,
  mechanismLabels,
  statusLabels,
} from '@/features/optical-budget/labels';
import { apaParts, apaSources } from '@/features/references/sources';
import { APP_NAME, APP_VERSION } from '@/lib/version';
import { hasTeam, type ReportInfo } from './report-info';

interface ReportProps {
  scenario: Scenario;
  result: Calculation;
  info: ReportInfo;
  generatedAt: Date;
  firstRef: RefObject<HTMLDivElement | null>;
  secondRef: RefObject<HTMLDivElement | null>;
  thirdRef: RefObject<HTMLDivElement | null>;
  fourthRef: RefObject<HTMLDivElement | null>;
}

const nf = (value: number, digits = 2) =>
  value.toLocaleString('es-CO', { minimumFractionDigits: digits, maximumFractionDigits: digits });

const signed = (value: number) => nf(value).replace('-', '−');
const range = (min: number, max: number) => `${signed(min)} … ${signed(max)}`;
const modeLabels = {
  conservative: 'conservador',
  nominal: 'nominal',
  measured: 'medido',
} as const;
const verdictLabels: Record<MeasuredVerdict, string> = {
  consistent: 'Coherente con el cálculo',
  higher:
    'La pérdida real es mayor que la calculada: limpiar e inspeccionar conectores y revisar curvaturas',
  lower: 'La pérdida real es menor que la calculada: revisar supuestos',
};
const rxStatusLabels = {
  ok: 'Cumple',
  'below-sensitivity': 'Por debajo de la sensibilidad',
  overload: 'Sobrecarga',
} as const;
const directionLabels = {
  downstream: '↓ 1490 nm OLT → ONU',
  upstream: '↑ 1310 nm ONU → OLT',
} as const;
const dbmOrDash = (value: number | undefined) => (value === undefined ? '—' : signed(value));

function DirectionTable({ rows }: { rows: readonly LinkDirection[] }) {
  return (
    <table className="report-table">
      <thead>
        <tr>
          <th>Sentido</th>
          <th className="num">Pérdida (dB)</th>
          <th className="num">Ptx mín … máx (dBm)</th>
          <th className="num">Prx mín … máx (dBm)</th>
          <th className="num">Sensibilidad + penalización (dBm)</th>
          <th className="num">Sobrecarga (dBm)</th>
          <th className="num">Margen tras reserva (dB)</th>
          <th>Estado</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.direction}>
            <td>{directionLabels[row.direction]}</td>
            <td className="num">{nf(row.loss)}</td>
            <td className="num">{range(row.txMin, row.txMax)}</td>
            <td className="num">{range(row.prxMin, row.prxMax)}</td>
            <td className="num">
              {signed(row.sensitivity)} + {nf(row.penalty)}
            </td>
            <td className="num">{signed(row.overload)}</td>
            <td className="num">{signed(row.margin)}</td>
            <td>{linkStatusLabels[row.status]}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function MeasuredTable({
  rows,
  uncertainty,
}: {
  rows: readonly MeasuredDirection[];
  uncertainty: number;
}) {
  return (
    <table className="report-table">
      <thead>
        <tr>
          <th>Sentido</th>
          <th className="num">Tx (dBm)</th>
          <th className="num">Rx (dBm)</th>
          <th className="num">Pérdida medida (dB)</th>
          <th className="num">Pérdida calculada (dB)</th>
          <th className="num">Δ (dB)</th>
          <th>Veredicto</th>
          <th>Estado Rx</th>
          <th className="num">Incertidumbre (dB)</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.direction}>
            <td>{directionLabels[row.direction]}</td>
            <td className="num">{dbmOrDash(row.tx)}</td>
            <td className="num">{dbmOrDash(row.rx)}</td>
            <td className="num">{row.measuredLoss === undefined ? '—' : nf(row.measuredLoss)}</td>
            <td className="num">{nf(row.calculatedLoss)}</td>
            <td className="num">{row.delta === undefined ? '—' : signed(row.delta)}</td>
            <td>{row.verdict ? verdictLabels[row.verdict] : '—'}</td>
            <td>{row.rxStatus ? rxStatusLabels[row.rxStatus] : '—'}</td>
            <td className="num">±{nf(uncertainty)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const classLabel = (cls: Scenario['opticalClass']) =>
  cls === 'custom' ? 'clase personalizada' : `clase ${cls}`;

/** Cite the standard table only while the values still equal the class preset. */
function powerSource(scenario: Scenario, power: PowerParameters): string {
  const cls = scenario.opticalClass;
  if (cls !== 'custom' && JSON.stringify(power) === JSON.stringify(presetPower(cls)))
    return `${POWER_PRESETS[cls].source}.`;
  return 'Valores definidos por el usuario (clase personalizada).';
}

export const reportDate = (date: Date) =>
  date.toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' });

/**
 * Report preview. Each section is captured separately and flowed onto Letter pages by the PDF
 * exporter, so headings, tables and lists stay top-level elements inside every section.
 */
export default function Report({
  scenario,
  result,
  info,
  generatedAt,
  firstRef,
  secondRef,
  thirdRef,
  fourthRef,
}: ReportProps) {
  const members = info.members.filter((member) => member.name.trim());
  const link = result.valid ? calculateLink(scenario) : null;
  const measuredRows: MeasuredDirection[] =
    link?.valid && link.available && link.measured
      ? [link.measured.downstream, link.measured.upstream].filter(
          (row): row is MeasuredDirection => row !== undefined,
        )
      : [];
  const sharedLine = info.sharedProgram && (info.program.trim() || info.ficha.trim());
  return (
    <div className="report-sheet" data-testid="report-sheet">
      <div ref={firstRef} className="report-section">
        <div className="report-title">
          <h1>Informe de presupuesto de potencia óptica</h1>
          <p>Red GPON / FTTH aérea · {scenario.name}</p>
          <div className="report-rule" />
        </div>

        {hasTeam(info) && (
          <div className="report-team" data-pdf-keep="true">
            <div className="report-team-head">Equipo de trabajo</div>
            {(info.instructor.trim() || sharedLine) && (
              <dl>
                {info.instructor.trim() && (
                  <div>
                    <dt>Instructor(a) a cargo: </dt>
                    <dd>{info.instructor}</dd>
                  </div>
                )}
                {info.sharedProgram && info.program.trim() && (
                  <div>
                    <dt>Programa de formación: </dt>
                    <dd>{info.program}</dd>
                  </div>
                )}
                {info.sharedProgram && info.ficha.trim() && (
                  <div>
                    <dt>N.º de ficha: </dt>
                    <dd>{info.ficha}</dd>
                  </div>
                )}
              </dl>
            )}
            {members.length > 0 && (
              <table>
                <thead>
                  <tr>
                    <th>Aprendiz</th>
                    {!info.sharedProgram && <th>Programa de formación</th>}
                    {!info.sharedProgram && <th>N.º de ficha</th>}
                  </tr>
                </thead>
                <tbody>
                  {members.map((member) => (
                    <tr key={member.id}>
                      <td>{member.name}</td>
                      {!info.sharedProgram && <td>{member.program || '—'}</td>}
                      {!info.sharedProgram && <td>{member.ficha || '—'}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        <h2>1. Resumen del presupuesto</h2>
        {result.valid ? (
          <>
            <div className={`report-status report-status-${result.status}`} data-pdf-keep="true">
              {statusLabels[result.status]}
            </div>
            <div className="report-kpis" data-pdf-keep="true">
              <div>
                <span>Pérdida física total</span>
                <strong>{nf(result.total)} dB</strong>
              </div>
              <div>
                <span>Límites del equipo</span>
                <strong>
                  {nf(scenario.minBudget)}–{nf(scenario.maxBudget)} dB
                </strong>
              </div>
              <div>
                <span>Reserva de ingeniería</span>
                <strong>{nf(scenario.reserve)} dB</strong>
              </div>
              <div>
                <span>Margen restante</span>
                <strong>{nf(result.margin)} dB</strong>
              </div>
            </div>
            <p className="report-note">
              Perfil {scenario.opticalClass} · sentido{' '}
              {scenario.direction === 'downstream' ? 'descendente' : 'ascendente'} a{' '}
              {scenario.wavelength} nm · longitud total de fibra {nf(result.distanceKm)} km.
            </p>
          </>
        ) : (
          <p className="report-warning">
            Datos insuficientes o inválidos: complete los campos del diseño antes de generar el
            informe.
          </p>
        )}
      </div>

      <div ref={secondRef} className="report-section">
        {result.valid && (
          <>
            <h2>2. Enlace bidireccional (potencias)</h2>
            {link?.valid && link.available ? (
              <>
                <p className="report-note">
                  Modo: {modeLabels[scenario.linkMode ?? 'conservative']}
                </p>
                <p className="report-note">Peor caso garantizado (conservador)</p>
                <DirectionTable rows={[link.downstream, link.upstream]} />
                {link.nominal && (
                  <>
                    <h3>Potencia típica (nominal)</h3>
                    <DirectionTable rows={[link.nominal.downstream, link.nominal.upstream]} />
                  </>
                )}
                {measuredRows.length > 0 && link.measured && (
                  <>
                    <h3>Lecturas medidas del enlace existente</h3>
                    <MeasuredTable rows={measuredRows} uncertainty={link.measured.uncertainty} />
                  </>
                )}
                {/* Not a <caption>: html-to-image copies the table's computed height (caption included) and stretches its rows. */}
                <h4 style={{ fontSize: 13, margin: '10px 0 4px' }}>Módulos ópticos</h4>
                <table className="report-table" data-testid="report-modules">
                  <thead>
                    <tr>
                      <th>Módulo</th>
                      <th>Transmite</th>
                      <th>Recibe</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>{`OLT (SFP GPON, ${classLabel(scenario.opticalClass)})`}</td>
                      <td>1490 nm continuo</td>
                      <td>1310 nm en ráfaga</td>
                    </tr>
                    <tr>
                      <td>ONU/ONT (integrada o stick SFP)</td>
                      <td>1310 nm en ráfaga</td>
                      <td>1490 nm continuo</td>
                    </tr>
                  </tbody>
                </table>
                <p className="report-note">
                  Los valores de un módulo «C++» o de un fabricante concreto salen de su hoja de
                  datos (personalizado). La UIT-T no exige conector UPC ni APC; el FTTH Handbook
                  recomienda APC en FTTH por su pérdida de retorno (ORL de la ODN &gt; 32 dB, UIT-T
                  G.984.2).
                </p>
                <p className="report-note">Potencias: {powerSource(scenario, link.power)}</p>
                <p className="report-note">
                  {link.ok
                    ? 'El enlace cumple en ambos sentidos: la potencia recibida queda entre la sensibilidad más la penalización y la sobrecarga, con la reserva descontada.'
                    : 'El enlace no cumple en al menos un sentido: revise el estado de cada fila.'}
                </p>
                <div data-pdf-keep="true">
                  <LinkBlockDiagram scenario={scenario} variant="report" />
                </div>
                {(scenario.opticalClass === 'C+' || scenario.opticalClass === 'D') && (
                  <p className="report-note">
                    Sensibilidad especificada con FEC (BER previo 10⁻⁴).
                  </p>
                )}
                <p className="report-note">
                  Los límites de la norma son valores garantizados de peor caso que incluyen
                  temperatura y envejecimiento (UIT-T G.984.2, 8.2).
                </p>
                <p className="report-note">
                  “C++” no es una clase de la UIT-T; usa «personalizado» con la hoja de datos del
                  fabricante.
                </p>
                <p className="report-note">32 dB (pérdida máxima) no es −32 dBm (sensibilidad).</p>
                <p className="report-note">
                  Las lecturas del equipo (DDM/OMCI) tienen ±2–3 dB; certificar requiere un medidor
                  calibrado.
                </p>
                <p className="report-note">dBm = potencia absoluta; dB = pérdida o razón.</p>
                <p className="report-note">
                  0,5 dB por par acoplado, no por conector; el conector del puerto del SFP forma
                  parte de la potencia especificada del transceptor (UIT-T G.984.1 / G.983.1).
                </p>
              </>
            ) : (
              <p className="report-warning">
                Este escenario no define potencias de transmisión, sensibilidad ni sobrecarga: no se
                evalúa el enlace bidireccional en dBm.
              </p>
            )}
            <h2>3. Pérdidas por mecanismo</h2>
            <table className="report-table">
              <thead>
                <tr>
                  <th>Mecanismo</th>
                  <th className="num">Pérdida (dB)</th>
                </tr>
              </thead>
              <tbody>
                {(Object.keys(mechanismLabels) as Mechanism[]).map((key) => (
                  <tr key={key}>
                    <td>{mechanismLabels[key]}</td>
                    <td className="num">{nf(result.byMechanism[key])}</td>
                  </tr>
                ))}
                <tr className="report-total">
                  <td>Total</td>
                  <td className="num">{nf(result.total)}</td>
                </tr>
              </tbody>
            </table>
            <h2>4. Pérdidas por ubicación</h2>
            <table className="report-table">
              <thead>
                <tr>
                  <th>Sección de la red</th>
                  <th className="num">Pérdida (dB)</th>
                </tr>
              </thead>
              <tbody>
                {LOCATIONS.map((id, index) => (
                  <tr key={id}>
                    <td>
                      {index + 1}. {locations[id]}
                    </td>
                    <td className="num">{nf(result.byLocation[id])}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <h2>5. Tramos de fibra</h2>
            <table className="report-table">
              <thead>
                <tr>
                  <th>Ubicación</th>
                  <th className="num">Longitud (km)</th>
                  <th className="num">α {scenario.wavelength} nm (dB/km)</th>
                  <th className="num">Pérdida (dB)</th>
                  <th>Fuente / supuesto</th>
                </tr>
              </thead>
              <tbody>
                {scenario.fibres.map((fibre) => {
                  const alpha =
                    fibre.attenuation[
                      String(scenario.wavelength) as keyof typeof fibre.attenuation
                    ];
                  return (
                    <tr key={fibre.id}>
                      <td>{locations[fibre.location]}</td>
                      <td className="num">{nf(fibre.lengthKm)}</td>
                      <td className="num">{nf(alpha)}</td>
                      <td className="num">{nf(fibre.lengthKm * alpha)}</td>
                      <td>{fibre.source}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <h2>6. Conectores, empalmes y splitters</h2>
            <table className="report-table">
              <thead>
                <tr>
                  <th>Elemento</th>
                  <th>Ubicación</th>
                  <th className="num">Cantidad</th>
                  <th className="num">Pérdida unitaria (dB)</th>
                  <th className="num">Pérdida (dB)</th>
                </tr>
              </thead>
              <tbody>
                {scenario.connections.map((connection) => (
                  <tr key={connection.id}>
                    <td>
                      {connection.kind === 'connector' ? 'Par de conectores' : 'Empalme de fusión'}
                    </td>
                    <td>{locations[connection.location]}</td>
                    <td className="num">{connection.count}</td>
                    <td className="num">{nf(connection.lossDb)}</td>
                    <td className="num">{nf(connection.count * connection.lossDb)}</td>
                  </tr>
                ))}
                {scenario.splitters.map((splitter) => (
                  <tr key={splitter.id}>
                    <td>Splitter PLC 1:{splitter.ratio}</td>
                    <td>{locations[splitter.location]}</td>
                    <td className="num">1</td>
                    <td className="num">{nf(splitter.lossDb)}</td>
                    <td className="num">{nf(splitter.lossDb)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </div>

      <div ref={thirdRef} className="report-section">
        {result.valid && (
          <>
            <h2>7. Ecuaciones aplicadas</h2>
            <p className="report-equation">
              L<sub>total</sub> = L<sub>f</sub> + L<sub>c</sub> + L<sub>s</sub> + L<sub>split</sub>{' '}
              = {nf(result.byMechanism.fibre)} + {nf(result.byMechanism.connector)} +{' '}
              {nf(result.byMechanism.splice)} + {nf(result.byMechanism.splitter)} ={' '}
              <strong>{nf(result.total)} dB</strong>
            </p>
            <p className="report-equation">
              M = B<sub>max</sub> − L<sub>total</sub> − R = {nf(scenario.maxBudget)} −{' '}
              {nf(result.total)} − {nf(scenario.reserve)} = <strong>{nf(result.margin)} dB</strong>
            </p>
            <p className="report-note">
              Condición de planificación: B<sub>min</sub> ≤ L<sub>total</sub> ≤ B<sub>max</sub> y M
              ≥ 0. La reserva es un margen aparte y no una atenuación física.
            </p>
          </>
        )}
        <h2>{result.valid ? '8' : '2'}. Alcance y limitaciones</h2>
        <ul className="report-list">
          <li>
            Informe educativo de planificación preliminar de una ruta óptica; no demuestra
            conformidad GPON completa ni sustituye las mediciones de campo.
          </li>
          <li>
            Los valores por defecto son supuestos ilustrativos editables; verifique el componente
            instalado y su longitud de onda.
          </li>
          <li>
            El enlace bidireccional compara la potencia recibida con la sensibilidad y la sobrecarga
            del receptor en cada sentido; no sustituye la medición de potencia con un medidor
            calibrado, y los valores de transceptor son típicos de la recomendación, no de un
            producto concreto.
          </li>
        </ul>
      </div>

      <div ref={fourthRef} className="report-section" data-testid="report-sources">
        <h2>{result.valid ? '9' : '3'}. Metodología</h2>
        <ul className="report-list">
          <li>
            La ruta óptica es única y se evalúa en ambos sentidos: descendente a 1490 nm (OLT → ONU)
            y ascendente a 1310 nm (ONU → OLT), cada uno con la atenuación de la fibra a su propia
            longitud de onda sobre los mismos registros. No se certifica la superposición de vídeo a
            1550 nm.
          </li>
          <li>
            La pérdida física es la suma de cuatro mecanismos: fibra (longitud × atenuación a la
            longitud de onda), pares de conectores acoplados, empalmes de fusión y etapas de
            splitter atravesadas. No existen pérdidas genéricas de CTO, roseta ni ONT, y solo se
            cuenta la salida seleccionada del splitter.
          </li>
          <li>
            El presupuesto B es la ventana de pérdida del perfil óptico: B+ de 13 a 28 dB (ITU-T
            G.984.2, anexo A, tabla A.2), C+ de 17 a 32 dB (apéndice V, tabla V.3, informativo) y D
            de 20 a 35 dB (tabla V.4, informativo), o límites personalizados. Son intervalos de la
            red de distribución óptica, no una combinación de equipos homologada.
          </li>
          <li>
            Se comprueban el mínimo y el máximo de pérdida, no solo que el margen sea positivo: B
            <sub>min</sub> ≤ L<sub>total</sub> ≤ B<sub>max</sub> y M = B<sub>max</sub> − L
            <sub>total</sub> − R ≥ 0. La reserva R es un margen aparte y no repara una pérdida
            inferior al mínimo.
          </li>
          <li>
            La potencia de lanzamiento del SFP del OLT y de la ONU se ingresa en dBm (potencia
            absoluta; las pérdidas y razones van en dB). En cada sentido, P<sub>rx</sub> = P
            <sub>tx</sub> − L; el margen es M = P<sub>rx,mín</sub> − (sensibilidad + penalización) −
            R y la sobrecarga se comprueba con P<sub>rx,máx</sub> ≤ sobrecarga. Un EDFA de banda C
            no amplifica 1490 ni 1310 nm, por lo que no se suma al cálculo.
          </li>
          <li>
            Los valores por defecto (atenuaciones, pérdidas de conectores, empalmes y splitters) son
            supuestos ilustrativos editables del ejemplo de aula; verifique el componente instalado
            y su longitud de onda antes de usar el resultado.
          </li>
        </ul>
        <h2>{result.valid ? '10' : '4'}. Fuentes y referencias</h2>
        <ul className="report-apa" aria-label="Referencias en estilo APA">
          {apaSources.map((source) => {
            const ref = apaParts(source);
            return (
              <li key={source.id}>
                {ref.author}. ({ref.date}). <em>{ref.title}</em>
                {ref.note ? ` (${ref.note})` : ''}.
                {ref.url && <span className="report-url"> {ref.url}</span>}
              </li>
            );
          })}
        </ul>
        <p className="report-note">
          Generado con {APP_NAME} v{APP_VERSION} el {reportDate(generatedAt)}.
        </p>
      </div>
    </div>
  );
}
