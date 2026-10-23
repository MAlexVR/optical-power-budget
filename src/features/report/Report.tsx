import type { RefObject } from 'react';
import {
  LOCATIONS,
  type Calculation,
  type Mechanism,
  type Scenario,
} from '@/domain/optical-budget';
import { locations, mechanismLabels, statusLabels } from '@/features/optical-budget/labels';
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
            <h2>2. Pérdidas por mecanismo</h2>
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
            <h2>3. Pérdidas por ubicación</h2>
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
            <h2>4. Tramos de fibra</h2>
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
            <h2>5. Conectores, empalmes y splitters</h2>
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
            <h2>6. Ecuaciones aplicadas</h2>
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
        <h2>{result.valid ? '7' : '2'}. Alcance y limitaciones</h2>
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
            La potencia de lanzamiento del SFP del OLT no se suma al cálculo: ya está incorporada en
            la ventana de pérdida del perfil óptico seleccionado.
          </li>
        </ul>
      </div>

      <div ref={fourthRef} className="report-section" data-testid="report-sources">
        <h2>{result.valid ? '8' : '3'}. Metodología</h2>
        <ul className="report-list">
          <li>
            Se evalúa una sola ruta óptica, un sentido y una longitud de onda por escenario
            (descendente a 1490 nm o ascendente a 1310 nm). No se certifica la superposición de
            vídeo a 1550 nm.
          </li>
          <li>
            La pérdida física es la suma de cuatro mecanismos: fibra (longitud × atenuación a la
            longitud de onda), pares de conectores acoplados, empalmes de fusión y etapas de
            splitter atravesadas. No existen pérdidas genéricas de CTO, roseta ni ONT, y solo se
            cuenta la salida seleccionada del splitter.
          </li>
          <li>
            El presupuesto B es la ventana de pérdida del perfil óptico: B+ de 13 a 28 dB (ITU-T
            G.984.2, anexo A, tabla A.2) y C+ de 17 a 32 dB (apéndice V, tabla V.3, informativo), o
            límites personalizados. Son intervalos de la red de distribución óptica, no una
            combinación de equipos homologada.
          </li>
          <li>
            Se comprueban el mínimo y el máximo de pérdida, no solo que el margen sea positivo: B
            <sub>min</sub> ≤ L<sub>total</sub> ≤ B<sub>max</sub> y M = B<sub>max</sub> − L
            <sub>total</sub> − R ≥ 0. La reserva R es un margen aparte y no repara una pérdida
            inferior al mínimo.
          </li>
          <li>
            La potencia de lanzamiento del SFP del OLT no se ingresa: ya está implícita en la
            ventana de pérdida (el máximo queda acotado por la potencia mínima de lanzamiento menos
            la sensibilidad del receptor, y el mínimo por la potencia máxima menos la sobrecarga).
            Sumarla de nuevo contaría dos veces.
          </li>
          <li>
            Los valores por defecto (atenuaciones, pérdidas de conectores, empalmes y splitters) son
            supuestos ilustrativos editables del ejemplo de aula; verifique el componente instalado
            y su longitud de onda antes de usar el resultado.
          </li>
        </ul>
        <h2>{result.valid ? '9' : '4'}. Fuentes y referencias</h2>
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
