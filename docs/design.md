# 3D twin of a 2015 Outlander Sport 2.0 FWD CVT

## Context

You want a website that shows your white 2015 Mitsubishi Outlander Sport (2.0 4B11, FWD, CVT) in 3D: outside, cabin, under the hood and underneath. It should show what each part does and how it behaves in each state, and help find what is wrong and where.

The car has real symptoms now, so they are the first diagnosis case:
- steady check engine light, code **P0421**
- harsh acceleration and slight vibration in the cabin at low speed and low rpm
- rare small jumps from the gearbox

**Success:** you can start the virtual car, watch the engine and CVT work, break a part and see the effect, and follow your own symptoms to a ranked list of checks.

**Your choices:** all 3D built in code; engine + CVT deep first; problem finder, break-it mode, flow view and maintenance log all in version 1.

**Not in version 1:** detailed brakes, suspension, steering and A/C; live OBD data; engine sound; accounts or a server.

**Would count as failure:** pretty but wrong mechanics, guesses shown as facts, or telling you to replace an expensive part without a test.

## Approaches considered

| Way | Trade-off |
|---|---|
| **Engine + CVT deep first (you picked)** | Real understanding where your symptoms are; other areas basic at first |
| Whole car, shallow first | Everything clickable early, but little "how it works" |
| Problem finder first | Fastest answers, but mostly text |

## What research found about your symptoms

**CVT: strong match with Mitsubishi's own bulletins**
- SC-15-003REV: 2015 Outlander Sport 2.0 with CVT-8, built 25 Jun 2014 to 14 Sep 2015, may **shudder at 10–40 mph** or flare in rpm at higher speed. Suspected cause: CVT hydraulic pressure control software. Continued driving can damage the belt.
- SR-16-006 (safety recall) reprograms the CVT-ECU. TSB-20-23-001 (Mar 2024) requires checking that recall first, then a recorded test drive. A new transmission needs Mitsubishi Techline approval.
- Related CVT codes: P0776, P0730, P0741, P084A, P0969, P2719. A basic OBD reader may not read the CVT-ECU.

**P0421: probably a separate problem**
- It means warm-up catalyst efficiency is low. Check first for an exhaust leak, the downstream O2 sensor, and misfire or fuel-trim faults. Replace the catalyst last.
- Possible link: a **misfire** can cause both vibration and catalyst damage, so read misfire counters early.

**Do now, without waiting for the site:** ask a dealer to check the VIN for SR-16-006 and SC-15-003, and have the CVT-ECU scanned. Don't approve a new CVT or catalyst before those checks.

## What you will see

```
┌ Outside | Under hood | Cabin | Underneath ──── Solid · X-ray · Explode · Cut ┐
│ SYSTEMS      │                                        │ CVT belt              │
│ ▸ Engine     │                                        │ What it does          │
│ ▸ CVT        │            3D car                      │ Now: 2.1:1, no slip   │
│ ▸ Cooling    │       (click any part)                 │ How it fails          │
│ ▸ Fuel / air │                                        │ How to check          │
│ ▸ Exhaust    │                                        │ [Break it]            │
├──────────────┴────────────────────────────────────────┴───────────────────────┤
│ [START] P R N D │ gas ▬▬○── brake ○──── │ outside −10°C │ slow-mo 1/20 │ rpm │
└ Flows: air fuel exhaust coolant oil power │ Find a problem │ My car │ Service ┘
```

## Design

**Stack:** Vite, React, TypeScript (strict), Three.js via React Three Fiber + drei, Zustand, Vitest, npm. Static site, no backend; your data stays in browser storage with JSON export/import. Three.js on WebGL fits best: huge ecosystem and direct per-part control from React.

**One simulation drives everything.** Pure TypeScript, no React or Three.js, fixed time step:

- **Engine:** off → ignition → cranking → cold idle → warm idle → load. Crank, rods, pistons, half-speed cams, MIVEC phase, valves, spark. Rpm comes from torque balance.
- **Heat:** coolant, oil and catalyst warm up from the outside temperature; thermostat and fan react.
- **CVT:** torque converter with lock-up, forward/reverse planetary set, two variable pulleys, belt, hydraulic pressure, final drive. Belt length stays constant while the ratio changes.
- **Exhaust:** upstream and downstream O2 signals and a simplified P0421 monitor.
- **Slow motion** applies only to moving parts; temperature and rpm keep real time. Without it, fast rotation looks frozen or backwards on a 60 Hz screen.

**Faults are changes to simulation inputs**, not scripted animations. Version 1: worn catalyst, exhaust leak, bad downstream O2 sensor, misfire, slow CVT pressure control, slipping belt, worn engine mount, thermostat stuck open or closed, weak battery.

**Problem finder:** plain data rules. Symptoms, codes and answers give each cause a rank of *likely / possible / less likely* with the reason. No fake percentages. Checks run cheapest first; each cause shows urgency, its source, and a button that plays the fault on the model.

**Honest data:** every spec stores a source and a confidence level (`bulletin`, `published`, `approximate`), shown in the part panel. Still to confirm: body dimensions, engine-bay layout, CVT ratios, thermostat temperature, service intervals. Unconfirmed values are marked approximate; service intervals stay blank until taken from your owner's manual.

**Body:** built from side, top and cross-section curves, with separate doors, hood, tailgate, glass and wheels, in white clear-coat paint. Recognizable but stylized. This is the biggest visual risk, so it gets its own review.

## Main files

```
src/sim/          engine.ts thermal.ts cvt.ts exhaust.ts faults.ts step.ts (+ *.test.ts)
src/data/         specs.ts parts.ts faults.ts diagnosis.ts sources.ts myCar.ts
src/diagnosis/    rank.ts (+ test)
src/scene/        CarScene.tsx  body/  engine/  cvt/  cabin/  underbody/  flows/  viewModes.ts
src/ui/           DriveBar.tsx PartPanel.tsx SystemList.tsx ProblemFinder.tsx ServiceLog.tsx
src/store/        useCar.ts
docs/design.md    this design, kept with the project
```

`src/sim`, `src/data` and `src/diagnosis` never import React or Three.js; ESLint enforces it, as in `shift-light`.

**Reuse:** formatting, ESLint and Vitest setup from `../shift-light`. For live data later, `src/core/transport.ts` and `src/core/elm327.ts` there are already free of React Native, so a browser transport can plug in. Nothing in `shift-light` gets changed.

## Phases

Same rules as `shift-light`: one phase at a time, stop for your review after each, **no commits unless you ask**.

1. **Setup and viewer:** project, camera presets, part selection, simple block car, system list, part panel.
2. **Simulation core:** engine, heat, CVT and exhaust with tests; drive bar and live gauges.
3. **Engine in 3D:** block, crank, pistons, valves, chain, intake, exhaust, cooling, accessories, mounts; X-ray, explode, cut; slow motion (moved here from phase 2, because nothing visible turned yet).
4. **CVT in 3D:** converter, pulleys, belt, planetary set, differential, axles.
5. **Body, cabin, underbody:** white shell, opening panels, basic cabin with working cluster, basic brakes and suspension. *Review the body look here.*
6. **Flows and break-it mode.**
7. **Problem finder and "My car":** your P0421 + CVT case preloaded, with checks to tick off.
8. **Service log and finish:** due parts marked on the car, phone layout, performance.

**Later, in this order:** live OBD-II, brakes/suspension/steering in depth, engine sound, electrical and A/C.

## Helpful from you (optional)

Put these in `reference/` before phase 3: photos of the engine bay, each side of the car, dashboard and underside; build date from the door sticker; mileage; the maintenance pages of the owner's manual. I'll hide the plate and VIN in anything shown on the site.

## Verification

- **Every phase:** format, typecheck, lint, tests, production build; then run the site in Chrome, check the console for errors and look at screenshots of each view.
- **Mechanics tests:** cams turn at half crank speed; 86 mm stroke matches piston travel; belt length constant at every ratio; warm-up reaches a stable temperature; engine stalls or starts when it should.
- **Fault tests:** worn catalyst makes the downstream O2 signal switch and sets P0421; stuck-open thermostat warms slowly; slow CVT pressure control causes slip and shudder at low speed.
- **Diagnosis tests:** your symptoms rank CVT pressure control as likely for the shudder, and list exhaust leak and O2 sensor checks before catalyst replacement for P0421.
- **Speed:** aim for 60 fps on your Mac with engine, CVT and flows visible.
- **By hand:** cold start at −10 °C → warm idle → drive → brake → stop, then the full "My car" flow.
