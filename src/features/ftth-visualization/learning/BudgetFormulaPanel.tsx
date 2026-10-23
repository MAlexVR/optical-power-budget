import type { Calculation, Scenario } from '@/domain/optical-budget';
import styles from './learning.module.css';

export default function BudgetFormulaPanel({
  scenario,
  result,
}: {
  scenario: Scenario;
  result: Calculation;
}) {
  const n = (v: number) =>
    v.toLocaleString('es-CO', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  return (
    <section className={styles.formulas} aria-label="Cómo se calcula este presupuesto">
      <div className={styles.formulaHeading}>
        <h3>De los componentes al presupuesto</h3>
        <span>7 secciones de red · 4 mecanismos de pérdida</span>
      </div>
      <div className={styles.equationGrid}>
        <article>
          <h4>Pérdida física total</h4>
          <p className={styles.equation}>
            L<sub>total</sub> = L<sub>f</sub> + L<sub>c</sub> + L<sub>s</sub> + L<sub>split</sub>
          </p>
          <dl className={styles.mechanisms}>
            <div>
              <dt>
                L<sub>f</sub> = Σ D<sub>j</sub> α<sub>j</sub>(λ)
              </dt>
              <dd>Tramos de fibra</dd>
            </div>
            <div>
              <dt>
                L<sub>c</sub> = Σ N<sub>c,k</sub> l<sub>c,k</sub>
              </dt>
              <dd>Pares de conectores</dd>
            </div>
            <div>
              <dt>
                L<sub>s</sub> = Σ N<sub>s,m</sub> l<sub>s,m</sub>
              </dt>
              <dd>Empalmes de fusión</dd>
            </div>
            <div>
              <dt>
                L<sub>split</sub> = Σ L<sub>split,i</sub>
              </dt>
              <dd>Etapas PLC atravesadas</dd>
            </div>
          </dl>
          {result.valid ? (
            <p className={styles.worked}>
              {n(result.byMechanism.fibre)} + {n(result.byMechanism.connector)} +{' '}
              {n(result.byMechanism.splice)} + {n(result.byMechanism.splitter)} = {n(result.total)}{' '}
              dB
            </p>
          ) : (
            <p className={styles.worked}>Completa los datos para ver el cálculo resuelto.</p>
          )}
        </article>
        <article>
          <h4>Margen de ingeniería restante</h4>
          <p className={styles.equation}>
            M = B<sub>max</sub> − L<sub>total</sub> − R
          </p>
          <p>
            R es la reserva de ingeniería, no otra pérdida física. Comprueba la pérdida mínima y
            máxima además del margen restante.
          </p>
          <p className={styles.limits}>
            B<sub>min</sub> ≤ L<sub>total</sub> ≤ B<sub>max</sub> · M ≥ 0
          </p>
          {result.valid && (
            <p className={styles.worked}>
              {n(scenario.maxBudget)} − {n(result.total)} − {n(scenario.reserve)} ={' '}
              {n(result.margin)} dB
            </p>
          )}
          <p className={styles.caution}>
            Esta comprobación no demuestra conformidad GPON completa. No se suma una pérdida fija
            adicional de CTO u ONT.
          </p>
        </article>
      </div>
      <details className={styles.variables}>
        <summary>Variables y unidades</summary>
        <p>
          D: longitud (km) · α(λ): atenuación a la longitud de onda seleccionada (dB/km) · N:
          cantidad de componentes · l: pérdida unitaria (dB) · B: límite de pérdida del equipo (dB)
          · R: reserva de ingeniería (dB) · M: margen restante (dB). Cada componente se registra una
          sola vez, independientemente de su ubicación.
        </p>
      </details>
    </section>
  );
}
