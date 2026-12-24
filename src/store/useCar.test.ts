import { beforeEach, describe, expect, it } from 'vitest';
import { useCar } from './useCar';

const initial = useCar.getInitialState();

describe('useCar', () => {
  beforeEach(() => useCar.setState(initial, true));

  it('turns on X-ray and moves the camera for a hidden part picked from the list', () => {
    useCar.getState().reveal('cvt-pulleys');
    expect(useCar.getState()).toMatchObject({
      selected: 'cvt-pulleys',
      view: 'hood',
      mode: 'xray',
      goal: { kind: 'part', part: 'cvt-pulleys' },
    });
  });

  it.each(['catalyst', 'o2-upstream', 'o2-downstream', 'exhaust-manifold', 'starter'] as const)(
    'turns on X-ray for %s, which sits behind or under the engine',
    (id) => {
      useCar.getState().reveal(id);
      expect(useCar.getState().mode).toBe('xray');
    },
  );

  it('keeps the camera still when a part is clicked on the car', () => {
    const { goal } = useCar.getState();
    useCar.getState().select('battery');
    expect(useCar.getState().goal).toBe(goal);
  });

  it('shows body panels solid, because X-ray would hide them', () => {
    useCar.getState().setMode('xray');
    useCar.getState().reveal('hood');
    expect(useCar.getState().mode).toBe('solid');
  });

  it('moves to the engine for the exploded view, and leaves it with the engine', () => {
    useCar.getState().setMode('explode');
    expect(useCar.getState()).toMatchObject({ view: 'hood', mode: 'explode' });
    useCar.getState().showView('outside');
    expect(useCar.getState().mode).toBe('solid');
  });

  it('does not need X-ray inside the cabin', () => {
    useCar.getState().reveal('instrument-cluster');
    expect(useCar.getState().mode).toBe('solid');
  });

  it('forgets what the mouse was over when the camera moves away', () => {
    const { hover, showView, setMode, reveal } = useCar.getState();
    for (const move of [() => showView('under'), () => setMode('cut'), () => reveal('valves')]) {
      hover('crankshaft');
      move();
      expect(useCar.getState().hovered).toBeNull();
    }
  });

  it('opens the doors for a part that is worth opening', () => {
    expect(useCar.getState().open).toBe(false);
    useCar.getState().reveal('tailgate');
    expect(useCar.getState()).toMatchObject({ open: true, mode: 'solid', view: 'outside' });
  });

  it('opens and closes the doors with one button', () => {
    useCar.getState().toggleOpen();
    expect(useCar.getState().open).toBe(true);
    useCar.getState().toggleOpen();
    expect(useCar.getState().open).toBe(false);
  });

  it('turns on X-ray with the first flow, because pipes are inside the car', () => {
    useCar.getState().toggleFlow('coolant');
    expect(useCar.getState()).toMatchObject({ flows: ['coolant'], mode: 'xray', view: 'outside' });
    useCar.getState().toggleFlow('air');
    expect(useCar.getState().flows).toEqual(['coolant', 'air']);
    useCar.getState().toggleFlow('coolant');
    expect(useCar.getState().flows).toEqual(['air']);
  });

  it('leaves the cabin for the engine bay, because no flow can be seen from the seats', () => {
    useCar.getState().showView('cabin');
    useCar.getState().toggleFlow('oil');
    expect(useCar.getState()).toMatchObject({ view: 'hood', mode: 'xray', flows: ['oil'] });
  });

  it('shows the cabin air at the heater box, not in the engine bay', () => {
    useCar.getState().showView('cabin');
    useCar.getState().toggleFlow('cabin-air');
    expect(useCar.getState()).toMatchObject({
      view: 'cabin',
      mode: 'xray',
      goal: { kind: 'part', part: 'climate-box' },
    });
  });

  it('stays at a part behind the dashboard, which is seen in X-ray already', () => {
    useCar.getState().reveal('blower');
    const { goal } = useCar.getState();
    useCar.getState().toggleFlow('current');
    expect(useCar.getState()).toMatchObject({ view: 'cabin', mode: 'xray', goal });
    useCar.getState().toggleFlow('cabin-air');
    expect(useCar.getState()).toMatchObject({ view: 'cabin', goal });
  });

  it('stops flows when X-ray ends, because solid parts would hide them', () => {
    useCar.getState().toggleFlow('air');
    useCar.getState().setMode('cut');
    expect(useCar.getState().flows).toEqual([]);
    useCar.getState().toggleFlow('air');
    expect(useCar.getState()).toMatchObject({ mode: 'xray', flows: ['air'] });
    useCar.getState().reveal('hood');
    expect(useCar.getState()).toMatchObject({ mode: 'solid', flows: [] });
  });

  it('keeps flows when a part inside the car is picked', () => {
    useCar.getState().toggleFlow('coolant');
    useCar.getState().reveal('radiator');
    expect(useCar.getState()).toMatchObject({ mode: 'xray', flows: ['coolant'] });
  });

  it('shows a fault with its part and its flows, instead of the flows from before', () => {
    useCar.getState().toggleFlow('oil');
    useCar.getState().showFault('thermostat-closed');
    expect(useCar.getState()).toMatchObject({
      selected: 'thermostat',
      mode: 'xray',
      flows: ['coolant'],
      goal: { kind: 'part', part: 'thermostat' },
    });
  });

  it('shows a fault without flows in the mode that suits the part', () => {
    useCar.getState().showFault('battery-weak');
    expect(useCar.getState()).toMatchObject({ selected: 'battery', mode: 'solid', flows: [] });
  });

  it('shows a part in the panel when it is picked, whatever the panel showed', () => {
    useCar.getState().showPanel('mine');
    useCar.getState().reveal('battery');
    expect(useCar.getState().panel).toBe('parts');
    useCar.getState().showPanel('find');
    useCar.getState().select('radiator');
    expect(useCar.getState().panel).toBe('parts');
  });

  it('keeps the panel when a case shows something on the car', () => {
    useCar.getState().showPanel('mine');
    useCar.getState().showFault('misfire');
    expect(useCar.getState()).toMatchObject({ panel: 'mine', selected: 'ignition-coils' });
    useCar.getState().lookAt('cvt-case');
    expect(useCar.getState()).toMatchObject({ panel: 'mine', selected: 'cvt-case' });
    useCar.getState().select(null);
    expect(useCar.getState().panel).toBe('mine');
  });
});
