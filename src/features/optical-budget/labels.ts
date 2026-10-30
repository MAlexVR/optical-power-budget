import type { Location } from '@/domain/optical-budget';

export const locations: Record<Location, string> = {
  central: 'Central · OLT / ODF',
  feeder: 'Cable feeder',
  closure: 'Cierre de empalme',
  distribution: 'Distribución',
  nap: 'CTO / NAP',
  drop: 'Acometida (cable drop)',
  home: 'Vivienda · ONT',
};
export const descriptions: Record<Location, string> = {
  central:
    'La OLT transmite a través de un par de conectores del ODF. El rack no agrega una pérdida óptica fija.',
  feeder:
    'Cable multifibra aéreo. El loop de reserva pertenece al mismo cable continuo; incluye su longitud en el tramo feeder.',
  closure:
    'Cierre aéreo tipo torpedo con bandejas y splitter PLC. Solo una salida seleccionada entra en este presupuesto.',
  distribution:
    'La fibra seleccionada continúa desde el cierre hasta la terminal sobre soportes aéreos.',
  nap: 'La terminal protege conexiones. No tiene una pérdida genérica. Un segundo splitter es opcional y se contabiliza explícitamente.',
  drop: 'La acometida (cable drop) es el cable aéreo que baja de la NAP a la vivienda. Su atenuación se suma como fibra, no como pérdida genérica adicional.',
  home: 'Roseta, latiguillo y entrada ONT se representan mediante fibra, pares de conectores o empalmes reales. No se añade una pérdida genérica de ONT.',
};
export const statusLabels: Record<string, string> = {
  sufficient: 'Dentro de límites · reserva suficiente',
  'reserve-low': 'Dentro de límites · reserva insuficiente',
  'too-high': 'Pérdida óptica excesiva',
  'too-low': 'Pérdida óptica inferior al mínimo',
};
export const mechanismLabels = {
  fibre: 'Fibra',
  connector: 'Pares de conectores',
  splice: 'Empalmes de fusión',
  splitter: 'Splitters',
};

/** Short text for the power-link status chips (diagram and report); never colour only. */
export const linkStatusLabels = {
  ok: 'Cumple',
  'reserve-low': 'Reserva baja',
  'below-sensitivity': 'Bajo sensibilidad',
  overload: 'Sobrecarga',
} as const;
