import type { Scenario, ScenarioIssue } from '@/domain/optical-budget';
import { locations } from './labels';

const SIDE = { olt: 'OLT', onu: 'ONU/ONT' } as const;
const POWER_FIELD: Record<string, string> = {
  txMin: 'potencia de transmisión mínima (dBm)',
  txMax: 'potencia de transmisión máxima (dBm)',
  rxSensitivity: 'sensibilidad del receptor (dBm)',
  rxOverload: 'sobrecarga del receptor (dBm)',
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

function describe(issue: ScenarioIssue, scenario: Scenario): string {
  const [root, index, key, sub] = issue.path;
  const at = typeof index === 'number' ? index : -1;
  switch (root) {
    case 'name':
      return action(issue, 'el nombre del proyecto');
    case 'reserve':
      return `Reserva de ingeniería: ${action(issue, 'un valor en dB (puede ser 0)')}`;
    case 'minBudget':
    case 'maxBudget':
      return `Límites del equipo: ${action(issue, 'la pérdida mínima y la máxima en dB')}`;
    case 'fibres': {
      const place = locations[scenario.fibres[at]?.location ?? 'feeder'] ?? 'Fibra';
      if (key === 'lengthKm') return `${place}: ${action(issue, 'la longitud en km')}`;
      if (key === 'attenuation')
        return `${place}: ${action(issue, `la atenuación a ${String(sub)} nm en dB/km`)}`;
      if (key === 'source')
        return `${place}: ${action(issue, 'la fuente o el supuesto de los valores')}`;
      return `${place}: ${action(issue, 'este campo')}`;
    }
    case 'connections': {
      const record = scenario.connections[at];
      const place = record
        ? `${KIND_LABEL[record.kind]} · ${locations[record.location]}`
        : 'Conexiones y empalmes';
      if (key === 'count') return `${place}: ${action(issue, 'la cantidad')}`;
      if (key === 'lossDb') return `${place}: ${action(issue, 'la pérdida unitaria en dB')}`;
      if (key === 'source') return `${place}: ${action(issue, 'la fuente o el supuesto')}`;
      return `${place}: ${action(issue, 'este campo')}`;
    }
    case 'splitters': {
      const place = `Splitter · etapa ${at + 1}`;
      if (key === 'lossDb') return `${place}: ${action(issue, 'la pérdida del splitter en dB')}`;
      if (key === 'source') return `${place}: ${action(issue, 'la fuente o el supuesto')}`;
      return `${place}: ${action(issue, 'este campo')}`;
    }
    case 'power': {
      const side =
        typeof index === 'string' && index in SIDE ? SIDE[index as keyof typeof SIDE] : '';
      if (index === 'pathPenalty')
        return `Penalización de camino ${key === 'upstream' ? 'ascendente' : 'descendente'}: ${action(issue, 'un valor en dB')}`;
      const field = POWER_FIELD[String(key)] ?? 'este valor';
      return `Potencias de los transceptores (${side}): ${action(issue, field)}`;
    }
    case 'nominal':
      return `Potencia típica ${index === 'oltTx' ? 'de la OLT' : 'de la ONU/ONT'}: ${action(issue, 'un valor en dBm')}`;
    case 'measured':
      return `Lecturas medidas: ${action(issue, 'un valor en dBm')}`;
    default:
      return action(issue, 'este campo');
  }
}

/** Plain-language list: one line per place, with every action for that place, never repeated. */
export function describeIssues(issues: ScenarioIssue[], scenario: Scenario): string[] {
  const grouped = new Map<string, string[]>();
  for (const issue of issues) {
    const text = describe(issue, scenario);
    const cut = text.indexOf(': ');
    const place = cut === -1 ? '' : text.slice(0, cut);
    const todo = (cut === -1 ? text : text.slice(cut + 2)).replace(/\.$/, '');
    const list = grouped.get(place) ?? [];
    if (!list.includes(todo)) list.push(todo);
    grouped.set(place, list);
  }
  return [...grouped].map(([place, todo]) => {
    const sentence = place ? `${place}: ${todo.join('; ')}.` : `${todo.join('; ')}.`;
    return sentence.charAt(0).toUpperCase() + sentence.slice(1);
  });
}
