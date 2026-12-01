# Ride Shield (owner approved 2026-11-30)

Protects you in any car: Uber, Bolt, inDrive, taxi, keke, okada, danfo or a friend's car. We are not a
ride company. We borrow how the ride apps keep riders safe (never their names or looks) and add what
Nigeria needs: a check against "one chance" fake cars, and road conditions before you move.

Ride Shield sits on Safe trips. A ride is a Safe trip with car details.

## Found while reading the code (2026-11-30)

- The app never sends a planned route, so the server's off-route check never runs.
- When it does run, the off-route alert fires on every location ping (spam), with no "Are you OK?" step.
- Nothing notices a car that stops for a long time in the wrong place.

## Part 1: Getting in a car (no outside service needed)

On Start a safe trip, "I'm getting in a car" opens car details:
- kind of ride: ride app, taxi, keke, okada, bus, friend's car
- plate number shown in the ride app (for ride apps), colour and model, driver's first name (optional)
- a photo of the car with its plate (optional, strongly suggested)

**Is this the right car?** Before you get in, type the plate you see on the car. If it doesn't match
the booked plate, a red warning appears: "Don't get in. This is not the car you booked." You can still
go on (your choice), and the mismatch is saved on the trip so guardians see it.

Plates are compared loosely: case, spaces and dashes are ignored, and common misreads
(0/O, 1/I, 5/S, 8/B) count as the same.

Guardians get the car details when the trip starts, on the trip watch page, and inside any SOS
started during the trip.

## Part 2: Ride check (no outside service needed)

While a ride is running, the server watches the location pings:
- **Long stop**: the car hasn't moved more than 50 m for 4 minutes, and you are not within
  300 m of your destination.
- **Off route**: more than 600 m from the planned route (when a route exists), for 2 pings in a row.
  Alerts fire once per episode, not on every ping.

Either one asks you quietly: "Are you OK?" (push + in-app, no sound if you chose a silent ride).
- "I'm OK" (the one I'm OK button) clears it.
- No answer in 2 minutes → a silent SOS with the car details, photo and the trail.

## Part 3: Share my ride (no outside service needed)

A private link for family who don't have the app. It shows the car details, live position and
arrival status, and stops working when the trip ends (or when you turn it off). The link is a long
random code; the page never shows your name beyond your first name.

## Part 4: Speed warning (no outside service needed)

From GPS speed between pings. Two pings in a row at 120 km/h or more: "Your driver is going very
fast" (to the rider only, at most every 10 minutes). One tap tells your guardians, with the car.

Changed while building (2026-11-30): the report stays private (on the trip and to guardians). A public
report naming a plate is the same legal risk as plate history, so it waits for the lawyer's review.

## Part 5: Before you go (needs a routing service with traffic)

Before you move, see your route with traffic colours, the time it will take, and what is on the road:
crashes, flooding, go-slow, checkpoints, robbery reports, protests (from neighbours' reports and
Road Watch). A leave-by reminder, and at night a safer-route option.

Traffic data, cheapest first: a free tier from a traffic provider (TomTom, HERE or Mapbox), plus our
own anonymous trip speeds later. Google routes later (paid). This part needs the owner to pick and
create the free account.

Built 2026-12-01 with TomTom (owner's choice). Spending rules (owner: minimise credit for all users per month):
only on request, once at ride start, and adaptive in-trip checks (10 → 20 → 30 min, rides only, moving, more
than 10 min left); shared answers by ~500 m cells and 10-minute windows; one call gives delay, slow stretches
and one alternative; monthly 45,000 and daily 2,000 budgets (in-trip slows at 70%, stops at 90%, free estimate
at 100%); 10 checks per person a day; 12 per trip; owner emailed at 80%. Neighbours' reports ahead are free.

## Part 6: Road Watch

Travellers confirm or clear highway hazards ("still there?" yes / no). Shown on Before you go.

## Not built until legal review

Plate history ("reported by N travellers"): never an accusation, moderated. A lawyer must review it
first.

## Limits

Watching a ride after the phone is locked works properly only in the native apps (built later). The
web app watches while it is open. The server-side checks (long stop, no answer) still work from the
last pings the phone sent.

Build order: 1, 2, 3, 4, then 5 and 6 once the traffic account exists.
