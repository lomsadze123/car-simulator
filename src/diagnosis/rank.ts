import {
  CAUSE_IDS,
  CHECK_IDS,
  CHECKS,
  RULES,
  type CauseId,
  type CheckId,
  type SymptomId,
} from '../data/diagnosis';

export interface Evidence {
  symptoms: readonly SymptomId[];
  /** Outcome of each finished check. */
  results: Partial<Record<CheckId, string>>;
}

export const LEVELS = ['found', 'likely', 'possible', 'less likely', 'ruled out'] as const;
export type Level = (typeof LEVELS)[number];

export interface Reason {
  text: string;
  /** Does it speak for the cause, or against it? */
  speaksFor: boolean;
}

export interface Ranked {
  cause: CauseId;
  level: Level;
  reasons: readonly Reason[];
}

const LIKELY = 6;

function levelOf(score: number, settled: 'found' | 'ruled out' | null): Level {
  if (settled) return settled;
  if (score >= LIKELY) return 'likely';
  return score > 0 ? 'possible' : 'less likely';
}

/**
 * Weighs every cause that at least one piece of evidence speaks for. There are no percentages
 * on purpose: nobody has the numbers behind them.
 */
export function rank({ symptoms, results }: Evidence): Ranked[] {
  const weighed = CAUSE_IDS.map((cause) => {
    let score = 0;
    let settled: 'found' | 'ruled out' | null = null;
    const reasons: Reason[] = [];
    for (const [symptom, about, weight, why] of RULES) {
      if (about !== cause || !symptoms.includes(symptom)) continue;
      score += weight;
      if (!reasons.some(({ text }) => text === why)) reasons.push({ text: why, speaksFor: true });
    }
    for (const check of CHECK_IDS) {
      const { name, outcomes } = CHECKS[check];
      const outcome = outcomes.find(({ id }) => id === results[check]);
      for (const { cause: about, effect } of outcome?.effects ?? []) {
        if (about !== cause || !outcome) continue;
        const speaksFor = effect === 'found' || (typeof effect === 'number' && effect > 0);
        reasons.push({ text: `${name}: ${outcome.name.toLowerCase()}.`, speaksFor });
        if (typeof effect === 'number') score += effect;
        // Something that was seen counts more than something that was not.
        else if (settled !== 'found') settled = effect;
      }
    }
    return { cause, score, level: levelOf(score, settled), reasons };
  });
  return weighed
    .filter(({ reasons }) => reasons.some(({ speaksFor }) => speaksFor))
    .sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level) || b.score - a.score)
    .map(({ cause, level, reasons }) => ({ cause, level, reasons }));
}

/** Checks that can still change the picture, cheapest first. */
export function nextChecks(evidence: Evidence): CheckId[] {
  const open = new Set(
    rank(evidence)
      .filter(({ level }) => level !== 'found' && level !== 'ruled out')
      .map(({ cause }) => cause),
  );
  return CHECK_IDS.filter(
    (check) =>
      evidence.results[check] === undefined &&
      (CHECKS[check].onlyWith?.some((id) => evidence.symptoms.includes(id)) ?? true) &&
      CHECKS[check].outcomes.some(({ effects }) => effects.some(({ cause }) => open.has(cause))),
  );
}
