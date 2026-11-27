import type { AcademicData, StudentFeatures } from '../src/types.ts';

interface NumericRule<T> {
  key: keyof T;
  min: number;
  max: number;
  integer?: boolean;
  label: string;
}

const ACADEMIC_RULES: Array<NumericRule<AcademicData>> = [
  { key: 'cgpa', min: 0, max: 10, label: 'CGPA' },
  { key: 'tenthPercentage', min: 0, max: 100, label: '10th Percentage' },
  { key: 'twelfthPercentage', min: 0, max: 100, label: '12th Percentage' },
  { key: 'attendancePercentage', min: 0, max: 100, label: 'Attendance Percentage' },
  { key: 'backlogs', min: 0, max: 50, integer: true, label: 'Backlogs' },
];

export interface NonAcademicSkillData {
  internships: number;
  projects: number;
  certifications: number;
  programmingSkills: number;
  sqlSkills: number;
  technicalSkills: number;
  communicationSkills: number;
  aptitudeScore: number;
}

const NON_ACADEMIC_RULES: Array<NumericRule<NonAcademicSkillData>> = [
  { key: 'internships', min: 0, max: 20, integer: true, label: 'Internships' },
  { key: 'projects', min: 0, max: 50, integer: true, label: 'Projects' },
  { key: 'certifications', min: 0, max: 50, integer: true, label: 'Certifications' },
  { key: 'programmingSkills', min: 1, max: 10, label: 'Programming Skills' },
  { key: 'sqlSkills', min: 1, max: 10, label: 'SQL Skills' },
  { key: 'technicalSkills', min: 1, max: 10, label: 'Technical Skills' },
  { key: 'communicationSkills', min: 1, max: 10, label: 'Communication Skills' },
  { key: 'aptitudeScore', min: 0, max: 100, label: 'Aptitude Score' },
];

function validateByRules<T extends object>(
  body: Record<string, unknown>,
  rules: Array<NumericRule<T>>,
): { valid: boolean; errors: string[]; cleaned: T } {
  const errors: string[] = [];
  const cleaned: Partial<T> = {};

  for (const rule of rules) {
    const raw = body[rule.key as string];
    if (raw === undefined || raw === null || raw === '') {
      errors.push(`${rule.label} is required.`);
      continue;
    }

    const num = Number(raw);
    if (Number.isNaN(num) || !Number.isFinite(num)) {
      errors.push(`${rule.label} must be a valid number.`);
      continue;
    }

    if (rule.integer && !Number.isInteger(num)) {
      errors.push(`${rule.label} must be a whole number.`);
      continue;
    }

    if (num < rule.min || num > rule.max) {
      errors.push(`${rule.label} must be between ${rule.min} and ${rule.max}.`);
      continue;
    }

    cleaned[rule.key] = num as T[keyof T];
  }

  return {
    valid: errors.length === 0,
    errors,
    cleaned: cleaned as T,
  };
}

export function parseAndValidateAcademicData(body: Record<string, unknown>) {
  return validateByRules<AcademicData>(body, ACADEMIC_RULES);
}

export function parseAndValidateNonAcademicProfile(body: Record<string, unknown>) {
  return validateByRules<NonAcademicSkillData>(body, NON_ACADEMIC_RULES);
}

export function parseAndValidateFeatures(body: Record<string, unknown>): {
  valid: boolean;
  errors: string[];
  cleaned: StudentFeatures;
} {
  const academic = parseAndValidateAcademicData(body);
  const skills = parseAndValidateNonAcademicProfile(body);
  return {
    valid: academic.valid && skills.valid,
    errors: [...academic.errors, ...skills.errors],
    cleaned: {
      ...academic.cleaned,
      ...skills.cleaned,
    },
  };
}

export function calculateProfileCompletion(profile: Record<string, unknown>): number {
  const fields = [
    'fullName',
    'email',
    'cgpa',
    'tenthPercentage',
    'twelfthPercentage',
    'attendancePercentage',
    'backlogs',
    'internships',
    'projects',
    'certifications',
    'programmingSkills',
    'sqlSkills',
    'technicalSkills',
    'communicationSkills',
    'aptitudeScore',
    'primaryTargetRole',
  ];

  const filled = fields.filter(
    (f) => profile[f] !== undefined && profile[f] !== null && profile[f] !== '',
  ).length;

  return Math.round((filled / fields.length) * 100);
}
