import type { FaultId } from '../sim/faults';
import { useDrive } from '../store/drive';
import { useCar } from '../store/useCar';

/** Breaks the part, drives the car so the fault shows, and looks at it. */
export function useShowFault(): (id: FaultId) => void {
  const demonstrate = useDrive((state) => state.demonstrate);
  const showFault = useCar((state) => state.showFault);
  return (id) => {
    demonstrate(id);
    showFault(id);
  };
}
