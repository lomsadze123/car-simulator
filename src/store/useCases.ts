import { create } from 'zustand';
import type { CheckId, SymptomId } from '../data/diagnosis';
import type { ServiceId } from '../data/service';
import { MY_CASE } from '../data/myCar';
import { emptyCase, exportCase, parseCase, type Case } from '../diagnosis/case';
import type { Interval, Service, ServiceEntry } from '../service/due';

/** `mine` is kept in this browser. `find` is a sheet for trying things out. */
export type CaseName = 'mine' | 'find';

const KEY = 'outlander-sport-3d/my-car';

const readCase = (text: string): Case | null => {
  try {
    return parseCase(JSON.parse(text));
  } catch {
    return null;
  }
};

/** Private windows and full disks refuse storage. The page must work without it. */
function load(): Case {
  try {
    return readCase(localStorage.getItem(KEY) ?? '') ?? MY_CASE;
  } catch {
    return MY_CASE;
  }
}

function save(mine: Case): boolean {
  try {
    localStorage.setItem(KEY, exportCase(mine));
    return true;
  } catch {
    return false;
  }
}

export function today(): string {
  const now = new Date();
  const two = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

interface CasesState extends Record<CaseName, Case> {
  /** False when the browser refused to keep the last change. */
  saved: boolean;
  toggleSymptom: (name: CaseName, symptom: SymptomId) => void;
  /** Null forgets the result, so the check is open again. */
  setResult: (name: CaseName, check: CheckId, outcome: string | null) => void;
  setDetails: (details: Partial<Pick<Case, 'built' | 'miles' | 'notes'>>) => void;
  clearFind: () => void;
  logService: (entry: ServiceEntry) => void;
  removeService: (entry: ServiceEntry) => void;
  setServiceInterval: (item: ServiceId, edit: Partial<Interval>) => void;
  /** Returns false if the text is not a file from this page. */
  importMine: (text: string) => boolean;
}

export const useCases = create<CasesState>()((set, get) => {
  const change = (name: CaseName, edit: (before: Case) => Partial<Case>) => {
    const after = { ...get()[name], ...edit(get()[name]) };
    if (name === 'find') set({ find: after });
    else set({ mine: after, saved: save(after) });
  };
  const changeService = (edit: (before: Service) => Partial<Service>) =>
    change('mine', ({ service }) => ({ service: { ...service, ...edit(service) } }));
  return {
    mine: load(),
    find: emptyCase(),
    saved: true,
    toggleSymptom: (name, symptom) =>
      change(name, ({ symptoms }) => ({
        symptoms: symptoms.includes(symptom)
          ? symptoms.filter((id) => id !== symptom)
          : [...symptoms, symptom],
      })),
    setResult: (name, check, outcome) =>
      change(name, (before) => {
        const results = { ...before.results };
        if (outcome === null) delete results[check];
        else results[check] = { outcome, date: today() };
        return { results };
      }),
    setDetails: (details) =>
      change('mine', () =>
        details.miles ? { ...details, miles: Math.round(details.miles) } : details,
      ),
    logService: (entry) => {
      changeService(({ log }) => ({
        log: [...log, entry].sort((a, b) => b.date.localeCompare(a.date)),
      }));
      const { miles } = get().mine;
      if (entry.miles !== null && entry.miles > (miles ?? -1))
        change('mine', () => ({ miles: entry.miles }));
    },
    removeService: (entry) =>
      changeService(({ log }) => ({ log: log.filter((other) => other !== entry) })),
    setServiceInterval: (item, edit) =>
      changeService((before) => {
        const intervals = { ...before.intervals };
        const every = { miles: null, months: null, ...intervals[item], ...edit };
        if (every.miles === null && every.months === null) delete intervals[item];
        else intervals[item] = every;
        return { intervals };
      }),
    clearFind: () => set({ find: emptyCase() }),
    importMine: (text) => {
      const read = readCase(text);
      if (read) change('mine', () => read);
      return read !== null;
    },
  };
});

/** Another tab saved something. Without this, the next change here would undo it. */
export function followOtherTabs(): () => void {
  const onStorage = ({ key }: StorageEvent) => {
    if (key === KEY) useCases.setState({ mine: load() });
  };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
}
