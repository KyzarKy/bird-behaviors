# The flight model

`Bird.flyTo()` in [flight.ts](../src/birds/core/bird/flight.ts) is the only flight routine. It steers the bird toward a target each frame, and every quantity it uses comes from the bird's `FlightProfile`.

| Parameter | What it controls |
| --- | --- |
| `cruiseSpeed`, `power` | Top speed, acceleration, and how long the wind-up before takeoff lasts |
| `agility` | Maximum turn rate. Low values fly wide arcs, and roll over more slowly as they turn back |
| `braking` | Deceleration. At 1 the bird stops with no visible slowing; low values need a long approach |
| `hover` | 0 cannot. Near 0.5 holds a few seconds, wobbling, body almost vertical. 1 holds indefinitely and can move backward |
| `flapRate`, `flapDuty`, `cyclePeriod` | The rhythm: how fast the wings beat, and what fraction of each cycle is spent flapping |
| `restPose` | Between flaps the wings are shut (bounding) or held out (gliding) |
| `glide` | How little height is lost with the wings set |
| `endurance`, `ceiling` | When the bird has to come down, and how high it can get |

## Landing and taking off

Before it lands a bird lets its legs down (`Pose.stand`, 0 up to 1 at full length): sooner the longer they are, about a second ahead for a Great Blue Heron, half a second at the least. By 0.3 s before it lands the body is level, not nose down; then it tips up and the neck rises to how the bird stands. On its feet it gives a little and straightens. After takeoff the legs go up again. `FlyingBird.swingLegs` sets this after every script step, so every flight gets it; a flight only says when it will touch down (`comeDown`). It leaves out birds that come down swimming or against bark (`legsUp`), and a catch made with the feet lets the legs down itself (`Pose.feet`).

## Declared where they change

Any class may declare a partial `static flight` table. An instance merges those tables from `Bird` down to its own class, and the most specific value wins.

| | hover | braking | glide | flapDuty | Set mostly by |
| --- | --- | --- | --- | --- | --- |
| Anna's Hummingbird | 1 | 1 | 0.05 | 1 | `Trochilidae` |
| Belted Kingfisher | 0.55 | 0.35 | 0.2 | 0.5, bursts of 2-3 beats | `Alcedinidae` |
| Bald Eagle | 0 | 0.25 | 0.95 | 0.15 | `Accipitridae`, `Haliaeetus` |
| Northern Flicker | 0 | 0.5 | 0.1 | 0.45, wings shut | `Picidae` |
| Chicken | 0 | 0.3 | 0.1 | 1 | `Galliformes`, `Chicken` |

The hummingbird arrives at a flower at full speed and stops. The kingfisher holds its hover for a few seconds, then dives. The flicker's path rises and falls because its wings are shut for more than half of each cycle. None of that is special-cased; it follows from the numbers.

## What is simplified

- The model is kinematic. It steers a velocity; it does not compute lift and drag.
- Wingbeats up to 10 a second are drawn at their real rate. Faster ones are compressed so the hummingbird's 45 is drawn at 20, the fastest a 60 Hz screen shows smoothly (three frames per beat). A chickadee's 25 becomes about 17 and a quail's 14 about 13 (`drawnFlapRate` in `Bird.ts`).
- The values are estimates from natural-history descriptions.
