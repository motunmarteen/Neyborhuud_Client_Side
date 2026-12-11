# NeyborHuud Rebuild Tracker

The single place to see **what's done and what's next** in the complete rebuild: infrastructure, backend, design and UX, every screen, language, gamification, sharing, growth, mobile apps and launch.

**How to use it**
- Tick a box (`[x]`) when a task is **merged to `main` and verified** (tests pass, checked in a browser or on a phone where it matters).
- Add the commit hash after the task, for example `[x] F-02 Fonts … (b369f5a)`.
- Update the **progress table** and **last updated** line at the end of each work session.
- Status for tasks in progress: put `🟡` at the start of the line. Blocked: `⛔` plus the reason.

**Last updated:** 17 October 2026

> **PWA first.** NeyborHuud runs in the phone's browser from a link: no download, no app store, lowest barrier to entry. Installing ("Add to home screen") is optional. Store apps come later, only if needed.

**Related documents**

| Document | What it holds |
|---|---|
| [FEATURE-MAP.md](FEATURE-MAP.md) | Where every one of the 108 page files lives in the new design |
| [GAMIFICATION-REVIEW.md](GAMIFICATION-REVIEW.md) | Impact, levels, HuudCredit, quests, billboards, payouts |
| [GROWTH-ROADMAP.md](GROWTH-ROADMAP.md) | Growth ideas, 90-day plan, metrics |
| [LANGUAGE.md](LANGUAGE.md) | How NeyborHuud talks (Nigerian everyday English) |
| Design mockup | https://claude.ai/artifact/19HoEr6RC6dPDcHwfmHDhz (phone, rewards, share cards) |

---

## Progress

| Phase | Done | Total | Status |
|---|---|---|---|
| 0. Already done (before this tracker) | 24 | 24 | ✅ |
| 1. Infrastructure and accounts | 9 | 19 | 🟡 API live on HTTPS; owner items left |
| 2. Design foundation | 22 | 23 | ✅ done (F-15b moves to the Phase 3 map home) |
| 3. Map home (sky + live map) | 14 | 17 | 🟡 map home live at /huud; live pins, 3D buildings, street life, BRT, night lights, 3D billboards, go-slow traffic, area pulses, Today's Pulse done; low-data mode, speed done; left: M-14 crown (waits on Phase 7), M-17 living map, mockup extras |
| 4. Screens (restyle all 95) | 95 | 95 | ✅ Getting started + Home, map and feed done; Chats, communities and Sentinel and Marketplace and all 95 screens done 2026-11-26 |
| 5. Language rollout | 1 | 9 | 🟡 |
| 6. Sentinel AI upgrades | 0 | 6 | ⬜ |
| 7. Gamification backend | 18 | 18 | ✅ done 2026-10-18 (server + app); airtime/data and contributor payouts wait for the legal check |
| 8. Sharing and virality | 0 | 10 | ⬜ |
| 9. Growth features | 0 | 9 | ⬜ |
| 10. Ads, billboards and payouts | 0 | 9 | 🟡 map ads built (server + app); waiting on Bachs keys, prices and the map home |
| 11. Quality, performance, accessibility | 0 | 10 | ⬜ |
| 12. PWA: works from a link, no download | 0 | 12 | ⬜ |
| 14. Store apps (later, optional) | 0 | 6 | ⏸ later |
| 13. Pilot and launch | 0 | 8 | ⬜ |

Order: 1 runs alongside everything. **12 (PWA) is built into every phase**, not left to the end. **2 → 3 → 4** is the main design line. 7 and 8 can start after 2. 10 needs 7. 13 needs 1, 3, 4 (core screens), 11 and 12.

---

## Phase 0: Already done

Kept here so the whole history is in one place.

**Security and backend (server `main`)**
- [x] 0-01 Server-side trust: identity, role, community and location always from the database; ban/suspend enforced on every request
- [x] 0-02 Coins awarded only by the server; daily caps; lifetime-once rewards
- [x] 0-03 KYC to manual review; NIN/BVN encrypted; NIPOST simulated data never verifies in production
- [x] 0-04 Upload checks (real file type, memory budget); vouch distance uses verified home; disputes scoped to admins and elders
- [x] 0-05 Vulnerable libraries patched (server and app: 0 critical) (b820607, 320427a)
- [x] 0-06 Light media: photos shrunk on phone, re-encoded to WebP on server, GPS removed, CDN delivery (1886779, c7fb0a9)
- [x] 0-07 SSRF blocked in link previews (7f05d67)
- [x] 0-08 Users never see raw server error text (4b3f1e1)
- [x] 0-09 Marketplace rejects invalid item condition with a clear message (9f5a009)

**Chat**
- [x] 0-10 Edit (15 min), delete for everyone (48 h, or group admins), forward with "forwarded many times" limit, live updates (9fb4f13)
- [x] 0-11 Hold-to-talk voice notes, swipe to reply, Chats / Groups tabs (71a2958)
- [x] 0-12 Prohibited items and scam wording blocked in marketplace, services and jobs (9fb4f13)

**Design and planning**
- [x] 0-13 Frontend redesign phases 1–4 merged and live on app.neyborhuud.com (PR #17)
- [x] 0-14 Feature map: all 108 page files placed in the new design (e70d6c8)
- [x] 0-15 Growth roadmap (c4640bf, 70e8b1b)
- [x] 0-16 Language guide + first wording batch (greetings, post prompts, weather, Buy am / Price am) (9e7f003)
- [x] 0-17 Gamification review v1 and v2 (95ba108, bfb17c8)
- [x] 0-18 Currency renamed to **HuudCredit** everywhere users see it (11972d9, b369f5a, 3130f09)
- [x] 0-19 Clickable mockup: map home, live sky, weathers, Sentinel, Gist, Create, Sentinel tab, Me, sharing, quests, rewards, billboards

**Accounts and repos**
- [x] 0-20 Repos moved to github.com/motunmarteen (server, app, landing)
- [x] 0-21 former collaborator removed from all three repos
- [x] 0-22 App's Vercel project deploys from motunmarteen/Neyborhuud_Client_Side; duplicate Vercel projects disconnected
- [x] 0-23 Backend PR #41 and frontend PR #17 merged
- [x] 0-24 Landing redesign committed (50fca00)

---

## Phase 1: Infrastructure and accounts

**Goal:** the API is live again, secure, and every account belongs to the owner.

- [x] I-01 AWS account ready: account 843256241786, signed in on this computer as profile `neyborhuud`, default Region **eu-west-2 (London)**
- [x] I-01b AWS tools: AWS CLI 2.36, uv, Agent Toolkit (113 skills; AWS MCP server set to the `neyborhuud` profile; AWS rules in the workspace CLAUDE.md)
- [ ] I-01c Stop using the root login day to day: create an admin user (IAM Identity Center or IAM) with two-factor sign-in; turn on MFA for root; set a billing alert
- [x] I-02 API server on AWS: CloudFormation stack `neyborhuud-api` (eu-west-2), EC2 **t4g.small** (Graviton, arm64) Ubuntu 24.04 `i-00316803d10522364`, 20 GB disk, about **$19.60/month** on credits, fixed IP **16.60.205.159**, no SSH port (Session Manager), IMDSv2, encrypted disk, CloudTrail audit log. Files: server repo `infra/` (b81af3c, e1a1b16)
- [x] I-02b Read-only GitHub deploy key on the server repo
- [x] I-03 `api.neyborhuud.com` → 16.60.205.159 (Namecheap); Let's Encrypt HTTPS with HTTP→HTTPS redirect, auto-renewal tested (cert until 8 Jan 2027, renews itself); CORS for app.neyborhuud.com and socket.io checked
- [x] I-04 Production settings in Secrets Manager (`neyborhuud/prod/api-env`, AWS-managed key); API deployed with PM2 + Nginx; preflight 16/16 passed; MongoDB Atlas connected; health 200 from the internet
- [x] I-04d Old unused KMS key `5a022ab4-dcb3-491b-bbb6-df3c0217d16c` scheduled for deletion on 17 Oct 2026 (cancel before then with `aws kms cancel-key-deletion` if ever needed)
- [ ] I-04b Upgrade the AWS account from the **Free plan** to a paid plan before **11 January 2027** (Free-plan accounts are closed when credits or the plan run out) (*owner*)
- [ ] I-04c Fix the AWS MCP server in VS Code: fully quit and reopen VS Code so it finds `uvx` (installed during setup)
- [ ] ⏸ I-05 (owner chose to defer 2026-10-10: accounts locked down, no known outside copies; revisit before launch) **Rotate leaked secrets**: MongoDB password, Cloudinary secret, API keys, email password (old `.env.staging` in git history)
- [ ] 🔴 I-05b **Email is not sending** (checked 2026-10-10: Gmail rejects the login after the password change). Fix: new app password at myaccount.google.com/apppasswords (neyborhuudteam@gmail.com) → paste after MAIL_PASS= in ~/.neyborhuud-secrets/rotated.env → Claude runs apply-rotated + put-secret-value + redeploy (*owner*, deferred)
- [x] I-06 (done 2026-10-10 by owner) Lock former collaborator out of: domain registrar (Namecheap), MongoDB Atlas, Cloudinary, Firebase, Termii, Vercel — *owner*
- [x] I-07 (done 2026-10-10; org now has only motunmarteen, no invites or outside collaborators) Remove former collaborator from the NeyborHuud GitHub org (`gh auth refresh -s admin:org`, then remove)
- [ ] 🔴 I-06b (found 2026-10-17) **former collaborator's Vercel still gets the app's code**: every push to Neyborhuud_Client_Side builds in three Vercel projects: neyborhuudteam (the real app, fine), alwaysmotun's personal one and **former-collaborator-projects/neyborhuud-pwa** (both fail to build, but still clone the code). Owner: GitHub → Settings → Applications → Installed GitHub Apps → Vercel → Configure: check which Vercel accounts/repos it covers; in Vercel (alwaysmotun account) delete the old neyborhuud-pwa project; if former collaborator's link stays, uninstall the Vercel app and reconnect only from the neyborhuudteam team
- [ ] I-08 Fix GitHub Actions billing on the personal account so server tests run again — *owner*
- [ ] 🟡 I-09 Landing site: ✅ new `neyborhuud-landing` project in the `neyborhuudteam` Vercel team, deploying from `motunmarteen/neyborhuud-landing` (live at neyborhuud-landing-mrt2kd6is-neyborhuudteam-9782s-projects.vercel.app); ⬜ move the **neyborhuud.com** domain to it from whichever Vercel account holds it now (*owner*)
- [ ] I-10 Uptime monitoring and alerts for the API (and Sentry check)
- [ ] I-11 Daily MongoDB Atlas backups confirmed; restore tested once
- [ ] I-12 Staging environment (separate database) for testing before production

---

### What the owner needs to do (Phase 1)

1. ✅ **AWS account and sign-in** (done 10 Oct).
2. **Domain registrar (I-06).** Log in to Namecheap (or wherever neyborhuud.com is registered). Make sure **you** are the only owner, turn on two-factor login, and remove any access for former collaborator.
3. **MongoDB Atlas, Cloudinary, Firebase, Termii, Vercel (I-06).** In each: Members / Team settings → remove former collaborator → confirm you are owner → turn on two-factor login.
4. **Rotate secrets (I-05)** in the same dashboards: new MongoDB database user password, new Cloudinary API secret, new Firebase service key, new Termii and other API keys, new email password. Put the new values into `~/.neyborhuud-secrets/production-secrets.env` (never in chat or git).
5. **GitHub org (I-07).** In a terminal run `gh auth refresh -h github.com -s admin:org`, approve in the browser, then tell me; I'll remove former collaborator from the NeyborHuud org.
6. **GitHub Actions billing (I-08).** github.com/settings/billing → check Actions limits and payment method so the server's automatic tests run again.
7. **neyborhuud.com domain (I-09).** Find the Vercel account that holds the domain (alwaysmotun… or former collaborator…). Remove it there, then add it to the **neyborhuud-landing** project in the neyborhuudteam team (Settings → Domains).
8. **Backups (I-11).** MongoDB Atlas → your cluster → Backup → confirm daily backups are on.

## Phase 2: Design foundation

**Goal:** the new look in the shared building blocks, so every screen improves at once. Light theme only.

- [x] F-01 (ea6f99e palette, ~1,100 colour values in 121 files; next commit removes 137 dark CSS rules + 993 dark: classes; build passes) Colour tokens: green `#00B82E` / deep green `#0E8A3E`, navy text `#1D2433`, muted `#5B6478`, background `#EEF2F7`, safety red `#E5484D`, amber, purple; remove dark-mode-only styles
- [x] F-02a Fredoka for headings and logo, self-hosted (2965456)
- [x] F-02b (1ac93e0; ₦, Yoruba/Igbo dots and Hausa ɓ ɗ ƙ checked in the browser; mockup artboards still show Fredoka) Switch headings to **Nunito** and text to **Nunito Sans** (Fredoka can't draw ₦ or Yoruba/Igbo letters); Noto Sans as fallback for Hausa ɓ ɗ ƙ; update mockup and share cards
- [x] F-03 (shared <Button> rebuilt: primary/secondary/soft/ghost/danger, sm 40 with 48px tap area, md 48, lg 56; 44 filled buttons converted; shared .btn-glass-* restyled; /design-kit page shows all blocks) Buttons: pill shapes (primary green, white outline, danger); 48 px touch targets
- [x] F-04 (<Card> plain/accent/floating, <Chip> 6 tones, <FilterChip> navy-when-on; BrowseFilterChip uses it; legacy .mod-chip (221 uses) restyled for light theme; shown on /design-kit) Cards, chips and filter chips (the map-layer style)
- [x] F-05 (AppBottomSheet: title/close/footer, 90svh, safe area; handle 40x5; navy-tint backdrop; reduced motion = fade; 3 dark chat sheets made light; drag/Esc/backdrop tested; ~36 custom sheets move over screen by screen) Bottom sheet component (the slide-up panel used everywhere), with handle and drag-to-close
- [x] F-06 (TopBar 52px pill: logo + area / back + title; HuudCredit pill only when loaded (no fake 150); bell; avatar opens Me menu; Join free for visitors; fits 320-412px; ＋ and Search stay until F-07) Floating top bar (logo, area, HuudCredit, bell, avatar)
- [x] F-07 (full-width bar from the mockup; ➕ opens "Wetin you wan share?" with 10 one-tap signals + 8 create types and works from any screen via /feed?compose=; hold Sentinel = silent SOS (moved from the old Home button); Profile → top-bar avatar; ＋ removed from top bar, 🔍 always shown; floating SOS sits above the bar. My Huud → /feed and Gist → /gist until the map home in Phase 3) New bottom bar: My Huud · Gist · ➕ Create · Chats · Sentinel
- [x] F-08 (pwa 570bc37: navy message toasts; nhToast.thanks white card with gold coin pop + burst and +N only when the server really awarded; wired to safety confirms, signals, first poll vote, L&F, help, reports, check-in, sharing; fixed newest-under-oldest stacking, share +5 claim on reused links, email "50 HC" claim; server eabe809 share points_earned = real award, not yet deployed) Toast and thank-you card (with coin animation)
- [x] F-09 (EmptyState / ErrorState with offline wording / Skeleton in components/ui; 18 loading screens redrawn (were a navy flash); BrowseEmptyState (28 files) on EmptyState; 13 raw "Failed to load" states → ErrorState with retry; 4 error pages unified; per-screen inline empty texts move over in Phase 4) Empty states, loading skeletons, error states (Nigerian wording)
- [x] F-10 (components/map/Pins.tsx + .nh-pin/.nh-orb CSS: MapPin rings/ripple/tag/count, PersonPin me/champion, SentinelOrb mood, Leaflet HTML helpers; /map uses them) Pins and badges component set (emoji pins, coloured rings, ripple)
- [x] F-11 (calm mode <html data-calm>: OS reduced motion, Data Saver, or Settings "Save data"; all CSS animations/transitions stop except spinners; framer-motion MotionConfig; feed videos wait for a tap, background videos not loaded; also fixed text size setting) Reduced-motion and low-data modes respected by all animations
- [x] F-13 **Post card** — one card for every post type (`components/feed/PostCard.tsx`, proposal on /design-kit). Type shown by an icon badge on the avatar corner (only safety alerts pulse); no label row, no coloured edge; follow icon (person+ / person-tick); two-line more icon; Facebook-style photo grid (2 / 3 / 4 / 5+ with +N); full-width cards. Types: post, FYI, lost & found, poll, safety alert, marketplace, job, event, service, help request. ✅ owner approval → ✅ swap into feed, profile, FYI, help request (pwa 5978355: XPostCard wraps PostCard; poll voting, Lost & Found routing, safety buttons, repost chain, menu all browser-tested) → ✅ own pages: owner chose grid tiles in the post card look; BrowseTile under ProductCard / JobCard / ServiceCard / EventCard (all 9 pages)
- [x] F-13b (server 9a2044d: /api/v1/polls, area-only one vote each, changeable until close, creator +2 HC at 10 voters; also fixed the HuudCredit daily-limit race) **Feed polls on the server**: polls today exist only in chat (PollVote). Add poll posts (question, 2-4 options, end date), one vote per person, results, and the ➕ "Community Poll" option that has no backend yet
- [x] F-13c (server db7d78f: /api/v1/lost-found with private detail, claims, 4-digit handover code, 50 HC finder reward held 72h, ≤500 HC pledges, anti-gaming rules, flags + moderator decisions) **Lost & Found fields**
- [x] F-13d (➕ sheet: Poll and Lost & Found; Create poll sheet; Lost & Found sheet with private detail, photos, 0–500 HC pledge; /lost-found/[postId] (poster: claims beside private detail, accept/reject, close; others: claim, flag a return); /lost-found/claims/[claimId] (owner code, finder code entry, reward state, thank a helper); full flow tested in the browser with a fake API) **App screens for polls and Lost & Found**: create poll, create lost/found (with private detail and pledge), claims inbox for the poster, handover code screen (owner) and code entry (finder), helper thank-you, flag a return. ⚠️ Deploy the new server only together with these screens: the old FYI status buttons can no longer mark Lost & Found posts returned: lost or found, item name, last seen place and time, optional reward (kobo) in the FYI create form and API (today Lost & Found is only an FYI subtype label)
- [x] F-14 (/sentinel; Sentinel tab + top-bar 🔍 open it; /explore and #tag links redirect with the query; tested with canned API replies: empty state, name search, question answer; falls back to GET /search while the new server is not deployed) **Sentinel screen = Ask Sentinel (SSAA) + safety + Explore** (owner decision 2026-10-11): one "Ask Sentinel or search anything…" box at the top; answer area (answer, mood, sources, follow-ups) above grouped results (people, places, posts, market, events, artisans, jobs, bulletins); area safety status + SOS / Trip / Check-in; then Explore (quick questions, 8 tiles, trending, news). Top-bar 🔍 and a floating Sentinel button on the map open it; /explore redirects here. AI only for questions/requests; names/words/#tags return instant results with "Ask Sentinel about this"
- [x] F-14b (server e84d860 POST /api/v1/sentinel/ask, 22 tests; GET /search no longer returns deleted posts/users; the 5 dead client calls removed — they were never used) **Server: one ask/search endpoint** that runs search + AssistantService together, decides question vs keyword, and fixes the 5 search calls the app makes that do not exist (/search/events, /jobs, /marketplace, /services, /history)
- [x] F-15 (f4e7e05, 3724eb2) iPhone fixes from the owner's iPhone 13 Pro: status bar overlap (iOS status bar now "default"), giant profile photos on posts (pin avatars drew a positioned <img> in SVG foreignObject, which Safari does not clip; now SVG <image>), made-up "Live Huud Pulse" + "48 Verified Neybors" now demo-only, untrue "+15 HC each" removed, Sentinel screen shows all 15 safety tools
- [ ] F-15b Real live activity for the home ("Live Huud Pulse") and a real verified-neybors count from the server (Phase 3 map home)
- [x] F-15c (pwa 9fcfeff: photo moved out of SVG foreignObject; preview now matches the saved crop; editor guide uses the new pin shape) Check the photo editor (AvatarAdjusterModal, also uses SVG foreignObject) on an iPhone
- [x] F-15d (2026-10-11: owner confirmed all 36 were test data; archived like the app's Delete (status archived), run by the owner via Session Manager; live marketplace now 0 listings. Listed for the owner: 36 live listings, 35 look like test data (30 seeded "#NNNN" items from 3 accounts on 2026-05-02, plus Test Item, john doe, 15 pro, 12 pro max, Iphone); waiting for the owner to approve removal) Production marketplace has test-looking listings (e.g. "55\" LG Smart TV — #7820", "Iphone ₦12,000" with a jewellery photo): owner to decide whether to remove them (*owner*)
- [x] F-15e (pwa 7aa3178, owner: hide the fake parts: real balance, streak and ways to earn only; also fake 150 HC and "Lekki Phase 1" in the side menu; unused fake drawer deleted) The /rewards page is fake: "Claim ₦500" claims nothing, any promo code "redeems" +50 HuudCredit without the server, balance falls back to a made-up 150 and trust to 88. Hide the fake parts until Phase 7 (*owner OK*)
- [x] F-15f (pwa 9fcfeff) Settings still has a Dark mode switch although the app is light only since F-01 (remove it in the Settings restyle)
- [x] F-12 (pwa fc2dc02: 12 key screens + all 68 static routes checked for one top bar; fixed: double space under the top bar on every screen (owner report), 2 bars on /gist /work /events/create /marketplace/create, none on /lost-found, old header on /notifications; feed crash on a reply without radar signals; profile crash on missing username; developer test panel and fake chats in Chats now demo only) Visual check of 10 key screens after the switch (no broken layouts)
- [x] F-15g (pwa 9fcfeff, owner request) Profile-photo pin: classic map-pin shape (round head, sharp point), hairline edge instead of the thick white border

---

## Safety and civic upgrades (from the N-Alert research, owner decisions 2026-10-11)

**Deferred (owner, 2026-10-11):** all S-items, including election mode, wait until the platform build is finished; Phase 3 starts now. The election date does not move, so election mode is at risk if the build runs past mid-November.

**Order (owner):** finish the current work (F-13d Poll and Lost & Found screens, F-13 post card in the feed), then alarms → danger zones → complaints → rumour check. **Election mode comes after the current work but has a hard deadline:** presidential election **16 January 2027**, governorship **6 February 2027**. To be live and learnt by mid-December, election mode must start **by mid-November 2026 at the latest**.

- [ ] S-01 **Danger alarm**: urgent alarm sound + full-screen alert when danger is reported near you (app open); stronger emergency push (Android: urgent, stays on screen, strong vibration). Note: a web app cannot play its own siren while closed; the phone plays its notification sound
- [ ] S-02 **SOS siren**: loud siren you switch on during SOS to scare an attacker and alert people nearby (max volume, flashing screen)
- [ ] S-03 **Voice / audio report**: speak a report (English, Pidgin, Yoruba, Igbo, Hausa) or record sound as evidence on safety reports
- [ ] S-04 **Danger zones**: zones formed from neybor-confirmed reports (radius, reason, expiry), shown on the map, warning when you enter one with a safer route. Today: EmergencyZone model + read endpoint exist but nothing creates zones; red-zone LGA alerts and personal geofences exist
- [ ] S-04b Check that Sentinel red-zone alerts also go out as push notifications (code read shows a live socket fan-out; push not confirmed)
- [ ] S-05 **Complaint system** (FixMyStreet style): bad road, waste, light billing, gate; photo + location, neybors add "me too", status received → in progress → fixed, routed to estate / LGA / utility. Today: nothing (no complaint code)
- [ ] S-06 **"Is it true?" rumour check**: ask about a claim; neybors nearby + Sentinel weigh in; label confirmed / false / not yet known
- [ ] S-07 **Election mode (non-partisan)** (approved 2026-11-11; plan docs/ELECTION-MODE-PLAN.md; E1 hub + polling unit + political ads/polls blocked DONE 2026-11-11): my polling unit + what to bring (PVC) + INEC links; election incident reports tagged to the polling unit (violence, vote buying, intimidation, ballot snatching, late materials, BVAS failure) with photo/video, anonymous option, neybor confirmation; election-day safety map + avoid alerts; "I have voted, I am safe" check-in; election rumour check. **Never tally or announce results** — link to INEC IReV. Lawyer review: political ads, candidate polls. Deadline above
- [ ] S-08 **SOS by SMS** when there is no data (promised on the home canvas; not built), then offline reports that send when signal returns
- [ ] S-09 **Send to responders** (estate security, vigilante, police division) — needs partner agreements first (*owner*)

---

## Phase 3: Map home (the sky + live map)

**Goal:** My Huud becomes the live neyborhuud map under the real sky, as in the mockup.

**2026-10-15 (owner): back to the agreed mockup.** Gist is out of the system; the **Feed** replaces it (bottom bar: My Huud · Feed · ➕ · Chats · Sentinel). The Feed's top is the slim live sky from the mockup (title + real weather line), then "Wetin dey happen around you? + Post" and the tabs For you · Safety · FYI · Posts · Market · Work · Events · Help · Polls · News. The old sky hero, radar, greeting and Pulse moved to My Huud. My Huud (mockup): ⚡ PULSE ribbon, Sentinel orb (ring = real area mood), Me, Calm view, SOS in the right column, bottom sheet with greeting + weather, "Ask Sentinel anything…", "Wetin dey happen?", "Report", "Share today in <area>". Gestures: **swipe up on the sheet → Feed; swipe down on the Feed's sky → map.** Old /gist, /gossip and Gist-thread links open the Feed. Weather: no more invented forecasts or 28°/31° placeholders; unknown weather is not shown.
- [x] 2026-10-15 (later): map card hides (swipe down / ✕, "Show card"); Feed pull-down → map; help posts in the Feed; house ads + "Sample" preview ads (admins / Ads page switch); Pulse adds weather + go-slows; "📍 See on map"; fake "1.2K" views removed; **Gist deleted on the server** (API removed, 10 threads + 2 comments dropped, 57 Feed posts untouched)
- [x] 2026-10-16 (owner): Sentinel orb removed from the map (the card's "Ask Sentinel anything…" does the same; the area's mood is now a small amber/red dot on it); Me, Calm view and Sound moved into a ⋯ menu on the left, opposite SOS; both sit just above the card and follow it down when it is hidden; the map fills the notch area so the sky (sun, clouds) runs up behind the status bar (the blue strip was the page background showing above the map)
- [ ] Check: sign-up "complete profile" shows "100" coins while the balance loads (is 100 the real reward?)
- [x] 2026-10-17 first-time tour (mockup, 3 steps: your street live, the chips, SOS), once per phone after the swoop; replay from ⋯ "Show me around". SOS text made truthful: tap opens SOS, press-and-hold sends a silent alert, no network = sends when back online (no automatic SMS)
- [x] 2026-10-17 quiet street (mockup): when nothing is reported in your area the map card says "Your street dey wait for you", shows what is known (weather, go-slows), Invite neybors (your invite link) and Set up my estate (opens Create community)
- [x] 2026-10-17 share card with your sky (mockup card 1): "Share today" makes a 1080x1920 picture of your live sky over your area with today's real items (go-slows, light & water, for sale, events, help; never safety), shared through the phone (WhatsApp, Instagram…), saved, or the link copied; the link carries your invite code
- [x] 2026-10-17 (owner: "let them see the map") **visitors**: /huud opens without sign-in: map, sky, street life, billboards, area pulses and pins except safety (server hides the safety layer from visitors); welcome card "Welcome to <area> 👋🏾 · look around, no sign-up needed" with the real member count, Show my area, Join free (keeps the sharer's invite code) and Show me around; "Share today" links now open the live map of the area (~1 km), not the sign-up form
- [ ] Still from the mockup: Area Champion crown (Phase 7); other share cards (light don come, for sale, event, invite, level, champion, area ranking)

**2026-10-15:** the map home is live at `/huud` and the My Huud tab opens it: real sky and weather, street life, 7 pin layers, billboards and sponsored pins (safety pins always drawn above ads), pin panels, "Me" (go to where I am) and "List" (the feed). After sign-in the app still lands on `/feed`; switch the landing to `/huud` once the owner has tried it.

- [x] M-01 (pwa: owner chose OpenFreeMap; lib/huudMapStyle.ts in the mockup palette, components/map/HuudMap.tsx; old maps moved off tile.openstreetmap.org; MapLibre worker served from public/) MapLibre base map with our own style (soft colours, labels), real streets across Nigeria from OpenStreetMap
- [x] M-02 (pwa: fill-extrusion from zoom 15, default 1-2 storeys where OSM has no height, zinc/terracotta/cream roofs; tilted street views, compass; calm mode flat) 3D buildings from real footprints; tilt and rotate; pinch zoom
- [x] M-03 (pwa: lib/sky.ts real sun times per place (NOAA, WAT) mapped onto the mockup palette; components/map/SkyMap.tsx; tested) Live sky over the map: time-of-day colours, sun and moon path (east → west), stars
- [x] M-04 (SkyMap fade + haze + sunlight on the ground; SkyHorizon: palms in the south, savanna acacias north of ~10°N) Horizon blend (land fades into the sky), palm-tree horizon, sunlight on the ground
- [x] M-05 (lib/mapWeather.ts + hooks/useMapWeather.ts; real weather every 15 min; harmattan = haze/dust/fog Nov-Mar; unknown = none; calm mode: no rain/lightning) Weather on the map: clouds and their shadows, drizzle, rain (current Sky Feed Hero drops), storm with lightning, harmattan haze, puddles
- [x] M-06 (lib/mapNight.ts: night palette inside MapLibre, lit-window pattern on walls, street lamps from dusk; billboard glow done with map ads, 2026-10-12) Night lights: windows, street lamps, glowing billboards
- [x] M-07 (server 57ec2d2 /geo/map-pins: 7 layers, ~110 m grid, no fake positions, max ~27 km box; radar now searches by area and drops items without a location; pwa: useMapPins + MapLayerChips + /feed?post deep link) Pins from Street Radar (`/geo/radar`) with layer chips: Safety, Traffic, Light & water, Market, Work, Events, Help
- [x] M-08 (server modules/geo/mapLive.ts: phones join ~5 km area rooms for the box on screen (signed-in sockets only); MongoDB change streams on posts, incident reports, products, jobs, events send "map:changed" with no content or position, max 1 per room every 2 s; app reloads pins through the normal privacy rules and new pins ripple for 10 s) Live pins via socket (appear and ripple instantly)
- [x] M-09 (pwa /huud: bottom sheet for every pin type: what, how fresh, price, "happening now", count on the block, Open / See the report, Ask Sentinel; ad panel with Visit) Pin panels (bottom sheet) for every type, with actions and "Ask Sentinel about this"
- [x] M-10 (2026-10-17: fresh traffic reports (go-slow, road block, accident, flood) make vehicles crawl and queue there; full for an hour, gone by 3 hours; minor reports slow less; expressways now carry street traffic too; normal flow when nothing is reported) Moving traffic driven by real go-slow reports (calm when no data)
- [x] 2026-10-17 (owner): **your own pins**: 🏠 your registered home (only on your phone, nobody else sees it) and the green "You are here" pin that follows you; never asks for location by itself (starts on "Me" or if already allowed)
- [x] M-11 (2026-10-17: server /geo/area-pulses: ~440 m cells where 2+ different people posted or reported in the last 2 h, cell centre only; app: green dot with a growing ripple, bigger where busier, still dot in Calm view) Neybor activity as area pulses (never exact homes)
- [ ] 🟡 M-17 (first version live: vehicles, people, kids football, market crowds on real geometry; next: denser, go-slow speeds from reports) **Living map** (owner, 2026-10-12: "the map has to be real"): moving danfos, kekes, okadas and cars on real roads; people walking on real streets and paths; kids playing football on real pitches; crowds at real markets; density by time of day (rush hours busy, late night quiet) and weather (fewer people in rain), headlights at night; traffic speed from real go-slow reports (M-10). Decoration only, never real tracked people; off in calm mode
- [x] M-12 (2026-10-15 ⚡ ribbon; 2026-10-17: just the ⚡, steady scrolling that never freezes; tap ⚡ for **Today's Pulse**: around you (weather now, go-slows), the real 7-day forecast, today's naira rates with the time checked, news; no made-up fallback rates anywhere) Pulse ticker: news + exchange rates + weather; "Today's Pulse" panel
- [x] M-13 (2026-10-15: "Calm view / Live view" on the map, same setting as Save data: flat map, no motion) Calm view toggle
- [x] M-14 (2026-10-18) Area Champion crown marker (tap: who and why; champion can share their card)
- [x] M-15 (2026-10-17: flat, still map and no 3D/street life already came with Calm view / Save data; now map tiles are kept on the phone for 30 days (cache first, ~1,500 tiles), so revisits cost almost no data and the map shows offline; 2G or slower turns the light map on by itself unless Live view was chosen) Low-data mode: flat 2D map, no animation, cached last view
- [ ] 🟡 M-18 **Toy-world 3D** (owner, 2026-10-16, WareTrack reference): three.js layer inside MapLibre. Step 1 done: real OSM footprints become styled models (kiosk, bungalow with zinc/terracotta/green hip or gable roof, house, storey, plaza, warehouse with sawtooth roof, tall blocks), windows/doors, ground shadows, lit windows at night; **filler buildings along real roads where OSM has no outlines** (owner chose "fill in, plus help map Nigeria"; never on roads, water, parks, pitches or real buildings; real outlines win). Igando test: 0 → 577 buildings. Step 2 done: street life as 3D models (danfos, kekes, okadas with riders, cars in several paints, people, kids and the football) on the same simulation and real roads; palm trees on empty lots. Step 3 done (2026-10-17): **BRT buses** (Lagos blue / Primero red) run only on real BRT lanes from OpenStreetMap (`busway`; few are mapped yet, e.g. Ikorodu Road at Anthony), one per ~180 m so they never bunch; **head and tail lights** and a pool of light on the road for every vehicle after dusk; **3D billboards**: each map billboard ad stands on two posts at its spot, faces you, stays readable at any zoom, self-lit at night with lamps, tap opens the ad (2D board kept for screen readers). 2026-10-17 **help map Nigeria** done: where most buildings on screen are stand-ins, the map home invites people to add the real ones to OpenStreetMap (sheet with steps, privacy note, editor opened at the street; hidden a week per area once closed) (invite neybors to add their buildings to OpenStreetMap so real outlines replace fillers)
- [x] M-16 (2026-10-17: three.js (~120 KB) loads only after the map shows, never in Calm view; phones with ≤2 GB or ≤4 cores get a lighter scene (half the 3D buildings, no antialias, 1.5x drawing, 40% fewer figures); map worker starts with the page; weather waits 3 s; app code served from the phone at once (CacheFirst for versioned files). Simulated 3G: return visit 2.1 s to map (target met); first visit ~16 s → ~10 s, the rest is the app's ~700 KB of code: Phase 11) Performance target: smooth on a ₦60,000 Android phone; map loads in under 3 s on 3G anywhere in Nigeria

---

- [x] 2026-11-25 (owner) home rework: map first, short card, All/one-kind filters, no repeats, invented Street Pulse report removed (My Huud and Feed); platform text 10% smaller by default through one knob (--font-scale, tools/font-scale)

## Phase 4: Screens (restyle all 95)

**Goal:** every real screen rebuilt in the new design and language. Tick a screen when it is restyled, uses the new components, uses Nigerian wording, works on a phone and has no console errors. New home for each screen is in [FEATURE-MAP.md](FEATURE-MAP.md).

### Getting started (12)

- [x] S-001 (2026-10-18 7bbf0aa/973a54c) `(marketing)` → Getting started: account screens sit on the real map (your area or Nigeria), text in i18n (en + pcm)
- [x] S-002 (7bbf0aa) `(marketing)/complete-profile` → standalone "Your profile" from Settings; no Tier/Identity jargon; phone error only when wrong
- [x] S-003 (7bbf0aa) `(marketing)/forgot-password` → restyled, i18n ⚠️ emails don't send yet (I-05b)
- [x] S-004 (7bbf0aa) `(marketing)/login` → "Welcome back" sheet on the map (/huud?login=1)
- [x] S-005 (7bbf0aa) `(marketing)/pick-community` → standalone "Change area"; map-provider names and data footnote removed
- [x] S-006 (7bbf0aa) `(marketing)/reset-password` → restyled, i18n
- [x] S-007 (7bbf0aa) `(marketing)/setup-complete` → only true ticks; no longer part of a chain
- [x] S-008 (2026-10-18) `(marketing)/signup` → now the "Join your neybors" sheet on the live map (/huud?join=1): pick your street on the map, then first name, email, password; @name made for you; invite kept. Old page redirects. Google and phone/SMS sign-in dropped for now (owner 2026-10-18: bootstrapping)
- [x] S-009 (7bbf0aa) `(marketing)/verify-email` → restyled, i18n, goes to the map after ⚠️ emails don't send yet (I-05b)
- [x] S-010 (7bbf0aa) `(marketing)/verify-location` → optional "Check my location"; no longer blocks check-in/notification/install prompts
- [x] S-011 (7bbf0aa) `(marketing)/welcome` → redirects to the map
- [x] S-012 (7bbf0aa) `/app-root` → opens the map (or where you were going)

### Home, map and feed (13)

Shared pieces restyled with this group (used by later groups too): list-page header card (11 pages: plain title + line, action inside, no reward notes), section tabs as chips, search pill, top bar draws neutral until the page starts (fixed hydration errors on every page).

- [x] S-013 (2026-10-18) `/explore` → opens Sentinel (search + ask), with the search kept
- [x] S-014 (2026-10-18) `/feed` → matches the mockup (live sky, "Wetin dey happen around you?", tabs, post cards); old welcome sheet removed (the map has the 3-step tour); FYI posts get Helpful; `?post=`/`?postId=` open a post; no hydration errors
- [x] S-015 (2026-10-18) `/feed/media-preview` → removed (developer sample page; /design-kit shows the cards)
- [x] S-016 (2026-10-18) `/fyi` → "Notices for your area": same post card as the Feed with Helpful, chip tabs, delete as a sheet; i18n
- [x] S-017 (2026-10-18) `/gist` → opens the Feed (Gist removed 2026-10-15)
- [x] S-018 (2026-10-18) `/gist/[id]` → opens the Feed
- [x] S-019 (2026-10-18) `/local-news` → chip tabs Nigeria/World, topics, papers, round refresh; i18n
- [x] S-020 (2026-10-18) `/local-news/[id]` → unchanged article page (opens the newspaper's site)
- [x] S-021 (2026-10-18) `/local-news/gist/[id]` → opens the Feed
- [x] S-022 (2026-10-18) `/map` → opens the map home (old discovery map removed)
- [x] S-023 (2026-10-18) `/neighborhood` → opens the map home; links moved to /huud
- [x] S-024 (2026-10-18) `/notifications` → plain rows (icon, title, message, 5m), tap to open, chips, Unread switch, Mark all read; bottom bar visible
- [x] S-025 (2026-10-18) `/saved` → one chip row with counts, search pill, "3 saved posts", tap opens the post (was the top of the Feed); i18n

### Chats and communities (6)

- [x] S-026 (2026-11-25) `/chat/[conversationId]` → Chats → conversation: deep green and white bubbles on the pale page, 44px header buttons, readable times and ticks
- [x] S-027 (2026-11-25) `/communities` → Chats → Groups / Everything → Communities: one search, one chip row, one list; fake-looking stat boxes removed; Create form rebuilt (was see-through)
- [x] S-028 (2026-11-25) `/communities/[id]` → Chats → Groups / Everything → Communities: one main button, members, waiting people, 7-day invite link; leave asks first; "verified members" claim removed
- [x] S-029 (2026-11-25) `/communities/join/[code]` → Chats → Groups / Everything → Communities: invite card
- [x] S-030 (2026-11-25) `/friendship` → Chats tab (inbox, find neybors): People: Near me / Following / Followers with Message and Follow; map of homes removed
- [x] S-031 (2026-11-25) `/messages/[conversationId]` → Chats → conversation: redirect to the chat (unchanged)

### Sentinel (safety) (20)

- [x] S-032 (2026-11-26) `/community-emergency` → Sentinel → Tools (+ map banner when active): readable cards; Post alert no longer breaks the page load
- [x] S-033 (2026-11-26) `/incident-reports` → Safety layer pins / Sentinel → Reports: readable cards; File report no longer breaks the page load
- [x] S-034 (2026-11-26) `/incident-reports/[id]` → Safety layer pins / Sentinel → Reports: readable cards, own name in the top bar, one back button
- [x] S-035 (2026-10-18) `/safety` → Sentinel tab (/safety now opens /sentinel)
- [x] S-036 (2026-11-26) `/safety/emergency` → Sentinel → Tools → Report emergency: light buttons and boxes (were dark grey/black), plain labels; empty stats box hidden
- [x] S-037 (2026-11-26) `/safety/fake-call` → Sentinel → Tools → Fake call: chosen time now shows (was white on white)
- [x] S-038 (2026-11-26) `/safety/geofences` → Sentinel → Protect → Safety zones (+ red zones on map): "Geofences" renamed Safety zones
- [x] S-039 (2026-11-26) `/safety/incident/[id]` → Safety layer pins / Sentinel → Reports: readable cards, own name in the top bar, one back button
- [x] S-040 (2026-11-26) `/safety/kidnapping-tracking` → Sentinel → Protect → Emergency tracking: readable cards, own name in the top bar, one back button
- [x] S-041 (2026-11-26) `/safety/kidnapping-tracking/watch/[sessionId]` → Sentinel → Protect → Emergency tracking: readable cards, own name in the top bar, one back button
- [x] S-042 (2026-11-26) `/safety/manage` → Sentinel → Your network (guardians, circle): readable cards, own name in the top bar, one back button
- [x] S-043 (2026-11-26) `/safety/panic-pin` → Sentinel → Tools → Panic PIN: readable cards, own name in the top bar, one back button
- [x] S-044 (2026-11-26) `/safety/panic-pin/enter` → Sentinel → Tools → Panic PIN: readable cards, own name in the top bar, one back button
- [x] S-045 (2026-11-26) `/safety/panic-pin/practice` → Sentinel → Tools → Panic PIN: readable cards, own name in the top bar, one back button
- [x] S-046 (2026-11-26) `/safety/sentinel` → Sentinel → What Sentinel watches / alerts: Threat alerts: removed made-up "Scanning active" labels and jargon
- [x] S-047 (2026-11-26) `/safety/sentinel/settings` → Sentinel → What Sentinel watches / alerts: readable cards, own name in the top bar, one back button
- [x] S-048 (2026-11-26) `/safety/trips` → Sentinel → Protect → Safe trips (+ trip pill on map): readable cards, own name in the top bar, one back button
- [x] S-049 (2026-11-26) `/safety/trips/history` → Sentinel → Protect → Safe trips (+ trip pill on map): readable cards, own name in the top bar, one back button
- [x] S-050 (2026-11-26) `/safety/trips/watch/[userId]` → Sentinel → Protect → Safe trips (+ trip pill on map): readable cards, own name in the top bar, one back button
- [x] S-051 (2026-11-26) `/sos` → SOS button everywhere / Sentinel → SOS: wording: hold the Sentinel tab for silent SOS

### Marketplace (6)

- [x] S-052 (2026-11-26) `/marketplace` → Market layer on the map / Everything → Market / Me → my listings & deals: one chip row, item cards show one label (stage or boost), "Show more"
- [x] S-053 (2026-11-26) `/marketplace/[id]` → Market layer on the map / Everything → Market / Me → my listings & deals: opens the item in the market list (unchanged)
- [x] S-054 (2026-11-26) `/marketplace/[id]/edit` → Market layer on the map / Everything → Market / Me → my listings & deals: same form as listing; removing photos only (adding needs a new listing)
- [x] S-055 (2026-11-26) `/marketplace/create` → Market layer on the map / Everything → Market / Me → my listings & deals: form rebuilt: photos first, ₦ price, condition chips, plain fields (was see-through, loading error fixed)
- [x] S-056 (2026-11-26) `/marketplace/my-deals` → Market layer on the map / Everything → Market / Me → my listings & deals: white rows with photo, price, who and stage (were dark boxes, names cut off)
- [x] S-057 (2026-11-26) `/marketplace/my-listings` → Market layer on the map / Everything → Market / Me → my listings & deals: Edit, Boost and offers inside each card

### Work: jobs and services (9)

- [x] S-058 (2026-11-26) `/jobs` → Work layer on the map / Everything → Jobs & Services / Me → my applications, bookings, saved: one row of dropdown chips; Post job in the header card
- [x] S-059 (2026-11-26) `/jobs/[id]` → Work layer on the map / Everything → Jobs & Services / Me → my applications, bookings, saved: title showed white on white; rebuilt: facts box, Apply, about, needs, skills
- [x] S-060 (2026-11-26) `/jobs/my-applications` → Work layer on the map / Everything → Jobs & Services / Me → my applications, bookings, saved: restyled list; loading fixed
- [x] S-061 (2026-11-26) `/jobs/saved` → Work layer on the map / Everything → Jobs & Services / Me → my applications, bookings, saved: restyled list
- [x] S-062 (2026-11-26) `/services` → Work layer on the map / Everything → Jobs & Services / Me → my applications, bookings, saved: Rating dropdown chip + kinds
- [x] S-063 (2026-11-26) `/services/[id]` → Work layer on the map / Everything → Jobs & Services / Me → my applications, bookings, saved: restyled
- [x] S-064 (2026-11-26) `/services/my-bookings` → Work layer on the map / Everything → Jobs & Services / Me → my applications, bookings, saved: loading error fixed
- [x] S-065 (2026-11-26) `/services/my-favorites` → Work layer on the map / Everything → Jobs & Services / Me → my applications, bookings, saved: loading error fixed
- [x] S-066 (2026-11-26) `/work` → Work layer on the map / Everything → Jobs & Services / Me → my applications, bookings, saved: plain tabs, one chip row

### Events and help (7)

- [x] S-067 (2026-11-26) `/events` → Events layer on the map / Everything → Events / Me → My events: one chip row with an "Any time" dropdown; Create event in the header card
- [x] S-068 (2026-11-26) `/events/[id]` → Events layer on the map / Everything → Events / Me → My events: full-screen poster kept (reads well); unchanged
- [x] S-069 (2026-11-26) `/events/[id]/edit` → Events layer on the map / Everything → Events / Me → My events: light fields and green Save (were dark navy boxes, blue button)
- [x] S-070 (2026-11-26) `/events/my-events` → Events layer on the map / Everything → Events / Me → My events: Going / Hosting chips, Create event in the header card, plain empty state
- [x] S-071 (2026-11-26) `/events/nearby` → Events layer on the map / Everything → Events / Me → My events: restyled radius chips
- [x] S-072 (2026-11-26) `/help-request` → Help layer on the map / ➕ Help request: one chip row of kinds; Post request in the header card
- [x] S-073 (2026-11-26) `/help-request/[id]` → Help layer on the map / ➕ Help request: readable labels

### Me: profile, rewards, settings (15)

- [x] S-074 (2026-11-26) `/huud-economy` → Me → HuudCredit, rewards, score (🪙 in top bar): plain tabs, readable labels
- [x] S-075 (2026-11-26) `/huud-economy/score` → Me → HuudCredit, rewards, score (🪙 in top bar): chips for its own sections; Rewards no longer breaks
- [x] S-076 (2026-11-26) `/huud-economy/wallet` → Me → HuudCredit, rewards, score (🪙 in top bar): chips for its own sections
- [x] S-077 (2026-11-26) `/premium/success` → Me → Premium: light (was a dark screen)
- [x] S-078 (2026-11-26) `/profile/[username]` → Me → profile, passport, followers: REBUILT: header card (photo, name, area, joined, badges, bio), numbers, Follow/Message/⋯ (vouch, tip, share, block, report), tabs Posts · Listings · Trust · About; home map removed; private profiles respected
- [x] S-079 (2026-11-26) `/profile/[username]/followers` → Me → profile, passport, followers: plain tabs
- [x] S-080 (2026-11-26) `/profile/[username]/following` → Me → profile, passport, followers: plain tabs
- [x] S-081 (2026-11-26) `/profile/passport` → Me → profile, passport, followers: one back button
- [x] S-082 (2026-11-26) `/rewards` → Me → HuudCredit, rewards, score (🪙 in top bar): loading error fixed
- [x] S-083 (2026-11-26) `/settings` → Me → Settings: REBUILT: grouped list (Account, Your area, Notifications and privacy, App, Help) with its own pages; new Edit profile; saved choices now show; Show birthday switch
- [x] S-084 (2026-11-26) `/settings/blocked` → Me → Settings: one back button
- [x] S-085 (2026-11-26) `/settings/location` → Me → Settings: plain headings
- [x] S-086 (2026-11-26) `/settings/password` → Me → Settings: plain button
- [x] S-087 (2026-11-26) `/settings/payout` → Me → Settings: loading error fixed
- [x] S-088 (2026-11-26) `/settings/places` → Me → Settings: plain headings

### Info and admin (7)

- [x] S-089 (2026-11-26) `/admin` → Me → Admin (admins only): staff console kept dark on purpose; checked it loads
- [x] S-090 (2026-11-26) `/admin/reports` → Me → Admin (admins only): staff console, checked
- [x] S-091 (2026-11-26) `/admin/users` → Me → Admin (admins only): staff console, checked
- [x] S-092 (2026-11-26) `/info/community-rules` → Me → Help & rules: readable app page when signed in (was the sign-up sheet with tiny text)
- [x] S-093 (2026-11-26) `/info/nigeria-postal-codes` → Me → Help & rules: second back link removed
- [x] S-094 (2026-11-26) `/info/privacy-policy` → Me → Help & rules: readable app page when signed in
- [x] S-095 (2026-11-26) `/info/terms-of-service` → Me → Help & rules: readable app page when signed in

Plus the panels and pop-ups that belong to these screens (post window, SOS sheet, offer sheet, share sheet, etc.): restyled together with their screen.

---

## Phase 5: Language rollout

- [x] L-01 Language guide written (LANGUAGE.md) and first batch: greetings, post prompts, weather, marketplace buying (9e7f003)
- [ ] L-02 Onboarding and sign-up wording
- [ ] L-03 Feed, posts, comments, Gist wording
- [ ] L-04 Chat, marketplace, services, jobs, events wording
- [ ] L-05 Safety screens: plain and calm (level 1 of the guide)
- [ ] L-06 Server messages, push notifications, emails and SMS in the same voice
- [ ] 🟡 L-07 Move all text into the language system so every screen can switch language. Done 2026-10-18: system ready (src/locales/<lang>.ts, other languages load on demand, {name} values, singular/plural, English fallback, `npm run i18n:check`); Sentinel tab moved (English + Pidgin). Rule from now: each screen moves its text here while it is restyled (so each screen is touched once)
- [ ] L-08 Complete Pidgin; then Yoruba, Hausa, Igbo
- [ ] L-09 Native-speaker review of every translation before release

---

## Phase 6: Sentinel AI upgrades

**2026-10-19 (owner): the assistant is now Ask Huud** (Sentinel = the safety features). Plan: [ASK-HUUD-PLAN.md](ASK-HUUD-PLAN.md), ₦0 budget.

- [x] AH-1 (server 16a9a36, app b354600) Ask Huud screen `/ask` (🔍, map card, map pins); Sentinel tab safety only; feature guide of 45 features answers "which feature / how do I / start a trip" with Open buttons
- [x] AH-2 (server 44bec5d, app 1456e4c) Understand + find + answer, no AI: buy, services, jobs, events, estate meetings, news, weather in plain English/Pidgin; your area first; results open their own pages
- [x] AH-3 (server 2d58d19) Meaning matching: free all-MiniLM-L6-v2 on our server (+~100 MB, PM2 limit 600M); listings, services, jobs, events indexed live via change streams + 10-min sweep; finders add close-in-meaning items, public-only rules re-applied. Live data today: 36 archived listings, 3 past events, 1 closed job, 0 services, so nothing active to match yet
- [x] WF-1 (2026-11-11; server 6cc9473 waiting for deploy, app 6a6662a live) **Way Finder** (owner 2026-10-19): "How do I get to Agege from Isolo?" understood in 23 tested wordings (English, Pidgin, fastest / in traffic); routes shared by neybors on a step template (danfo, bus, BRT, keke, okada, walk, train, ferry, taxi; board, get off, fare range, minutes, tip); several routes per trip; "This worked" / "Didn't work"; votes for fastest and fastest in traffic (one per person per trip, badges); author earns 25 HuudCredit + 15 Impact when 2 different verified riders confirm (max 20 paid routes/month), riders 2 HuudCredit; 3+ "didn't work" hides the route and takes the credit back; "Ask riders who know" requests with notifications; in Ask Huud and the feature guide
- [x] AH-4 Chat: follow-ups, free AI tiers with fallback (Gemini, Groq, OpenRouter, Cloudflare), caching per area, fair daily limits (40 AI answers per person per day) (2026-11-11)
- [ ] AH-5 Learning loop: 👍👎, unanswered-questions list for admins, "Ask your neybors"
- [ ] AH-6 Yoruba, Hausa, Igbo word lists (native speaker)
- [x] FO-1 Fans-Out: area trends page + notifications. Built 2026-12-11: /fans-out and /fans-out/[id], home map ticker, Feed tab, sidebar, Ask Huud tile; server refreshes every area every 5 min; take-off alerts (max 3 a day, 90 min apart, none 10pm-7am) and a 7:30am round-up; Settings switch "Fans-Out"

- [x] 2026-10-17 (owner) **How it works for everything in Sentinel**: new guide `/safety/how-it-works` (16 sections: SOS, Panic PIN, Live Tracking, Fake Call, Safe Trips, check-ins, safe zones, guardians, Circle and status, emergency report, community emergency, incident reports, recap, how Sentinel watches, Ask Sentinel, what Sentinel never does), checked against today's code; every safety screen's How it works box links to its section; boxes added to Community emergency and Incident reports; links from the Sentinel tab and the hub. Corrected: Sentinel page said it reads chats (it never does), Live Tracking said agencies are alerted (they are not), Trips now states the 3-miss silent SOS
- [x] 2026-10-17 Ask Sentinel honesty (server 6692a39, deployed): "no reports" is never turned into "clear road", "power stable" or "calm"; no Lagos default area; no claims that DisCo / Huud Watch were notified
- [x] 2026-10-17 (owner: keep Share, share safely) **safety alerts share safely**: unconfirmed/disputed alerts ask "Share anyway?" first and the text is marked UNCONFIRMED/DISPUTED; the link opens a public page `/alert/<id>` with the live status (confirmed / unconfirmed / disputed / ended, age, area only; never the reporter, address or exact spot), and the WhatsApp preview says the same; no share HuudCredit until neybors confirm (server 5c2a41b)
- [x] 2026-10-17 visitor welcome names the neyborhuud: "Welcome to Egbeda, Alimosho" (taken from the address, never a street)

- [ ] S-01 Sentinel orb on the map; ring colour from area mood (safe / advisory / alert)
- [ ] S-02 "Ask Sentinel" bar on home and "Ask about this" on pins, with suggested questions
- [ ] S-03 Answers show their sources and end with an action (start safe trip, show route, chat service)
- [ ] S-04 Voice questions (hold to talk)
- [ ] S-05 Widen scope: questions about Lagos and general topics, while safety and money answers stay strictly grounded in real data
- [x] S-06 (2026-10-18) Sentinel tab to the mockup: area mood + today's summary, Hold SOS for 3 seconds, guardians/circle/trip chips, safe-trip button, Protect / Your network / Tools, What Sentinel watches

---

## Phase 7: Gamification backend

**Go-ahead given 2026-10-18.** See GAMIFICATION-REVIEW.md. Level powers apply to new accounts only; existing members keep the access they have.

**2026-10-16 audit and bug fixes (no change to what anyone earns):**
- [x] Fixed, tested and **deployed 2026-10-16** (server 01e76c2, app 23ce041; today's check-in limit reset for the 2 people the old login bonus had blocked):
  - **Check-in paid nothing.** Signing in gave a hidden 5 HC "login bonus" that used the check-in's one-a-day slot, so the check-in then failed to pay while the streak still moved. The login bonus is removed; the check-in is the one daily reward.
  - Daily limits now reset at midnight Nigeria time, not UTC, matching the streak (an 00:30 check-in used to count for the day before).
  - Check-in is all-or-nothing: if paying fails, the streak goes back so a retry works. Two taps at once can't both count.
  - **Rewards now show when they land**: the server tells the app after every payment and a "+N HuudCredit" card appears (posts, comments, deals, help, Lost & Found, tips…). Streak cards now say what they paid.
  - Streak cards and the check-in pop-up use the server's real next bonus day. They used to promise "+0" on days 100 and 365.
  - Complete-profile: "Claim 100 HuudCredit" shows only if it hasn't been paid yet (sign-up with a name already pays it). The success screen showed the whole balance labelled as the reward.
  - Achievement claims can't pay twice. Streak goals count your best run. "Earn N in total" goals and levels count what you've earned, so spending on an ad no longer lowers your level.
  - 15 achievements nobody could finish (no reward exists for attending events, follows, likes, ratings, safety reports, FYI, identity) are hidden until Phase 7.
  - Tips: limited to 500 HC a day (G-15 limit); a tip the recipient can't receive is refunded instead of vanishing.
  - Product likes were filed as comments and used up the comment limit. The wallet history was stuck on page 1. Rewards page "How to earn" now lists what the server really pays.
  - **Emergency reports pay on confirmation (owner, 2026-10-16):** 15 HC once neybors confirm (3 "I'm nearby" or 5 confirms), not for posting; paid once per report; the reporter can't confirm or vote on their own post.
- Owner (2026-10-16): levels keep showing until the Phase 7 ladder replaces them.

- [x] G-01 (server 3113da2, deployed 2026-10-18) Separate **Impact** from HuudCredit in the database and API: impact_events ledger, once per action, with the area for leaderboards
- [x] G-02 (server 3113da2) 6-level ladder (New Neybor → Huud Elder) with unlocks; migrated on production 2026-10-18: 58 users, 24 kept a higher level floor, 6 got Impact from past deals/help/returns/invites; nobody went down
- [x] G-03 (2026-10-18) Pay on confirmation: reports (2+ verified confirmers), light/water updates, events with 5+ verified going, jobs filled; posting no longer pays. SOS responders: 50 Impact + 30 HC + SOS Responder badge when the person in the SOS confirms who helped (2026-10-18)
- [x] G-04 (2026-10-18) Remove coins for likes, follows and raw posts and comments (also acknowledge, cross-post, product likes/comments); post/comment achievements hidden until the new badges
- [x] G-05 (2026-10-18) Referral pays when the friend becomes active (their first Impact: confirmed report, help, deal, return): 50 HC each, +20 Impact to the inviter, max 10 a month; friends paid at signup under the old rule are not paid again
- [x] G-06 (2026-10-18) Welcome quest (5 steps checked on the server: home area, email, guardian, follow, invite; 100 HC once + Neybor level)
- [x] G-07 (2026-10-18) Daily quests (check-in + 2 of: offer help, follow a new neybor, light/water update a neybor confirms; 10 HC each, +20 for all 3) and the check-in streak saver (one missed day a week). Not paid: confirm/dispute taps, ratings (would invite false confirmations and fake reviews)
- [x] G-08 (2026-10-18) Huud of the Week (5 built-in themes in turn, admin can pick via PUT /gamification/huud-of-the-week; area progress from confirmed outcomes; in the Pulse ribbon; areas that reach the goal: 20 HC to verified helpers on Monday). Admin screen not built yet
- [x] G-09 (2026-10-18) Area leaderboards: my area, areas across Nigeria, people I follow; weekly reset (Monday, Nigeria time); on the Rewards page
- [x] G-10 (2026-10-18) Area Champion of the Week (auto-picked every Monday: top verified helper per LGA with 25+ Impact; crown on the map at the LGA centre; notification; share card)
- [x] G-11 (2026-10-18) Founding Neybor: first 25 verified people per ward (the app has no streets)
- [x] G-12 (2026-10-18) 17 badges from confirmed outcomes (incl. Honest Neybor and SOS Responder); old badges kept as Legacy; on Rewards and profiles
- [x] G-13 (2026-10-18) Shop at /rewards/shop: 4 map skins, 4 profile frames, shout-outs on profiles (50 HC, no links/phones, owner can hide), birthday board links to the Ads page
- [x] G-14 (2026-10-18) Community projects at /projects with sponsor matching; cancel refunds everyone; admin adds them in Admin › Community
- [x] G-15 (2026-10-18) Gifting limits: Neybor level+, verified, 500/day, 2,000/30 days, nothing earned in the last 7 days, not to an account on the same phone
- [x] G-16 (2026-10-18) Sponsored missions, labelled, proved with a code the sponsor gives in person; server refuses review/rating/follow tasks
- [x] G-17 (2026-10-18) One price list (GET /gamification/price-list) and an admin economy report (earned vs spent per week)
- [x] G-18 (2026-10-18) Anti-abuse: rewards only from different verified people; hashed phone id links accounts (no IP matching, Nigerian mobile users share IPs); reversals automatic when moderators remove a post, plus an admin tool

---

## Phase 7b: Avatars and map lenses (owner 2026-10-18)

- [x] AV-01 3D toy-style avatars (owner: 3D; toy style now, artist models later): Avatar Studio at /avatar with body, skin (12 tones), face, hair (low cut, waves, afro, cornrows, braids, Bantu knots, locs, puff; premium frontal, mohawk), headwear (fila, cap, hijab, gele; premium gold gele, Oba's crown), clothes (T-shirt, shirt, kaftan, Ankara, hoodie, blouse; premium agbada, senator, Super Eagles, aso-ebi lace), shoes, glasses, neckwear
- [x] AV-02 Start from a selfie: skin tone matched on the phone (photo never uploaded)
- [x] AV-03 Premium avatar items bought with HuudCredit (server prices), try on before buying
- [x] AV-04 Avatar portrait on profiles and on friends' map pins
- [x] AV-05 (2026-10-18) 10 poses (wave, thumbs up, peace, hips, shrug, point, please, strong, dance) and 14 Naija stickers (How far?, Abeg!, E don do!, Light don come!…): share, save, or send in chat (➕ → Sticker)
- [ ] AV-06 An artist's 3D models to replace the toy shapes (when the owner hires one)
- [x] ML-01 Map lenses: More on the map (Friends, Birthdays today, Businesses), max 2 at once, 25 per lens
- [x] ML-02 Show me to friends: mutual follows only, ~220 m, only while the app is open, off by default; strangers never shown

## Phase 8: Sharing and virality

- [ ] V-01 Shared scene renderer: sky + neyborhuud behind any card (server-side image generation, so links preview on WhatsApp)
- [ ] V-02 Share cards: Today in my area, Light don come, item for sale, event invite, invite neybors, level up, Area Champion, area ranking
- [ ] V-03 Share sheet: WhatsApp status and chat, Instagram, X, TikTok, copy link, save picture
- [ ] V-04 Public share pages (`neyborhuud.com/somolu`, `/m/…`, `/e/…`) that open the app or a preview
- [ ] V-05 Link previews (Open Graph images) using the scene
- [ ] V-06 Safety reports never shareable publicly (circle only)
- [ ] V-07 Reward when someone joins from your share (pay on activation)
- [ ] V-08 "Today in [area]" generated daily
- [ ] V-09 Live counters ("312 neybors · 38 active now") on map and cards
- [ ] V-10 Track shares → visits → joins → active users

---

## Phase 9: Growth features

- [ ] R-01 First-time visitor mode: see your area without signing up; join only to post, buy or set up SOS
- [ ] R-02 First-time tour (3 steps)
- [ ] R-03 Quiet-area state: honest, useful public info, invite and "Set up my estate"
- [ ] R-04 Estate launch kit: create the estate community, rules, QR poster for the gate
- [ ] R-05 No-network mode: last map, "still sending" items, SOS by SMS
- [ ] R-06 Voice posting in English, Pidgin, Yoruba, Igbo, Hausa
- [ ] R-07 Analytics: activation, day-1/7/30 return, invite conversion, active residents per area
- [ ] R-08 Community ambassador tools
- [ ] R-09 Notification settings: categories, quiet hours, frequency

---

## Phase 10: Ads, billboards and payouts

**Moved up (owner, 2026-10-12, inspired by Lagos Life):** map ads in all three formats, paid with HuudCredit or naira through **Bachs (bachs.io), not Paystack**. Server done (1d7abe1); app screens done 2026-10-12 (/ads hub, /ads/new booking, /ads/wall, /ads/mine, /admin/ads, billboards + sponsored pins layer `useMapAds`, design-kit demo). Billboards show on the map home (`/huud`) since 2026-10-15.

- [ ] 🟡 A-01 (server 1d7abe1: Ad model, 2 billboards / 3 sponsored pins per ~1 km cell, 12x12 wall per LGA, 30-min holds, moderation, expiry; app screens + map layer done 2026-10-12; on the map home 2026-10-15; left: Bachs keys + prices) Billboard spots on the map (limited per area), booking flow, moderation queue, "Ad" label, night glow; **ad wall of plots per area** (Lagos Life sea plots)
- [ ] 🟡 A-02 (server: HuudCredit atomic spend; Bachs hosted checkout + signed webhook; needs owner Bachs account + BACHS_API_KEY / BACHS_WEBHOOK_SECRET in Secrets Manager; prices to confirm) Pay for ads with HuudCredit or naira (**Bachs**)
- [ ] 🟡 A-07 **Feed ads, like X's promoted posts** (owner, 2026-10-15). Plan and status:
  - [x] New ad type **Feed post**: business name, up to 280 characters, optional picture (uploaded in the app; server only accepts our Cloudinary uploads), optional button (Visit / Shop now / Call / Book / Learn more, needs a link), reach **my area / my state / all Nigeria**
  - [x] Price (to confirm): ₦2,000 or 600 HuudCredit a week for your area; ×4 for your state (₦8,000); ×15 for all Nigeria (₦30,000)
  - [x] Server: `GET /ads/feed?lga&state` returns live feed posts for the area, state and Nigeria-wide, plus the **street ads** (billboards, sponsored pins) of the person's LGA, random order, max 6 per load; same booking, payment, review, refunds and expiry as map ads; tests
  - [x] App: sponsored cards in the feed (first after 3 posts, then every 6; each once; **never next to a safety or emergency post**); "Sponsored" label; hide (X) remembered on the device; one view per visit when half on screen, taps counted; booking screen, preview, moderator view, ads page
  - [x] Server deployed 2026-10-15 (ea98b5f): /ads/feed live, feed post prices live; event pins now open the event page
  - [x] Owner confirmed feed post prices (2026-10-15): ₦2,000 / ₦8,000 / ₦30,000 a week
  - [ ] Next: sponsored cards in Gist and Marketplace lists; "Report this ad"; per-person limit across visits; reach numbers on My ads
- [ ] A-03 Buy HuudCredit with naira (one way in)
- [ ] 🟡 A-04 (sponsored pins in Market/Work/Events done on the server) Sponsored pins, sponsored Gist cards, featured services, boosted events
- [ ] A-05 Business profile and ad dashboard (views, taps)
- [ ] A-06 ⛔ Legal check with a Nigerian fintech/tax lawyer (payouts, withholding tax, AML records)
- [ ] A-07 Contributor programme: eligibility, monthly pool from ad revenue, split by verified Impact
- [ ] A-08 Payouts in naira to verified bank accounts (minimum ₦5,000) or as HuudCredit with a bonus
- [ ] A-09 Never pay for safety, SOS or crime content (enforced in code)

---

## Phase 11: Quality, performance, accessibility

- [ ] Q-01 Automated tests for every new server feature (keep the suite green)
- [ ] Q-02 App tests for the new components and flows
- [ ] Q-03 End-to-end smoke test of main journeys (join, post, buy, chat, SOS, share)
- [ ] Q-04 Performance budget per screen; image and map caching
- [ ] Q-05 Accessibility: contrast, touch targets, screen reader labels, reduced motion
- [ ] Q-06 Security review of new features (billboards, gifting, payouts, sharing)
- [ ] Q-07 Load test the API (map, radar, chat) before launch
- [ ] Q-08 Error monitoring (Sentry) on app and server
- [ ] Q-09 Test in the browser on 3 real low-end Android phones and 1 iPhone (Chrome, Safari, Opera)
- [ ] Q-10 Show the clickable mockup to 5–10 people in Lagos; fix what confuses them

---

## Phase 12: PWA, works from a link with no download

**Goal:** someone taps a link on WhatsApp and is using NeyborHuud in seconds, in their browser, on any phone.

- [ ] P-01 Opens straight from any shared link (`neyborhuud.com/somolu`, item, event, invite) with no sign-up wall (see R-01)
- [ ] P-02 Fast first load on 3G: small first download, map and images load after the first screen, under 3 s to something useful
- [ ] P-03 Works on cheap Android phones and older iPhones (Chrome, Safari, Opera Mini fallback page)
- [ ] P-04 Service worker: offline map of last area, queued posts ("still sending"), cached Gist
- [ ] P-05 Optional "Add NeyborHuud to your home screen" prompt after real use (never on first visit); app icon and splash
- [ ] P-06 Web push notifications (Android browsers; iPhone only after Add to home screen, iOS 16.4+), with permission asked at the right moment
- [ ] P-07 Location in the browser: clear permission screen; safe trip and SOS work while the page is open; explain the limits honestly
- [ ] P-08 SOS by SMS link when there's no data (pre-filled SMS to guardians)
- [ ] P-09 Low-data mode switch (flat map, no animation, smaller images)
- [ ] P-10 Share sheet uses the phone's native share (Web Share API) with WhatsApp first, fallback buttons otherwise
- [ ] P-11 Camera and voice notes from the browser (photo upload, hold-to-talk)
- [ ] P-12 PWA checks pass (Lighthouse PWA and performance) on every release

## Phase 13: Pilot and launch

- [ ] X-01 Pick one estate or street for the pilot; recruit 5–10 organisers
- [ ] X-02 Onboard residents with the estate kit and QR posters
- [ ] X-03 Watch the metrics weekly (activation, returns, invites, issues resolved)
- [ ] X-04 Interview people who stay, leave and never finish joining
- [ ] X-05 Fix the top problems from the pilot
- [ ] X-06 Expand to neyboring streets with active organisers
- [ ] X-07 Public launch plan (share cards, Area Champion, Huud of the Week)
- [ ] X-08 Go / no-go review against the pilot numbers

---

## Phase 14: Store apps (later, optional)

Only if the PWA hits limits we can't work around (for example background location for long safe trips, or iPhone push for users who won't add to home screen). Android already has a Capacitor project; iOS does not.

- [ ] N-01 Decide if store apps are needed, based on pilot data
- [ ] N-02 Android build from the same code (Capacitor)
- [ ] N-03 iOS project (Capacitor) and build
- [ ] N-04 Background location and native push
- [ ] N-05 Store listings, privacy forms, screenshots
- [ ] N-06 Google Play and App Store release

---

## Decisions log

| Date | Decision |
|---|---|
| 2026-10-09 | Server decides everything about trust; the app is never trusted |
| 2026-10-10 | Home becomes the live map under the real sky (Lagos Life style, light theme) |
| 2026-10-10 | Gist is the feed; bottom bar: My Huud · Gist · ➕ · Chats · Sentinel |
| 2026-10-10 | Nigerian everyday English by default; plain wording for safety and money |
| 2026-10-10 | Currency name: **HuudCredit** |
| 2026-10-10 | Two meters: Impact + HuudCredit; 6-level ladder; pay on confirmation |
| 2026-10-10 | Billboards on the map (HuudCredit or naira); gifting with limits |
| 2026-10-12 | Map ads in three formats (billboards, Ad Wall plots, sponsored pins); naira through **Bachs**, not Paystack |
| 2026-10-12 | Idea parked: HuudCredit as a discount coin (owner deferred; revisit before launch) |
| 2026-10-15 | Feed ads like X: sponsored posts (area / state / all Nigeria) and the area's street ads shown in the feed; never next to safety posts |
| 2026-10-15 | Bottom bar: floating light pill with raised ➕ (owner's reference); top bar clears the notch |
| 2026-10-15 | **Gist removed; Feed replaces it.** Feed top = the mockup's slim live sky; the hero, Pulse, greeting, Sentinel and report move to My Huud; swipe up on the map sheet for the Feed, down on the Feed's sky for the map |
| 2026-10-10 | No trading or selling HuudCredit between users; payouts only through the contributor programme, after legal review |
| 2026-10-10 | Safety reports never shared publicly and never paid in cash |
| 2026-10-10 | **PWA first**: no download needed; store apps later and optional |
| 2026-10-17 | iPhone home-screen app: the strip under the bottom bar stays (owner). It comes from iOS shrinking the app by the status-bar height; the only fixes are the full-screen status bar (white clock) or a store app (Phase 14) |
| 2026-10-10 | Fonts: **Nunito** (headings) + **Nunito Sans** (text), Noto Sans fallback. Snapchat's fonts (Avenir Next, Graphik) are paid; tested 19 free fonts for ₦ and Nigerian letters |
| 2026-10-10 | Phase 1 before Phase 2; AWS Region eu-west-2 (London) |
