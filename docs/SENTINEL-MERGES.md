# Sentinel merges (owner approved 2026-11-30)

Goal: a frightened person should never have to choose between two buttons that do nearly the same
thing. We merge only what truly duplicates. Features with their own purpose stay separate:
Fake call, Safety zones, Security desks, Safe trips, Panic PIN, First aid, Huud Watch.

Rules for every merge
- Old links keep working (redirect to the new place). Push notifications already sent keep opening.
- No data is thrown away. Server models stay; merges happen in one new endpoint or in the screens.
- 112 is the only number shown. No ALL-CAPS labels. Plain words.
- Each merge ships on its own, is tested live, then the next starts.

## 1. One "I'm OK" button

Today: three ways to say you're fine. Wellness check-in ("Check in"), trip check-in, and the
"Safe" live status. People miss one because they pressed another.

New: `POST /safety/im-ok` does all that applies, in one tap:
- an active check-in schedule → checked in (escalation cleared, guardians told "all good")
- an active or escalated trip → trip check-in (timer reset)
- live status → "Safe", unless a trip is running (then it stays "On a trip")
- reply says what it covered: `{ checkIn, trip, status }`

It never ends an SOS. Ending an SOS keeps its own button (and the Panic PIN rules).

App: one `ImOkButton` used on the Sentinel home (shown big when something is due), the trip panel,
the check-ins panel and the status panel. The toast says what was covered, for example
"Done. Check-in and trip timer reset, your people see you're safe."

## 2. "My people" (guardians + circle)

Today: two lists, two invite flows, and an explainer to tell them apart.

New: one list, "My people". Each person has two clear switches:
- "Gets my SOS alerts" (guardian: SOS, exact location in emergencies, missed check-ins)
- "Sees my status" (circle: safe / on the move only, never location)

A guardian also sees status, so turning on SOS alerts turns on status too. Turning a switch on
sends the same invite as today (they must accept); turning it off removes them. Requests to you
(guardian and circle) sit in one "Asking you" box at the top. The models stay separate on the
server; the list joins them by person.

## 3. One door: "Is this happening to you or someone else?"

Today: SOS (for you) and Report emergency (logs an emergency) look alike.

New: the Sentinel home has the SOS hold button and, right under it, "Someone else needs help".
- You → SOS as today. After it starts you can add what kind (medical, fire, robbery, accident).
- Someone else → a short witness screen: what is it (fire, medical, crash, robbery, kidnapping,
  flood, other), where (your location, editable), call 112 button, first-aid lesson for that
  kind, and "Tell neighbours now" (on by default for fire, flood, robbery, kidnapping).
  It records the emergency (same server record as Report emergency) and, if chosen, posts a
  "Happening now" alert (section 4).

`/safety/emergency` opens the witness screen; your past reports stay visible there.

## 4. "Tell neighbours" (community alert + incident report + watch alert)

Today: three composers that all tell the area something.

New: one composer with two choices:
- "Happening now": short-lived alert (today's community emergency post; expires in 6-24 h).
- "Report it": a lasting record people can confirm and update (today's incident report).
Huud Watch members on duty get every "Happening now" in their community as a watch alert
(server: the emergency fan-out also calls the watch broadcast). Watch members still have
"Alert the watch only" for watch business (patrol, meeting point).

Lists: one Alerts screen (section 7) shows both, "Happening now" first.

## 5. Emergency tracking moves into SOS

Today: "Emergency tracking" is a separate tool with its own start button.

New: inside an active SOS, a switch "Keep tracking me" (on by default for kidnapping or robbery).
It starts the same tracking session; guardians open the same watch page. Safe trips stays separate
(it is about arriving, not about an emergency). The old tool address opens SOS.

## 6. Silent SOS and Practice

Today: the silent hold on the SOS tab and the Panic PIN are explained in different places;
three practice modes live on three screens.

New: one "Silent SOS" card explains both ways (hold the SOS tab, or enter your Panic PIN when
forced to unlock). One "Practice" screen holds the SOS drill, the guardian drill and the Panic
PIN practice. Nothing real is sent from Practice.

## 7. One Sentinel home and one Alerts screen

Today: `/sentinel`, `/alert`, `/safety/sentinel`, `/safety/manage`, and the SOS Circle tab all
partly overview the same things.

New:
- Sentinel home (`/sentinel`): area mood, SOS + "Someone else needs help", I'm OK when due,
  My people, Safe trip, tools.
- Alerts (`/alert`): alerts for you (guardian SOS, watch alerts, missed check-ins of people you
  guard), then nearby "Happening now", then nearby reports.
- `/safety/manage` becomes My people (+ check-in schedule); `/safety/sentinel` becomes
  "What Sentinel watches" settings; the SOS page loses its Circle tab (moved to Alerts).

Build order: 1, 2, 3+4 together, 5, 6, 7.
