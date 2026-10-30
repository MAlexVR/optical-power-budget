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
    'Enlace bidireccional',
    'Calcula la potencia recibida en dBm hacia abajo (1490 nm, OLT → ONU) y hacia arriba (1310 nm, ONU → OLT) con Prx = Ptx − pérdida, y la compara con la sensibilidad y la sobrecarga del receptor. El enlace funciona solo si cumple en los dos sentidos.',
  ],
  [
    'Modos de cálculo',
    'Conservador (mínimo garantizado, por defecto), Nominal (la potencia típica que tú introduces) y Medido (lecturas de un enlace existente comparadas con la pérdida calculada: una pérdida real mayor suele indicar conectores sucios o curvaturas).',
  ],
  [
    'dB, dBm y sensibilidad',
    'dB es una razón (pérdida o ganancia); dBm es potencia absoluta. La sensibilidad es un nivel en dBm y el presupuesto es una pérdida en dB: 32 dB no es −32 dBm.',
  ],
  [
    'Pares de conectores',
    'Cada par acoplado (conector–adaptador–conector) cuenta 0,5 dB, no cada conector. El conector del puerto del SFP forma parte de la potencia especificada del transceptor.',
  ],
  [
    'Clases B+, C+ y D',
    'B+ (13–28 dB, normativa), C+ (17–32 dB) y D (20–35 dB, informativas) de la UIT-T G.984.2. «C++» no es una clase UIT-T: es una etiqueta de fabricantes; usa el perfil personalizado con su hoja de datos. Las clases no acreditan que un producto concreto las cumpla.',
  ],
  [
    'EDFA y extensores de alcance',
    'Un EDFA amplifica la banda C (≈ 1530–1565 nm), no 1490 ni 1310 nm. Para extender el alcance se usa un extensor OA/SOA u OEO (UIT-T G.984.6); la FIG. 02 lo dibuja como bloque informativo que no entra en el cálculo.',
  ],
  [
    'FIG. 01 y FIG. 02',
    'La FIG. 01 es una ilustración de un trayecto de la ODN (red óptica de distribución), no un diagrama de topología. La FIG. 02 es el diagrama de bloques del enlace con los puntos S/R y los niveles de potencia.',
  ],
] as const;

const glossary = [
  ['OLT', 'Terminal de línea óptica: equipo activo de la central que transmite y recibe.'],
  ['ODF', 'Distribuidor de fibra óptica donde terminan los conectores de la central.'],
  ['PLC', 'Splitter óptico pasivo; divide la potencia entre sus salidas (1:2 … 1:64).'],
  ['CTO / NAP', 'Caja terminal óptica o punto de acceso de red cercano a los abonados.'],
  ['ONT / ONU', 'Terminal óptico del abonado que recibe la señal de la red.'],
  [
    'ODN',
    'Red óptica de distribución: árbol de fibras con splitters y otros elementos pasivos entre la OLT y las ONT.',
  ],
  [
    'SFP',
    'Transceptor óptico enchufable. La OLT y la ONU/ONT usan un módulo cada una; su hoja de datos fija Tx, sensibilidad y sobrecarga.',
  ],
  [
    'Modo ráfaga',
    'En sentido ascendente cada ONU transmite solo en su turno; el receptor de la OLT debe tener alta sensibilidad y gran rango dinámico en ráfaga.',
  ],
  [
    'EDFA',
    'Amplificador óptico de fibra dopada con erbio (banda C); no amplifica las señales GPON de 1490 y 1310 nm.',
  ],
  [
    'Presupuesto de potencia',
    'Potencia del transmisor menos sensibilidad del receptor: lo que el enlace permite; la pérdida es lo que consume el trayecto.',
  ],
  [
    'SC/UPC y SC/APC',
    'Conectores de contacto físico plano y angular; en FTTH se usa en general APC por su pérdida de retorno y no puede acoplarse con PC.',
  ],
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
