import { create } from 'zustand';
import { FAULTS } from '../data/faults';
import { modeForPart, type Mode } from '../data/modes';
import { getPart, type PartId, type ViewId } from '../data/parts';
import type { FaultId } from '../sim/faults';
import type { FlowId } from '../sim/flows';

/** What the camera should look at. A new object each time, so repeating a choice moves it again. */
export type CameraGoal =
  | { kind: 'view'; view: ViewId }
  | { kind: 'part'; part: PartId }
  | { kind: 'mode'; mode: 'explode' | 'cut' };

export const SLOW_MOTION = [1, 0.1, 0.02] as const;
export type SlowMotion = (typeof SLOW_MOTION)[number];

/** What the panel shows. `drive` is a tab only on phones. Wide windows always show the controls. */
export type Panel = 'drive' | 'parts' | 'find' | 'mine' | 'service';

interface CarState {
  panel: Panel;
  view: ViewId;
  mode: Mode;
  selected: PartId | null;
  hovered: PartId | null;
  goal: CameraGoal;
  /** Speed of visible movement. 1 is real time. */
  slow: SlowMotion;
  /** Doors and tailgate. */
  open: boolean;
  /** What is shown moving through the car. Only in X-ray: solid pipes would hide it. */
  flows: readonly FlowId[];
  showPanel: (panel: Panel) => void;
  showView: (view: ViewId) => void;
  setMode: (mode: Mode) => void;
  setSlow: (slow: SlowMotion) => void;
  toggleOpen: () => void;
  toggleFlow: (flow: FlowId) => void;
  /** Clicked on the car: the part is already in sight, so the camera stays put. */
  select: (part: PartId | null) => void;
  /** Picked from the list: bring the part into sight. */
  reveal: (part: PartId) => void;
  hover: (part: PartId | null) => void;
  /** Brings a part into sight, but leaves the panel as it is. */
  lookAt: (part: PartId) => void;
  /** Looks at the broken part and turns on the flows that show the fault. */
  showFault: (fault: FaultId) => void;
}

export const useCar = create<CarState>()((set, get) => ({
  panel: 'parts',
  view: 'outside',
  mode: 'solid',
  selected: null,
  hovered: null,
  goal: { kind: 'view', view: 'outside' },
  slow: 0.1,
  open: false,
  flows: [],
  // The exploded view and the cutaway are made for the engine. Other views show the whole car.
  showView: (view) =>
    set(({ mode }) => ({
      view,
      hovered: null,
      goal: { kind: 'view', view },
      mode: view !== 'hood' && (mode === 'explode' || mode === 'cut') ? 'solid' : mode,
    })),
  setMode: (mode) =>
    set(
      mode === 'explode' || mode === 'cut'
        ? {
            mode,
            view: 'hood',
            hovered: null,
            goal: { kind: 'mode', mode },
            flows: [],
          }
        : { mode, ...(mode !== 'xray' && { flows: [] }) },
    ),
  setSlow: (slow) => set({ slow }),
  toggleOpen: () => set(({ open }) => ({ open: !open })),
  toggleFlow: (flow) =>
    set(({ flows, view, mode, selected }) => {
      if (flows.includes(flow)) return { flows: flows.filter((id) => id !== flow) };
      const on = { flows: [...flows, flow], mode: 'xray' as const };
      // Parts behind the dashboard are looked at in X-ray, and the flows with them.
      const behindDash = mode === 'xray' && selected && getPart(selected).view === 'cabin';
      if (view !== 'cabin' || behindDash) return on;
      if (flow === 'cabin-air')
        return { ...on, hovered: null, goal: { kind: 'part', part: 'climate-box' } };
      // The others flow inside the car, and cannot be seen from the seats.
      return { ...on, view: 'hood', hovered: null, goal: { kind: 'view', view: 'hood' } };
    }),
  showPanel: (panel) => set({ panel }),
  select: (selected) => set({ selected, ...(selected && { panel: 'parts' }) }),
  reveal: (id) =>
    set((state) => {
      const part = getPart(id);
      const mode = modeForPart(id, state.mode);
      return {
        panel: 'parts',
        selected: id,
        hovered: null,
        view: part.view,
        mode,
        flows: mode === 'xray' ? state.flows : [],
        goal: { kind: 'part', part: id },
        open: state.open || id === 'doors' || id === 'tailgate',
      };
    }),
  hover: (hovered) => set({ hovered }),
  lookAt: (part) => {
    const { panel } = get();
    get().reveal(part);
    set({ panel });
  },
  showFault: (id) => {
    const { part, demo } = FAULTS[id];
    set({ mode: 'solid', flows: [] });
    get().lookAt(part);
    if (demo.flows.length > 0) set({ mode: 'xray', flows: demo.flows });
  },
}));
