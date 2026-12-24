import type { Case } from '../diagnosis/case';

/** What the owner reported at the start of this project. */
export const MY_CASE: Case = {
  symptoms: ['light-steady', 'P0421', 'harsh-pull', 'shudder-low', 'jumps'],
  results: {},
  built: null,
  miles: null,
  notes: '',
  service: { log: [], intervals: {} },
};
