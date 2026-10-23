import type { CSSProperties } from 'react';
import { LOCATIONS, type Calculation, type Location, type Scenario } from '@/domain/optical-budget';
import { NETWORK_STAGE_PALETTE } from '@/lib/network-stages';
import ComponentIllustration from './ComponentIllustration';
import styles from './learning.module.css';

export default function StageLearningPanel({
  stage,
  title,
  description,
  scenario,
  result,
  preview,
  onReferences,
}: {
  stage: Location;
  title: string;
  description: string;
  scenario: Scenario;
  result: Calculation;
  preview: boolean;
  onReferences: () => void;
}) {
  const n = (value: number) =>
    Number.isFinite(value)
      ? value.toLocaleString('es-CO', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
      : '—';
  const fibres = (scenario.fibres ?? []).filter((r) => r.location === stage);
  const connectors = (scenario.connections ?? []).filter(
    (r) => r.location === stage && r.kind === 'connector',
  );
  const splices = (scenario.connections ?? []).filter(
    (r) => r.location === stage && r.kind === 'splice',
  );
  const splitters = (scenario.splitters ?? []).filter((r) => r.location === stage);
  const mechanisms = [
    {
      name: 'Fibra',
      formula: 'Lf = Σ Dj αj(λ)',
      records: fibres.map(
        (r) =>
          `${n(r.lengthKm)} km × ${n(r.attenuation?.[String(scenario.wavelength) as '1490'])} dB/km`,
      ),
    },
    {
      name: 'Pares de conectores',
      formula: 'Lc = Σ Nc,k lc,k',
      records: connectors.map((r) => `${r.count} × ${n(r.lossDb)} dB`),
    },
    {
      name: 'Empalmes de fusión',
      formula: 'Ls = Σ Ns,m ls,m',
      records: splices.map((r) => `${r.count} × ${n(r.lossDb)} dB`),
    },
    {
      name: 'PLC',
      formula: 'Lsplit = Σ Lsplit,i',
      records: splitters.map((r) => `1:${r.ratio} · ${n(r.lossDb)} dB`),
    },
  ].filter((m) => m.records.length);
  const palette = NETWORK_STAGE_PALETTE[stage];
  return (
    <section
      className={`${styles.stagePanel} component-details`}
      data-stage={stage}
      data-preview={preview}
      aria-label="Ilustración de la sección"
      style={{ '--stage-accent': palette.accent, '--stage-soft': palette.soft } as CSSProperties}
    >
      <div className={styles.picture}>
        <ComponentIllustration
          stage={stage}
          title={title}
          ratio={splitters[0]?.ratio}
          secondRatio={splitters[1]?.ratio ?? null}
        />
        {stage === 'home' && (
          <p className={styles.pictureCaption}>
            1 · Roseta en pared · 2 · ONU/ONT sobre la mesa · 3 · Portátil por Ethernet (fuera del
            presupuesto óptico).
          </p>
        )}
        {stage === 'nap' && (
          <p className={styles.pictureCaption}>
            Montaje en poste · Adaptadores SC/APC · PLC opcional
          </p>
        )}
      </div>
      <div className={styles.explanation}>
        <div className={styles.cardTop}>
          <span>SECCIÓN {LOCATIONS.indexOf(stage) + 1} / 7</span>
          <span>{preview ? 'Vista previa' : 'Seleccionada'}</span>
        </div>
        <h3>{title}</h3>
        <p>{description}</p>
        <div className={styles.contribution}>
          <span>Pérdida registrada en esta ubicación</span>
          <strong data-testid="section-loss">
            {result.valid ? n(result.byLocation[stage]) : '—'} dB
          </strong>
        </div>
        {mechanisms.length > 0 ? (
          <details key={stage}>
            <summary>Componentes y ecuaciones aplicadas</summary>
            <ul>
              {mechanisms.map((m) => (
                <li key={m.formula}>
                  <strong>{m.name}</strong>
                  <code>{m.formula}</code>
                  <span>{m.records.join(' + ')}</span>
                </li>
              ))}
            </ul>
          </details>
        ) : (
          <p className={styles.noLoss}>
            La caja no tiene una pérdida fija. Solo contribuyen la fibra, conexiones o splitters
            registrados.
          </p>
        )}
        <div className={styles.cardActions}>
          {preview ? (
            <span>Haz clic en el equipo para mantener esta ficha abierta.</span>
          ) : (
            <>
              <a href="#parameters">Editar parámetros</a>
              <a href="#technical-source" onClick={onReferences}>
                Fuentes técnicas
              </a>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
