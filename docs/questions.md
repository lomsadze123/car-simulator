# Questions to check

Answer whenever you have time: write under each question, or tell Claude. Nothing here blocks the
work, but unanswered layout and numbers stay marked as approximate.

## Phase 1: viewer

- [ ] Do the views and part selection feel right when you turn the car with the mouse?
- [ ] Are the part texts clear, or too simple or too technical?
- [ ] Open the real hood and compare. The model has this layout, which is an estimate:
  - engine on the car's right side, CVT and battery on the left
  - intake at the front, exhaust and catalytic converter at the back
  - air filter box at the front left

## Phase 2: simulation

Compare the virtual car with the real one. Rough numbers are enough.

- [ ] Warm idle speed. The model settles at 700 rpm.
- [ ] Cold idle speed on a winter morning. The model runs about 1,500 rpm at -7 °C.
- [ ] Engine speed at a steady 55 mph (90 km/h). The model shows about 2,200 rpm.
- [ ] At which speed and rpm do you feel the vibration and the small jumps? The slow-pressure fault
      in the model starts to slip at about 17 mph (27 km/h) and 2,600 rpm.
- [ ] Do you start it with a key or a button?
- [ ] Are mph with km/h beside it, and °C, the right units for you?

## Phase 3: engine

- [ ] Compare the engine bay with the model. Is anything on the wrong side or missing? Positions of
      the belt, alternator, starter, hoses and mounts are estimates.
- [ ] Is 10× slower the right speed to start with, or is 50× easier to follow?
- [ ] Are the four stroke colours easy to tell apart on your screen?

## Phase 4: CVT

- [ ] Drive from 0 to 40 mph with **CVT belt and pulleys** selected. Is it clear why the ratio
      changes?
- [ ] Do the piece colours and their list in the panel help, or is it too much?
- [ ] For a workshop, if you ever ask one: how the forward and reverse gears are connected is an
      estimate here. The final drive teeth (25, 54/23, 68) come from a parts listing.

## Phase 5: body, cabin, underside

The body is shaped after photos of the 2013 Outlander Sport and the later ASX, with the published
2015 size. Compare it with your car:

- [ ] Does it look like your car from the front, the side and the back? What looks most wrong?
- [ ] Wheels: how many spokes, and which size is on the tire (for example 225/55R18)?
- [ ] Does yours have roof rails, a glass roof or a camera at the back? The model has none.
- [ ] Is the fuel door on the left (driver) side?
- [ ] Is the exhaust tip at the back right?
- [ ] Instruments: which warning lamps and numbers are between the two dials? The model shows gear,
      km/h, outside temperature and coolant bars there. The highest numbers on the dials are guesses.
- [ ] Centre of the dashboard: a screen or a plain radio? Three round climate knobs?
- [ ] Underside: suspension arms, fuel tank and exhaust path are simplified estimates.

## Phase 6: flows and break-it mode

- [ ] Turn on each flow while driving. Which one is hardest to follow?
- [ ] Try **Slow CVT pressure control** and **Slipping CVT belt**. Which is closer to what you feel in
      your car? Does your engine speed jump up when it happens?
- [ ] Try **Misfire in cylinder 2** and **Worn engine mount**. Does your car also shake while it
      stands in D? Does it stop in N?
- [ ] Is anything missing that you want to break?
- [ ] For a workshop, if you ever ask one: the paths of the fuel line, oil channels and coolant inside
      the engine are estimates.

## Phase 7: problem finder and My car

- [ ] What does "hard acceleration" feel like: jerky, heavy and slow, or a pause and then a pull? Each
      one points to a different cause. The model assumes jerky.
- [ ] Do you have a code reader, or can you borrow one? Several useful checks need it.
- [ ] Are the symptoms in **My car** right? Change them there if not.
- [ ] Are the checks clear enough to do without a mechanic?

## Phase 8: service log, phone and speed

- [ ] Intervals from your maintenance booklet, in miles and months: engine oil, CVT fluid, coolant,
      spark plugs, filters, brake fluid, drive belt. Type them into **Service**, or send photos of the
      pages.
- [ ] When were the CVT fluid, the spark plugs and the engine oil last done, and at what mileage?
- [ ] Is any regular job missing from the list?
- [ ] Try the site on your own phone. It was only tested in phone-sized windows on a computer. Does it
      run smoothly? Is anything too small to tap?

## Useful for every phase

Put these in `reference/` (Git ignores that folder):

- [ ] Photos of the engine bay from the front and from above
- [ ] Photos of each side of the car, the dashboard and the underside
- [ ] Build date from the driver's door sticker
- [ ] Current mileage
- [ ] Maintenance pages of the owner's manual

## For the real car

- [ ] Look up your VIN at nhtsa.gov/recalls (free). Look for SR-16-005 (CVT hose clamps, NHTSA 16V-548)
      and SR-16-006 (CVT software, NHTSA 16V-563)
- [ ] Ask a dealer about SC-15-003 (shudder campaign). It is not a recall, so the VIN lookup does not
      show it
- [ ] Scan of the CVT computer. Codes to look for: P0776, P0730, P0741, P084A, P0969, P2719
- [ ] Misfire counters, before anyone replaces the catalytic converter
