import { useMemo } from 'react';
import { serviceDue } from '../service/due';
import { today, useCases } from './useCases';

/** Where the service work of my car stands today. */
export function useDue() {
  const service = useCases((state) => state.mine.service);
  const miles = useCases((state) => state.mine.miles);
  const now = today();
  return useMemo(() => serviceDue(service, miles, now), [service, miles, now]);
}
