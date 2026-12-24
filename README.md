# Outlander Sport in 3D

An interactive 3D model of a 2015 Mitsubishi Outlander Sport 2.0 FWD CVT: what each part does, how
it works, and where to look when something is wrong. The full design and phases are in
[docs/design.md](docs/design.md).

## Run

```sh
npm install
npm run dev      # open the address it prints
npm run check    # formatting, types, lint, tests, build
```

## Layout

- `src/data`: parts, specs and sources. Plain TypeScript, no React or Three.js (ESLint checks it).
- `src/sim`: the simulated car: engine, heat, CVT, exhaust and faults. Plain TypeScript, fixed time
  step of 1/200 s. `params.ts` holds the tuning numbers.
- `src/diagnosis`: ranks causes from symptoms and check results, and reads and writes the saved case.
  Plain TypeScript.
- `src/service`: the service log, and when each job is due. Plain TypeScript.
- `src/store`: what is selected and shown, and the loop that runs the simulation.
- `src/scene`: the 3D car. `engine/`, `cvt/`, `chassis/`, `body/` and `cabin/` hold the parts, and
  `space.ts` the room each one takes. In `body/`, `surface.ts` has the curves of the car and
  `panels.ts` cuts the panels out of them.
  `engine/` holds the detailed engine: `layout.ts` has every position, `shapes.ts` builds the shapes,
  `MovingParts.tsx` turns them.
  `cvt/` does the same for the transmission.
  `service/` keeps the tags for due work next to their parts.
  `flows/` shows what moves through the car: `lanes.ts` has the paths, `Flows.tsx` draws the markers.
- `src/ui`: the panels around it.

The view modes are Solid, X-ray, Exploded and Cutaway. Slow motion changes only the visible movement:
gauges, temperatures and the simulation always keep real time.

Flows (air, fuel, exhaust, coolant, oil, power) are shown in X-ray. Their markers show direction and
more or less flow, not the real speed.

A fault changes an input of the simulation, and the symptoms follow from that. To add one: its id in
`src/sim/faults.ts`, its effect in the simulation, its text and demo drive in `src/data/faults.ts`,
and a test in `src/sim/demo.test.ts` that compares the demo with a healthy car.

**Find a problem** and **My car** use the same rules, all in `src/data/diagnosis.ts`: symptoms, causes,
checks, and `RULES`, which links a symptom to a cause with a weight and a reason. Weights only decide
between likely, possible and less likely. They are judgement, not measured odds, so the page never
shows a percentage. To add a cause: its id and text, at least one rule, and a check that can confirm it.
The tests fail if something is missing.

**Service** keeps a log of work and says what comes next. The jobs are in `src/data/service.ts`. They
have no intervals on purpose: no official schedule for this car was found, and websites disagree. Copy
the intervals from the maintenance booklet. While the tab is open, tags on the car show what is due
(within 500 miles or 30 days counts as "due soon").

**My car** and **Service** are saved in the browser under `outlander-sport-3d/my-car`. Use "Save as file"
to keep a copy or move it to another browser. `src/data/myCar.ts` has the symptoms it starts with.

In windows up to 60rem wide the car stays on top and everything else is in tabs. That width is in
`styles.css` and `useNarrow.ts`. When nothing on the car moves, the scene draws one picture per second
instead of 60 (`useAwake.ts`), so anything new that moves with the engine off must wake it.

Car coordinates are in metres: +x forward, +y up, +z to the car's right.

The simulation explains how things work. It is tuned to behave believably and is not a measurement
of a real car. Every spec has a source. Values marked "Approximate" still need confirming for this car.
Personal photos and papers go in `reference/`, which Git ignores.
