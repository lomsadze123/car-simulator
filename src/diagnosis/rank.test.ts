import { describe, expect, it } from 'vitest';
import { CAUSES, CHECKS, RULES, SYMPTOMS, type CheckId, type SymptomId } from '../data/diagnosis';
import { FAULTS } from '../data/faults';
import { FAULT_IDS } from '../sim/faults';
import { MY_CASE } from '../data/myCar';
import { nextChecks, rank, type Evidence } from './rank';

const evidence = (symptoms: SymptomId[], results: Evidence['results'] = {}): Evidence => ({
  symptoms,
  results,
});
const mine = (results: Evidence['results'] = {}) => evidence([...MY_CASE.symptoms], results);
const levelOf = (e: Evidence, cause: string) => rank(e).find((r) => r.cause === cause)?.level;
const P0421_CAUSES = ['exhaust-leak', 'rear-o2-bad', 'misfire', 'catalyst-worn'];

describe('the case this site was built for: P0421 with shudder at low speed', () => {
  it('puts CVT pressure control first, and calls only that likely', () => {
    const ranked = rank(mine());
    expect(ranked[0]).toMatchObject({ cause: 'cvt-pressure', level: 'likely' });
    expect(ranked.filter((r) => r.level === 'likely')).toHaveLength(1);
  });

  it('mentions both CVT recalls as possible', () => {
    expect(levelOf(mine(), 'range-switch')).toBe('possible');
    expect(levelOf(mine(), 'cvt-fluid-low')).toBe('possible');
  });

  it('starts with the free VIN lookup', () => {
    expect(nextChecks(mine())[0]).toBe('vin-lookup');
  });

  it('puts the catalyst below every cheaper cause of P0421', () => {
    const order = rank(mine())
      .map((r) => r.cause)
      .filter((cause) => P0421_CAUSES.includes(cause));
    expect(order.at(-1)).toBe('catalyst-worn');
    expect(order).toHaveLength(4);
  });

  it('calls the catalyst likely only after leak, sensor and misfire are ruled out', () => {
    const results: Evidence['results'] = {};
    const steps = [
      ['misfire-count', 'none'],
      ['exhaust-test', 'tight'],
      ['o2-test', 'good'],
    ] as const;
    for (const [check, outcome] of steps) {
      expect(levelOf(mine(results), 'catalyst-worn')).toBe('possible');
      results[check] = outcome;
    }
    expect(levelOf(mine(results), 'catalyst-worn')).toBe('likely');
    expect(levelOf(mine(results), 'exhaust-leak')).toBe('ruled out');
  });
});

describe('brakes', () => {
  it('a rusty rear brake can also explain a heavy pull, so it is on the list of this car', () => {
    expect(levelOf(mine(), 'caliper-stuck')).toBe('possible');
    expect(nextChecks(mine())).toContain('wheel-heat');
    expect(levelOf(mine({ 'wheel-heat': 'even' }), 'caliper-stuck')).toBe('ruled out');
  });

  it('warn at once when it is not safe to drive', () => {
    for (const id of ['light-brake', 'pedal-soft', 'pedal-hard'] as const) {
      expect(SYMPTOMS.find((symptom) => symptom.id === id)?.alert, id).toMatch(/do not drive/i);
    }
    expect(CAUSES['brake-leak'].urgency).toBe('stop');
  });

  it('name the recall for both faults of the rear caliper', () => {
    expect(CAUSES['caliper-stuck'].source).toBe('recallCaliper');
    expect(CAUSES['park-adjuster'].source).toBe('recallCaliper');
    expect(CHECKS['vin-lookup'].how).toContain('SR-18-002');
  });
});

describe('steering and suspension', () => {
  it('a worn axle joint can also explain the shudder, so it is on the list of this car', () => {
    expect(levelOf(mine(), 'cv-joint-worn')).toBe('possible');
    expect(nextChecks(mine())).toContain('lock-circle');
    expect(rank(mine())[0]?.cause).toBe('cvt-pressure');
  });

  it('warn at once when a wheel could be loose', () => {
    for (const id of ['steer-loose', 'pull-braking'] as const) {
      expect(SYMPTOMS.find((symptom) => symptom.id === id)?.alert, id).toMatch(/do not drive/i);
    }
    expect(CAUSES['tie-rod-worn'].urgency).toBe('stop');
    expect(CAUSES['cross-member-rust'].urgency).toBe('stop');
  });

  it('do not call rust likely just because the car pulls while braking', () => {
    expect(levelOf(evidence(['pull-braking']), 'cross-member-rust')).toBe('possible');
  });

  it('name both recalls for the rusty cross member', () => {
    expect(CAUSES['cross-member-rust'].source).toBe('recallCrossMember');
    expect(CHECKS['vin-lookup'].how).toContain('SR-20-003');
    expect(CHECKS['vin-lookup'].how).toContain('SR-21-001');
  });
});

describe('air conditioning and electrical parts', () => {
  it('can feel like small jumps, so the owner can test it for free, but it is no first suspect', () => {
    for (const cause of ['ac-low', 'fuel-pump-weak']) {
      expect(levelOf(mine(), cause), cause).toBe('possible');
    }
    expect(nextChecks(mine())).toContain('ac-off');
    expect(rank(mine())[0]?.cause).toBe('cvt-pressure');
    expect(levelOf(mine({ 'ac-off': 'same' }), 'ac-low')).toBe('less likely');
  });

  it('asks for the drive without A/C only when there is a jolt to feel', () => {
    expect(nextChecks(evidence(['ac-warm']))).not.toContain('ac-off');
    expect(nextChecks(evidence(['ac-warm', 'jumps']))).toContain('ac-off');
  });

  it('a jolt that goes away with the A/C off speaks for the A/C', () => {
    const reasons = rank(mine({ 'ac-off': 'gone' })).find((r) => r.cause === 'ac-low')!.reasons;
    expect(reasons.filter((r) => r.speaksFor).length).toBeGreaterThan(1);
  });

  it('blames the cable, not the starter, when the clamps are full of powder', () => {
    const e = evidence(['click-no-start'], { 'battery-test': 'good', 'ground-look': 'powder' });
    expect(rank(e)[0]?.cause).toBe('ground-bad');
  });

  it('never tells the owner to open the refrigerant', () => {
    expect(CAUSES['ac-low'].advice).toMatch(/never|only a workshop/i);
    expect(CHECKS['ac-service'].cost).toBe('workshop');
  });
});

describe('rank', () => {
  it('says nothing without symptoms', () => {
    expect(rank(evidence([]))).toEqual([]);
    expect(nextChecks(evidence([]))).toEqual([]);
  });

  it('puts a found cause first, and what was ruled out last', () => {
    const ranked = rank(mine({ 'exhaust-test': 'leak', 'misfire-count': 'none' }));
    expect(ranked[0]).toMatchObject({ cause: 'exhaust-leak', level: 'found' });
    expect(ranked.at(-1)).toMatchObject({ cause: 'misfire', level: 'ruled out' });
  });

  it('gives a reason for every rank', () => {
    for (const { reasons, cause } of rank(mine({ 'idle-compare': 'gone-in-n' }))) {
      expect(reasons.length, cause).toBeGreaterThan(0);
      for (const { text } of reasons) expect(text.length).toBeGreaterThan(10);
    }
  });

  it('believes a worn mount when the shaking stops in N', () => {
    expect(levelOf(mine({ 'idle-compare': 'gone-in-n' }), 'mount-worn')).toBe('likely');
    expect(levelOf(mine({ 'idle-compare': 'none' }), 'mount-worn')).toBe('less likely');
  });

  it.each([
    ['slow-warm', 'thermostat-open'],
    ['overheating', 'thermostat-closed'],
    ['slow-crank', 'battery-weak'],
    ['light-oil', 'oil-low'],
    ['P0300', 'misfire'],
    ['brake-pulse', 'disc-warped'],
    ['brake-squeal', 'pads-worn'],
    ['wheel-hot', 'caliper-stuck'],
    ['park-weak', 'park-adjuster'],
    ['pedal-hard', 'booster-leak'],
    ['pedal-soft', 'brake-leak'],
    ['light-brake', 'brake-leak'],
    ['steer-heavy', 'eps-dead'],
    ['light-steering', 'eps-dead'],
    ['steer-loose', 'tie-rod-worn'],
    ['bouncing', 'shocks-worn'],
    ['clunk-bumps', 'stabilizer-link'],
    ['hum-speed', 'wheel-bearing'],
    ['shake-speed', 'wheel-unbalanced'],
    ['light-tire', 'tire-low'],
    ['click-turning', 'cv-joint-worn'],
    ['ac-warm', 'ac-low'],
    ['ac-clicks', 'ac-low'],
    ['ac-traffic', 'condenser-blocked'],
    ['no-air', 'blower-dead'],
    ['weak-air', 'cabin-filter'],
    ['always-hot', 'mix-door'],
    ['no-start', 'pump-fuse'],
    ['lights-dim', 'ground-bad'],
    ['dead-morning', 'battery-drain'],
    ['headlight-dark', 'headlight-out'],
  ] as const)('%s leads to %s', (symptom, cause) => {
    const first = rank(evidence([symptom]))
      .filter((r) => r.level === 'likely')
      .map((r) => r.cause);
    expect(first).toContain(cause);
  });
});

describe('nextChecks', () => {
  it('goes from free to expensive', () => {
    const price = { free: 0, tool: 1, workshop: 2 };
    const costs = nextChecks(mine()).map((id) => price[CHECKS[id].cost]);
    expect(costs).toEqual([...costs].sort((a, b) => a - b));
  });

  it('leaves out what is done and what can no longer change anything', () => {
    const left = nextChecks(mine({ 'vin-lookup': 'none', 'misfire-count': 'none' }));
    expect(left).not.toContain('vin-lookup');
    expect(left).not.toContain('misfire-count');
    expect(left).not.toContain('battery-test');
  });
});

describe('the knowledge itself', () => {
  it('can explain every symptom', () => {
    for (const { id } of SYMPTOMS) expect(rank(evidence([id])), id).not.toEqual([]);
  });

  it('can settle every cause with at least one check', () => {
    const settled = new Set(
      Object.values(CHECKS)
        .flatMap((check) =>
          check.outcomes.flatMap((o) => o.effects.filter((e) => e.effect === 'found')),
        )
        .map((e) => e.cause),
    );
    for (const id of Object.keys(CAUSES)) expect(settled, id).toContain(id);
  });

  it('can play every cause on the car', () => {
    for (const [id, cause] of Object.entries(CAUSES)) {
      expect(cause.fault, id).toBeDefined();
      expect(FAULTS[cause.fault!].part, id).toBe(cause.part);
    }
  });

  it('covers every fault the simulation can play', () => {
    const played = Object.values(CAUSES).map((cause) => cause.fault);
    for (const id of FAULT_IDS) expect(played, id).toContain(id);
  });

  it('has no rule twice', () => {
    const keys = RULES.map(([symptom, cause]) => `${symptom} ${cause}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('has unique outcome names within a check', () => {
    for (const id of Object.keys(CHECKS) as CheckId[]) {
      const ids = CHECKS[id].outcomes.map((o) => o.id);
      expect(new Set(ids).size, id).toBe(ids.length);
    }
  });
});
