import { CAMPAIGNS } from '../data/campaigns';
import { CHECK_IDS, CHECKS, SYMPTOM_IDS, type CheckId, type SymptomId } from '../data/diagnosis';
import { isObject } from '../data/json';
import { emptyService, parseService, type Service } from '../service/due';
import type { Evidence } from './rank';

/** Everything written down about one car. */
export interface Case {
  symptoms: readonly SymptomId[];
  results: Partial<Record<CheckId, { outcome: string; date: string }>>;
  /** Build month from the door sticker, like 2015-03. */
  built: string | null;
  miles: number | null;
  notes: string;
  service: Service;
}

export const emptyCase = (): Case => ({
  symptoms: [],
  results: {},
  built: null,
  miles: null,
  notes: '',
  service: emptyService(),
});

export const evidenceOf = ({ symptoms, results }: Case): Evidence => ({
  symptoms,
  results: Object.fromEntries(
    Object.entries(results).map(([check, { outcome }]) => [check, outcome]),
  ),
});

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const APP = 'outlander-sport-3d';

export const exportCase = (saved: Case): string =>
  JSON.stringify({ app: APP, version: 1, ...saved }, null, 2);

/** Reads a saved case. Files can be old, edited or broken, so only what is understood is kept. */
export function parseCase(data: unknown): Case | null {
  if (!isObject(data) || data.app !== APP) return null;
  const { symptoms, results, built, miles, notes } = data;
  const read = emptyCase();
  if (Array.isArray(symptoms)) read.symptoms = SYMPTOM_IDS.filter((id) => symptoms.includes(id));
  if (isObject(results)) {
    for (const check of CHECK_IDS) {
      const result = results[check];
      if (!isObject(result)) continue;
      const { outcome, date } = result;
      if (typeof outcome !== 'string' || typeof date !== 'string') continue;
      if (CHECKS[check].outcomes.some(({ id }) => id === outcome))
        read.results[check] = { outcome, date };
    }
  }
  if (typeof built === 'string' && MONTH.test(built)) read.built = built;
  if (typeof miles === 'number' && miles >= 0 && Number.isFinite(miles)) read.miles = miles;
  if (typeof notes === 'string') read.notes = notes;
  read.service = parseService(data.service);
  return read;
}

/** Which campaigns cover a car built in this month. The sticker shows no day, so some are open. */
export function campaignsFor(built: string | null) {
  return CAMPAIGNS.map((campaign) => {
    const only: string | undefined = 'only' in campaign ? campaign.only : undefined;
    const [from, to] = [campaign.from.slice(0, 7), campaign.to.slice(0, 7)];
    let covers: 'yes' | 'no' | 'maybe' = 'no';
    if (built === null || !MONTH.test(built) || built === from || built === to) covers = 'maybe';
    else if (built > from && built < to) covers = 'yes';
    // The build month alone does not decide these.
    if (only && covers === 'yes') covers = 'maybe';
    return { ...campaign, covers, only };
  });
}
