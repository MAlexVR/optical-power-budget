import { z } from 'zod';

const text = (max: number) => z.string().trim().max(max);

const memberSchema = z.strictObject({
  id: z.string().min(1).max(40),
  name: text(120),
  program: text(160),
  ficha: text(20),
});

/** Course team printed at the start of the report; local only, never part of the scenario schema. */
export const reportInfoSchema = z.strictObject({
  version: z.literal(2),
  instructor: text(120),
  sharedProgram: z.boolean(),
  program: text(160),
  ficha: text(20),
  members: z.array(memberSchema).max(12),
});

export type ReportInfo = z.infer<typeof reportInfoSchema>;
export type ReportMember = z.infer<typeof memberSchema>;

export const REPORT_INFO_KEY = 'optical-power-budget.report-info.v2';

export const newMemberId = () =>
  `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

export const emptyReportInfo = (): ReportInfo => ({
  version: 2,
  instructor: '',
  sharedProgram: true,
  program: '',
  ficha: '',
  members: [],
});

export function readReportInfo(): ReportInfo {
  try {
    const raw = localStorage.getItem(REPORT_INFO_KEY);
    if (!raw || raw.length > 40_000) return emptyReportInfo();
    const parsed = reportInfoSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : emptyReportInfo();
  } catch {
    return emptyReportInfo();
  }
}

/** SENA ficha numbers are 4 to 10 digits; the field may stay empty. */
export const FICHA_PATTERN = /^\d{4,10}$/;

export class ReportInfoError extends Error {
  constructor(public readonly messages: string[]) {
    super(messages.join(' '));
  }
}

/** Human-readable problems; completely empty learner rows are ignored, never silently half-saved. */
export function validateReportInfo(info: ReportInfo): string[] {
  const problems: string[] = [];
  const check = (ficha: string, who: string) => {
    if (ficha.trim() && !FICHA_PATTERN.test(ficha.trim()))
      problems.push(`${who}: la ficha debe tener entre 4 y 10 dígitos.`);
  };
  if (info.sharedProgram) check(info.ficha, 'Ficha del grupo');
  info.members.forEach((member, index) => {
    const label = `Aprendiz ${index + 1}`;
    const filled = member.name.trim() || member.program.trim() || member.ficha.trim();
    if (!filled) return;
    if (!member.name.trim()) problems.push(`${label}: escribe el nombre antes de guardar.`);
    if (!info.sharedProgram) check(member.ficha, label);
  });
  return problems;
}

/** Blank rows are dropped; invalid ones raise ReportInfoError so nothing is saved half-way. */
export function saveReportInfo(info: ReportInfo): ReportInfo {
  const problems = validateReportInfo(info);
  if (problems.length) throw new ReportInfoError(problems);
  const parsed = reportInfoSchema.parse({
    ...info,
    members: info.members.filter(
      (member) => member.name.trim() || member.program.trim() || member.ficha.trim(),
    ),
  });
  localStorage.setItem(REPORT_INFO_KEY, JSON.stringify(parsed));
  return parsed;
}

export const hasTeam = (info: ReportInfo) =>
  Boolean(info.instructor.trim()) || info.members.some((member) => member.name.trim());
