'use client';
import Modal from './Modal';

interface HelpModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const concepts = [
  [
    'Cuatro mecanismos de pérdida',
    'Fibra (longitud × atenuación a la longitud de onda), pares de conectores acoplados, empalmes de fusión y etapas de splitter atravesadas. No existen pérdidas genéricas de CTO, roseta u ONT.',
  ],
  [
    'Pérdida física y reserva',
    'La reserva de ingeniería es un margen aparte: no se suma a la atenuación física. El resultado verifica el mínimo y el máximo de pérdida del equipo, no solo que el margen sea positivo.',
  ],
  [
    'Un sentido y una longitud de onda',
    'La ventana de pérdida se comprueba en un sentido (descendente 1490 nm o ascendente 1310 nm) y la potencia recibida en dBm se evalúa en ambos. La superposición de vídeo en 1550 nm no se certifica.',
  ],
  [
    'Módulos SFP',
    'La OLT usa un SFP GPON (Tx 1490 nm continuo, Rx 1310 nm en ráfaga); la ONU/ONT, un módulo integrado o un stick SFP (Tx 1310 nm en ráfaga, Rx 1490 nm). Su clase y su hoja de datos fijan Tx, sensibilidad y sobrecarga; «C++» es etiqueta de fabricantes, no clase UIT-T.',
  ],
  [
    'Clases B+ / C+',
    'Son referencias de presupuesto del enlace; no acreditan que un producto concreto cumpla la clase. Verifica la hoja de datos del OLT y la ONT instalados.',
  ],
] as const;

const glossary = [
  ['OLT', 'Terminal de línea óptica: equipo activo de la central que transmite y recibe.'],
  ['ODF', 'Distribuidor de fibra óptica donde terminan los conectores de la central.'],
  ['PLC', 'Splitter óptico pasivo; divide la potencia entre sus salidas (1:2 … 1:64).'],
  ['CTO / NAP', 'Caja terminal óptica o punto de acceso de red cercano a los abonados.'],
  ['ONT / ONU', 'Terminal óptico del abonado que recibe la señal de la red.'],
] as const;

export default function HelpModal({ open, onOpenChange }: HelpModalProps) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Guía de referencia"
      description="Cómo usar la calculadora y conceptos clave del presupuesto óptico"
      closeLabel="Cerrar guía"
    >
      <div className="help-manual">
        <div>
          <strong>Manual de uso con capturas</strong>
          <p>
            Guía paso a paso con los datos de ejemplo, la barra de herramientas y el informe PDF.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            onOpenChange(false);
            window.dispatchEvent(new CustomEvent('open-manual'));
          }}
        >
          Abrir el manual
        </button>
      </div>
      <section className="help-section">
        <h3>Conceptos clave</h3>
        <dl className="help-list">
          {concepts.map(([term, text]) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="help-section">
        <h3>Glosario</h3>
        <dl className="help-glossary">
          {glossary.map(([term, text]) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </section>
      <p className="help-scope">
        Planificación educativa, no conformidad GPON completa. Verifica equipos reales y mediciones
        de campo.
      </p>
    </Modal>
  );
}
