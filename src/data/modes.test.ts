import { describe, expect, it } from 'vitest';
import { explodeOffset, isCutAway, isFaint, modeForPart, staysClear } from './modes';
import { getPart, PARTS } from './parts';

describe('cutaway', () => {
  it('keeps the moving parts whole and cuts what covers them', () => {
    for (const id of ['pistons', 'crankshaft', 'valves', 'camshafts', 'cvt-pulleys'] as const) {
      expect(isCutAway(id), id).toBe(false);
    }
    for (const id of ['engine-block', 'cylinder-head', 'radiator', 'body-shell'] as const) {
      expect(isCutAway(id), id).toBe(true);
    }
  });

  it('leaves wheels and brakes alone', () => {
    expect(isCutAway('wheels')).toBe(false);
    expect(isCutAway('front-brakes')).toBe(false);
  });
});

describe('exploded view', () => {
  it('fades body, cabin and wheels, never the engine', () => {
    expect(isFaint('body-shell', 'explode')).toBe(true);
    expect(isFaint('engine-block', 'explode')).toBe(false);
    expect(isFaint('body-shell', 'solid')).toBe(false);
  });

  it('keeps crankshaft and pistons together, because they are joined', () => {
    expect(explodeOffset('pistons')).toEqual(explodeOffset('crankshaft'));
  });

  it('gives no two engine parts the same place, apart from that pair', () => {
    const engine = PARTS.filter((part) => part.system === 'engine' && part.id !== 'pistons');
    const places = engine.map((part) => explodeOffset(part.id).join());
    expect(new Set(places).size).toBe(places.length);
  });
});

describe('modeForPart', () => {
  it('uses X-ray for a part that is covered', () => {
    expect(modeForPart('pistons', 'solid')).toBe('xray');
  });

  it('stays in the cutaway for a part it already shows', () => {
    expect(modeForPart('pistons', 'cut')).toBe('cut');
  });

  it('leaves the cutaway for a part that was cut off', () => {
    expect(modeForPart('intake-manifold', 'cut')).toBe('solid');
  });

  it('uses X-ray for parts that a solid body hides, although the hood is open', () => {
    for (const id of ['engine-mounts', 'radiator'] as const) {
      expect(modeForPart(id, 'solid'), id).toBe('xray');
      expect(modeForPart(id, 'cut'), id).toBe('xray');
      expect(modeForPart(id, 'explode'), id).toBe('explode');
    }
  });

  it('stays in the exploded view for engine parts only', () => {
    expect(modeForPart('valves', 'explode')).toBe('explode');
    expect(modeForPart('seats', 'explode')).toBe('solid');
  });

  it('needs nothing special for the dashboard, and solid paint for the hood', () => {
    expect(modeForPart('instrument-cluster', 'solid')).toBe('solid');
    expect(modeForPart(getPart('hood').id as 'hood', 'xray')).toBe('solid');
  });
});

describe('CVT', () => {
  const inline = ['torque-converter', 'planetary', 'cvt-pulleys'] as const;

  it('slides converter, reverse gears and pulleys out in the order power flows', () => {
    const [converter, planetary, pulleys] = inline.map((id) => explodeOffset(id));
    expect(converter?.[2]).toBeGreaterThan(planetary?.[2] ?? NaN);
    expect(planetary?.[2]).toBeGreaterThan(pulleys?.[2] ?? NaN);
  });

  it('opens the torque converter with the cutaway, because its shell hides the inside', () => {
    expect(isCutAway('torque-converter')).toBe(true);
    expect(modeForPart('torque-converter', 'solid')).toBe('cut');
    expect(modeForPart('torque-converter', 'cut')).toBe('cut');
    expect(modeForPart('torque-converter', 'explode')).toBe('explode');
  });

  it('switches to X-ray for gears that stay covered in the cutaway', () => {
    expect(modeForPart('planetary', 'cut')).toBe('xray');
    expect(modeForPart('differential', 'cut')).toBe('xray');
    expect(modeForPart('cvt-pulleys', 'cut')).toBe('cut');
  });

  it('keeps moving parts of one system clear together', () => {
    expect(staysClear('camshafts', 'valves')).toBe(true);
    expect(staysClear('camshafts', 'cvt-pulleys')).toBe(false);
    expect(staysClear('engine-block', 'valves')).toBe(false);
  });

  it('fades the converter when it would hide the reverse gears behind it', () => {
    expect(staysClear('torque-converter', 'planetary')).toBe(false);
    expect(staysClear('cvt-pulleys', 'planetary')).toBe(true);
  });
});

describe('brakes', () => {
  it('step out of the way of each other, so that nothing hides the caliper', () => {
    for (const id of ['front-suspension', 'steering-rack', 'brake-lines'] as const) {
      expect(staysClear(id, 'front-brakes'), id).toBe(false);
      expect(staysClear(id, 'rear-brakes'), id).toBe(false);
    }
  });

  it('show both ends of the lines and of the parking brake cable', () => {
    expect(staysClear('front-brakes', 'brake-lines')).toBe(true);
    expect(staysClear('parking-brake', 'rear-brakes')).toBe(true);
    expect(staysClear('rear-brakes', 'parking-brake')).toBe(true);
    expect(staysClear('front-brakes', 'parking-brake')).toBe(false);
  });
});

describe('cabin parts in the cutaway', () => {
  it('go back to the solid car, because the cutaway opens the engine bay only', () => {
    expect(modeForPart('seats', 'cut')).toBe('solid');
    expect(modeForPart('instrument-cluster', 'cut')).toBe('solid');
  });
});

describe('steering and suspension parts', () => {
  it('show what they are joined to, and hide the crowd around them', () => {
    expect(staysClear('steering-column', 'steering-rack')).toBe(true);
    expect(staysClear('steering-wheel', 'steering-column')).toBe(true);
    expect(staysClear('front-suspension', 'cross-member')).toBe(true);
    for (const id of ['brake-lines', 'steering-column', 'steering-rack'] as const) {
      expect(staysClear(id, 'stabilizer-bars'), id).toBe(false);
      expect(staysClear(id, 'wheel-hubs'), id).toBe(false);
      expect(staysClear(id, 'front-suspension'), id).toBe(false);
    }
  });
});

describe('air conditioning and electrical parts', () => {
  it('need X-ray, because dashboard and bumper hide them', () => {
    for (const id of ['climate-box', 'blower', 'cabin-filter', 'cabin-fuses'] as const) {
      expect(modeForPart(id, 'solid'), id).toBe('xray');
      expect(modeForPart(id, 'cut'), id).toBe('xray');
    }
    expect(modeForPart('condenser', 'solid')).toBe('xray');
    expect(modeForPart('engine-fuses', 'solid')).toBe('solid');
  });

  it('show the whole loop of the refrigerant together', () => {
    for (const id of ['condenser', 'ac-lines', 'climate-box'] as const) {
      expect(staysClear(id, 'ac-compressor'), id).toBe(true);
    }
  });

  it('show both ends of the thick cables', () => {
    for (const id of ['battery', 'starter', 'alternator', 'engine-fuses'] as const) {
      expect(staysClear(id, 'main-cables'), id).toBe(true);
    }
  });
});
