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
- [ ] Underside: fuel tank and exhaust path are simplified estimates.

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

## CVT hoses, selector switch and new faults

The cooler, its four hoses and the 6 clamps follow the drawing in Mitsubishi's recall bulletin
SR-16-005. The place and shape of the selector switch are an estimate.

- [ ] Does your car have a second CVT cooler, a flat metal one at the front left behind the bumper? The
      model does not show it. A dealer can tell from the recall check (10 clamps with it, 6 without).
- [ ] Try **Selector switch loses its signal**. Is this what your "hard acceleration" feels like: soft
      for a moment, then a pull?
- [ ] Try **Converter clutch shudders** and compare it with **Slow CVT pressure control**. Which one is
      closer to the vibration in your car?
- [ ] Any fresh spots under the front left of your car after a night on cardboard?

## Brakes

Disc sizes come from parts listings. The places of calipers, booster, ABS unit, pipes and cables are
estimates.

- [ ] Parking brake: a lever between the seats, as in the model? How many clicks does it come up?
- [ ] Does the parking brake hold your car on a gentle, empty slope in N, with your foot ready on the
      brake? The healthy model holds on the steepest road it offers, 20%.
- [ ] After a normal drive with little braking, is one rear wheel clearly hotter than the other? Hold
      your hand near the wheel, do not touch the disc.
- [ ] Where do the calipers sit? The model has them behind the axle at the front and ahead of it at the
      rear.
- [ ] Does the steering wheel or the pedal shake when you brake from high speed?
- [ ] When was the brake fluid last changed?

## Steering and suspension

Struts at the front and a multi-link rear come from Mitsubishi's press kit, and the front cross member
follows the drawing in a Mitsubishi bulletin. All other places are estimates. So are the stiffness of
springs and shock absorbers, and the 1.6 turns of the steering wheel to each side.

- [ ] Count the turns of your steering wheel from straight ahead to full lock. The model has 1.6.
- [ ] Try **Worn axle joint** and compare it with **Slow CVT pressure control**. Both shake while the
      car pulls. In your car, does the shaking stop at once when you lift off?
- [ ] On an empty parking lot, drive slow circles at full lock, left and right. Any clicking?
- [ ] Does the steering wheel shake at one speed only, for example around 60 mph?
- [ ] Does the car drift to one side on a flat, straight road?
- [ ] A click or creak from the steering wheel itself while you turn it? Mitsubishi has a bulletin for
      2014 and 2015 cars (TSB-16-37-001). The cause is a dry spring behind the wheel, and a dealer
      greases it. The model does not show this one.
- [ ] Tires: are all four the same size and brand, and when were they last balanced?
- [ ] The steering motor bulletin (TSB-14-37-003) names 2011 to 2014 cars, not 2015. The motor place in
      the model follows it. A dealer can say if your car has the same part.
- [ ] Turning circle: the published number is 34.8 ft (10.6 m). The model makes 10.2 m.

## A/C and electrical

Fuse numbers come from fuse lists on the web, not from Mitsubishi. All places are estimates, except that
the cabin fan sits below the glove box. Pressures and temperatures are typical for this kind of A/C.

- [ ] Read the A/C label under the hood: which refrigerant, and how many grams? No reliable number was
      found, so the site does not show one.
- [ ] Two fans behind the radiator, or one? The model has two, because the fuse list names both.
- [ ] Compare the lid of the fuse box under the hood with the site: 23 fuel pump, 7 A/C compressor,
      18 and 19 low beams, 28 and 29 fans. Is 18 the left headlight?
- [ ] Where is the engine computer? The model has it between battery and air filter box.
- [ ] Try **Too little refrigerant**. The clutch clicks on and off, and each time the engine gets a small
      jolt. Does it feel like the small jumps of your car?
- [ ] For your case: drive the same road once with the A/C on and once off, with the front defroster off
      too. If the jolts stay, the A/C is not the reason. Answer it in **My car**.
- [ ] Does the A/C get cold while you stand in traffic?
- [ ] When was the cabin air filter last changed?
- [ ] The cabin fan recall (SR-15-003) is only for 2011 cars, not for yours.

## Engine sound

All sound is calculated, not recorded from a car. Claude measured it, but cannot listen to it, so your ears
are the real test. Headphones or good speakers play the low notes that a laptop cannot.

- [ ] Sit in your car at warm idle, then press **Sound** in the cabin view. Is the character similar? What is
      too loud or missing?
- [ ] Try **Misfire in cylinder 2**, then your car at idle. Is its beat even?
- [ ] Try **Slow CVT pressure control** and **Worn engine mount** in the cabin view. Is one of them like the
      vibration that you feel?
- [ ] Start your car cold and listen underneath the middle. Any puffing or ticking that goes away when it is
      warm? That would point to an exhaust leak, the cheap reason for P0421. Do this outdoors, in P with the
      parking brake on, and never reach or crawl under the car.

## Useful for every phase

Put these in `reference/` (Git ignores that folder):

- [ ] Photos of the engine bay from the front and from above
- [ ] Photos of each side of the car, the dashboard and the underside
- [ ] Build date from the driver's door sticker
- [ ] Current mileage
- [ ] Maintenance pages of the owner's manual. The 2015 booklet has two plans: Schedule 1 for hard use
      (short trips, heat, dust, salt) and Schedule 2 for normal use. Which one fits you?

## For the real car

- [ ] Look up your VIN at nhtsa.gov/recalls (free). Look for SR-16-005 (CVT hose clamps, NHTSA 16V-548)
      and SR-16-006 (CVT software, NHTSA 16V-563)
- [ ] In the same lookup, look for SR-18-002 (rear brake calipers, NHTSA 18V-070). It covers cars built
      from 20 July 2012 to 25 November 2015. The repair is free
- [ ] Also look for SR-20-003 (NHTSA 20V-279) and SR-21-001 (NHTSA 21V-144): a front cross member that can
      rust until a lower arm comes off. They only cover cars that were registered at some time in one of
      22 states with road salt, or in Washington D.C. The check and the repair are free. If your car
      ever lived there, ask for this check first
- [ ] Ask a dealer about SC-15-003 (shudder campaign). It is not a recall, so the VIN lookup does not
      show it
- [ ] Scan of the CVT computer. Codes to look for: P0776, P0730, P0741, P084A, P0969, P2719
- [ ] Ask the dealer about the cap of the coolant bottle. Mitsubishi replaced it with one that hangs on a
      strap (part 1375A429)
- [ ] Misfire counters, before anyone replaces the catalytic converter
