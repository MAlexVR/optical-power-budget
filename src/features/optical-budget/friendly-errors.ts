import type { Scenario, ScenarioIssue } from '@/domain/optical-budget';
import { locations } from './labels';

const SIDE = { olt: 'OLT', onu: 'ONU/ONT' } as const;
const POWER_FIELD: Record<string, string> = {
  txMin: 'la potencia de transmisión mínima (dBm)',
  txMax: 'la potencia de transmisión máxima (dBm)',
  rxSensitivity: 'la sensibilidad del receptor (dBm)',
  rxOverload: 'la sobrecarga del receptor (dBm)',
};
const KIND_LABEL = { connector: 'Par de conectores', splice: 'Empalme de fusión' } as const;

/** What to do about a field, by issue kind; `field` completes the sentence. */
function action(issue: ScenarioIssue, field: string): string {
  const empty = issue.code === 'too_small' && issue.origin === 'string';
  const notNumber = issue.code === 'invalid_type';
  if (notNumber || empty) return `escribe ${field}.`;
  if (issue.code === 'too_small' && issue.minimum !== undefined)
    return `${field} no puede ser menor que ${issue.minimum}.`;
  if (issue.code === 'too_big' && issue.maximum !== undefined)
    return `${field} no puede ser mayor que ${issue.maximum}.`;
  return issue.message.endsWith('.') ? issue.message : `${issue.message}.`;
}

export type IssueSection = 'general' | 'fibres' | 'connections' | 'splitters' | 'power' | 'modes';
export type IssueEntry = { place: string; actions: string[] };
export type IssueGroup = {
  section: IssueSection;
  /** Matches the number of the form section so learners can find it (1, 2 or 3). */
  number?: 1 | 2 | 3;
  title: string;
  entries: IssueEntry[];
};

const SECTION: Record<IssueSection, { title: string; number?: 1 | 2 | 3 }> = {
  general: { title: 'Datos generales' },
  fibres: { title: 'Tramos de fibra', number: 1 },
  connections: { title: 'Conexiones y empalmes', number: 2 },
  splitters: { title: 'Etapas de división', number: 3 },
  power: { title: 'Potencias de los transceptores' },
  modes: { title: 'Modo de cálculo del enlace' },
};
const ORDER: IssueSection[] = ['general', 'fibres', 'connections', 'splitters', 'power', 'modes'];

type Found = { section: IssueSection; place: string; todo: string };

function describe(issue: ScenarioIssue, scenario: Scenario): Found {
  const [root, index, key, sub] = issue.path;
  const at = typeof index === 'number' ? index : -1;
  const found = (section: IssueSection, place: string, field: string): Found => ({
    section,
    place,
    todo: action(issue, field),
  });
  switch (root) {
    case 'name':
      return found('general', 'Nombre del proyecto', 'el nombre del proyecto');
    case 'reserve':
      return found('general', 'Reserva de ingeniería', 'un valor en dB (puede ser 0)');
    case 'minBudget':
    case 'maxBudget':
      return found('general', 'Límites del equipo', 'la pérdida mínima y la máxima en dB');
    case 'fibres': {
      const place = locations[scenario.fibres[at]?.location ?? 'feeder'] ?? 'Fibra';
      if (key === 'lengthKm') return found('fibres', place, 'la longitud en km');
      if (key === 'attenuation')
        return found('fibres', place, `la atenuación a ${String(sub)} nm en dB/km`);
      if (key === 'source') return found('fibres', place, 'la fuente o el supuesto de los valores');
      return found('fibres', place, 'este campo');
    }
    case 'connections': {
      const record = scenario.connections[at];
      const place = record
        ? `${KIND_LABEL[record.kind]} · ${locations[record.location]}`
        : 'Conexiones y empalmes';
      if (key === 'count') return found('connections', place, 'la cantidad');
      if (key === 'lossDb') return found('connections', place, 'la pérdida unitaria en dB');
      if (key === 'source') return found('connections', place, 'la fuente o el supuesto');
      return found('connections', place, 'este campo');
    }
    case 'splitters': {
      const place = `Splitter · etapa ${at + 1}`;
      if (key === 'lossDb') return found('splitters', place, 'la pérdida del splitter en dB');
      if (key === 'source') return found('splitters', place, 'la fuente o el supuesto');
      return found('splitters', place, 'este campo');
    }
    case 'power': {
      if (index === 'pathPenalty')
        return found(
          'power',
          `Penalización de camino ${key === 'upstream' ? 'ascendente' : 'descendente'}`,
          'un valor en dB',
        );
      const side =
        typeof index === 'string' && index in SIDE ? SIDE[index as keyof typeof SIDE] : '';
      // A whole-block issue (for example a class/power mismatch) has no side to name.
      if (!side) return found('power', 'Potencias de los transceptores', 'los valores de potencia');
      return found('power', `Módulo de la ${side}`, POWER_FIELD[String(key)] ?? 'este valor');
    }
    case 'nominal':
      return found(
        'modes',
        `Potencia típica ${index === 'oltTx' ? 'de la OLT' : 'de la ONU/ONT'}`,
        'un valor en dBm',
      );
    case 'measured':
      return found('modes', 'Lecturas medidas', 'un valor en dBm');
    default:
      return found('general', 'Datos del diseño', 'este campo');
  }
}

const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** What is missing or wrong, grouped by form section and place, in plain language. */
export function describeIssues(issues: ScenarioIssue[], scenario: Scenario): IssueGroup[] {
  const sections = new Map<IssueSection, Map<string, string[]>>();
  for (const issue of issues) {
    const { section, place, todo } = describe(issue, scenario);
    const places = sections.get(section) ?? new Map<string, string[]>();
    const actions = places.get(place) ?? [];
    const text = capitalise(todo.replace(/\.$/, ''));
    if (!actions.includes(text)) actions.push(text);
    places.set(place, actions);
    sections.set(section, places);
  }
  return ORDER.filter((section) => sections.has(section)).map((section) => ({
    section,
    ...SECTION[section],
    entries: [...sections.get(section)!].map(([place, actions]) => ({ place, actions })),
  }));
}
