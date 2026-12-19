'use client';

/**
 * Join NeyborHuud on the live map (owner 2026-10-18: "short sheet, email for now"; mockup
 * "Join your neybors"). Replaces the old /signup page, which had its own flat map.
 *
 *   0. Where do you live now? Two big buttons, "In Nigeria" and "Outside Nigeria" (owner
 *      2026-12-04: people abroad could not find a street with a pin). The country we detect only
 *      highlights one; the person always chooses.
 *   1a. In Nigeria: "How should we find your home?" Use my location, or choose from a list.
 *       Location opens its own page: "Is this your street?" with one button (owner 2026-12-18);
 *       if the phone can't find them, that page says so and offers the list.
 *   1b. Outside Nigeria: State, then Local Government, then LCDA or area. No map pin.
 *   2. You: surname, middle (other) name, first name, email, password; your @name is made for you (you can change it);
 *      the invite code from the link is kept.
 * The account opens straight away. The email code comes later (welcome quest), so nobody is
 * stuck if an email is slow. "Continue with Google" shows only once Google sign-in keys exist.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import type * as maplibregl from 'maplibre-gl';
import { toast } from 'sonner';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { diasporaService } from '@/services/diaspora.service';
import { authService } from '@/services/auth.service';
import { useEmailValidation, useUsernameValidation } from '@/hooks/useEmailValidation';
import { evaluatePasswordPolicy } from '@/lib/passwordPolicy';
import { PasswordStrengthMeter } from '@/components/PasswordStrengthMeter';
import { LEGAL_LINKS } from '@/components/legal/LegalDocumentPage';
import { GoogleJoinButton, googleSignInEnabled } from '@/components/auth/GoogleJoinButton';
import type { AreaWelcome } from '@/hooks/useAreaWelcome';
import { loadNetCountry } from '@/lib/netCountry';
import { joinHint } from '@/lib/joinHint';
import { emailDomainChoices, suggestEmail, withDomain } from '@/lib/emailTypo';
import { countryName, inNigeria } from '@/lib/nigeriaOutline';

/** From this zoom the map shows streets clearly enough to pick a home. */
const HOME_ZOOM = 15;

type Props = {
  map: maplibregl.Map | null;
  area: AreaWelcome | null;
  refCode: string | null;
  /** Find the person; done says whether it worked (denied = location switched off). */
  onLocate: (done: (ok: boolean, denied?: boolean) => void) => void;
  locating?: boolean;
  onClose: () => void;
};

function suggestName(first: string): string {
  const base = first.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'neybor';
  return `${base.length < 3 ? `${base}nh` : base}${Math.floor(100 + Math.random() * 900)}`;
}

const INPUT =
  'min-h-12 w-full rounded-2xl border border-line bg-white px-4 text-[15px] font-semibold text-navy outline-none placeholder:text-faint focus:border-primary';

export function JoinSheet({ map, area, refCode, onLocate, onClose }: Props) {
  const qc = useQueryClient();
  const [step, setStep] = useState<'where' | 'how' | 'street' | 'list' | 'you'>('where');
  // Use my location: finding, found (confirm the street), or could not (offer the list).
  const [find, setFind] = useState<'finding' | 'found' | 'failed' | 'denied'>('finding');
  // Home chosen from the list (State, LGA, area) instead of the map pin.
  const [picked, setPicked] = useState<{ state: string; lga: string; area: string | null; ward: boolean } | null>(null);
  const [pickState, setPickState] = useState('');
  const [pickLga, setPickLga] = useState('');
  const [pickArea, setPickArea] = useState('');
  const statesQ = useQuery({ queryKey: ['geo-lgas'], queryFn: diasporaService.lgas, staleTime: Infinity, enabled: step === 'list' });
  const areasQ = useQuery({
    queryKey: ['geo-areas', pickState, pickLga],
    queryFn: () => diasporaService.areas(pickState, pickLga),
    staleTime: Infinity,
    enabled: step === 'list' && !!pickState && !!pickLga,
  });
  const lgaList = statesQ.data?.find((s) => s.state === pickState)?.lgas ?? [];
  const [home, setHome] = useState<{ lat: number; lng: number } | null>(null);
  const [zoom, setZoom] = useState(() => map?.getZoom() ?? 0);
  const [first, setFirst] = useState('');
  const [surname, setSurname] = useState('');
  const [middle, setMiddle] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [username, setUsername] = useState('');
  const [editName, setEditName] = useState(false);
  const [invite, setInvite] = useState(refCode ?? '');
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  // Weak network: the Join request is being tried again (2026-12-19).
  const [retrying, setRetrying] = useState(false);
  // The phone's password manager filled in a password it made up: show it so the person can
  // keep a copy for other phones (people who used one did not know their password).
  const [phoneMadePw, setPhoneMadePw] = useState(false);
  // Diaspora mode (owner 2026-12-03): joining from abroad. Private, never shown to anyone else.
  const [abroad, setAbroad] = useState(false);
  const [fromCountry, setFromCountry] = useState<string | null>(null);
  const [mapInNigeria, setMapInNigeria] = useState(true);
  useEffect(() => {
    let live = true;
    void loadNetCountry().then((c) => {
      if (!live || !c || c === 'NG') return;
      setFromCountry(c);
    });
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    if (!map) return;
    const check = () => {
      const c = map.getCenter();
      const ok = inNigeria(c.lat, c.lng);
      setMapInNigeria(ok);
    };
    check();
    map.on('moveend', check);
    return () => {
      map.off('moveend', check);
    };
  }, [map]);
  const emailCheck = useEmailValidation({ debounceMs: 600, checkAvailability: true });
  const nameCheck = useUsernameValidation({ debounceMs: 500, checkAvailability: true });

  useEffect(() => {
    if (!map) return;
    const on = () => setZoom(map.getZoom());
    on();
    map.on('zoomend', on);
    return () => {
      map.off('zoomend', on);
    };
  }, [map]);

  // The sheet covers the bottom of the screen, so the map's centre (where the home pin is
  // read from) moves up into the part you can see, and the pin is drawn there.
  const sheetRef = useRef<HTMLElement | null>(null);
  const [pinAt, setPinAt] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => {
    if (!map || step !== 'street') return;
    const place = () => {
      const p = map.project(map.getCenter());
      const r = map.getContainer().getBoundingClientRect();
      setPinAt({ x: r.left + p.x, y: r.top + p.y });
    };
    const pad = () => {
      const sheetTop = sheetRef.current?.getBoundingClientRect().top ?? window.innerHeight * 0.55;
      const r = map.getContainer().getBoundingClientRect();
      // Keep the pin below the top chrome and the sky band, above the sheet.
      map.setPadding({ top: 230, bottom: Math.max(0, r.bottom - sheetTop + 24), left: 0, right: 0 });
      place();
    };
    pad();
    map.on('move', place);
    window.addEventListener('resize', pad);
    return () => {
      map.off('move', place);
      window.removeEventListener('resize', pad);
      map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
    };
  }, [map, step]);

  useEffect(() => {
    // Phone keyboards add a space after the email; it must not count as a mistake.
    emailCheck.validate(email.trim());
  }, [email]); // eslint-disable-line react-hooks/exhaustive-deps

  // Make an @name from the first name (until they edit it themselves).
  useEffect(() => {
    if (!editName && first.trim().length >= 2) setUsername(suggestName(first));
  }, [first, editName]);
  useEffect(() => {
    nameCheck.validate(username);
  }, [username]); // eslint-disable-line react-hooks/exhaustive-deps
  // A taken suggestion gets new digits automatically.
  useEffect(() => {
    if (!editName && nameCheck.status === 'taken' && first.trim().length >= 2) setUsername(suggestName(first));
  }, [nameCheck.status, editName, first]);

  // Addresses often come in capitals ("SHOFUNDE"): show them as names.
  const nice = (s: string) => (s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_m, a: string, b: string) => a + b.toUpperCase()) : s);
  const areaName = area?.neighbourhood && area.lga ? `${nice(area.neighbourhood)}, ${area.lga}` : area?.lga ?? null;
  const policy = useMemo(() => evaluatePasswordPolicy(password, { email, username }), [password, email, username]);
  const nameOk = nameCheck.status === 'valid';
  const emailOk = emailCheck.status === 'valid';
  const ready = first.trim().length >= 2 && surname.trim().length >= 2 && emailOk && nameOk && policy.ok && agree && !busy;

  const hint = joinHint({ surname, first, email: emailCheck, username: nameCheck, password: policy, agree });
  const emailFix = suggestEmail(email);
  const domainChoices = emailDomainChoices(email);

  // Owner 2026-12-18: "Use my location" and "This is my street" side by side confused people.
  // Now: choose how (location or list), then a page of its own that asks "Is this your street?".
  const findMe = () => {
    setFind('finding');
    setStep('street');
    onLocate((ok, denied) => setFind(ok ? 'found' : denied ? 'denied' : 'failed'));
  };
  const confirmStreet = () => {
    if (!map) return;
    if (zoom < HOME_ZOOM - 1) {
      map.flyTo({ center: map.getCenter(), zoom: HOME_ZOOM + 0.5, essential: true });
      return;
    }
    const c = map.getCenter();
    setHome({ lat: c.lat, lng: c.lng });
    setPicked(null);
    setStep('you');
  };

  const choose = (outside: boolean) => {
    setAbroad(outside);
    setStep(outside ? 'list' : 'how');
  };

  // From the list: a ward has its own point; an LCDA or "the whole LGA" uses the LGA centre.
  const pickFromList = () => {
    const lga = lgaList.find((l) => l.name === pickLga);
    if (!pickState || !lga) return;
    const a = areasQ.data?.areas.find((x) => x.name === pickArea) ?? null;
    const centre = areasQ.data?.centre ?? { lat: lga.lat, lng: lga.lng };
    setHome(a ? { lat: a.lat, lng: a.lng } : centre);
    setPicked({ state: pickState, lga: pickLga, area: a?.name ?? null, ward: a?.kind === 'ward' });
    setStep('you');
  };
  const homeLga = picked ? picked.lga : area?.lga ?? null;

  const join = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready || !home) return;
    setBusy(true);
    setRetrying(false);
    try {
      const payload: Record<string, unknown> = {
        username: username.trim(),
        email: email.trim().toLowerCase(),
        password,
        firstName: first.trim(),
        lastName: surname.trim(),
        ...(middle.trim() ? { middleName: middle.trim() } : {}),
        agreeToTerms: true,
        agreeToPrivacy: true,
        consentMarketing: false,
        consentAnalytics: false,
        consentThirdParty: false,
        location: picked
          ? {
              latitude: home.lat,
              longitude: home.lng,
              lga: picked.lga,
              state: picked.state,
              ...(picked.area ? { neighborhood: picked.area } : {}),
              ...(picked.area && picked.ward ? { ward: picked.area } : {}),
              resolutionSource: 'list',
            }
          : {
              latitude: home.lat,
              longitude: home.lng,
              ...(area?.lga ? { lga: area.lga } : {}),
              ...(area?.state ? { state: area.state } : {}),
              ...(area?.neighbourhood ? { neighborhood: area.neighbourhood } : {}),
              resolutionSource: 'map_pin',
            },
        livesAbroad: abroad,
      };
      if (invite.trim()) payload.referralCode = invite.trim();
      const res = await authService.register(payload as unknown as import('@/types/api').RegisterPayload, () => setRetrying(true));
      if (!res.success) throw new Error(res.message || 'Could not create your account');
      await qc.invalidateQueries({ queryKey: ['currentUser'] });
      toast.success(
        abroad
          ? `Welcome, ${first.trim()}! You're now following ${homeLga ?? 'home'} 🎉`
          : `Welcome to ${homeLga ?? 'your Huud'}, ${first.trim()}! 🎉`,
      );
      onClose();
    } catch (err) {
      const e2 = err as { message?: string; response?: { status?: number; data?: { message?: string } } };
      const noAnswer = !e2.response || [502, 503, 504].includes(e2.response.status ?? 0);
      toast.error(
        noAnswer
          ? "Your connection is too weak right now. Everything you typed is still here: tap Join free again when you have better signal."
          : e2.response?.data?.message || e2.message || 'Could not create your account. Please try again.',
        { duration: 8000 },
      );
    } finally {
      setBusy(false);
      setRetrying(false);
    }
  };

  // Drawn on the page body: the sheet card is animated with a transform, which would pin a
  // "fixed" element to the card instead of the screen.
  const pinPortal =
    step === 'street' && find === 'found' && typeof document !== 'undefined'
      ? createPortal(
        <div
          className="pointer-events-none fixed z-20 -translate-x-1/2 -translate-y-full"
          style={pinAt ? { left: pinAt.x, top: pinAt.y } : { left: '50%', top: '35%' }}
          aria-hidden="true"
        >
          <div className="flex flex-col items-center">
            <span className="mb-1 rounded-full bg-navy px-3 py-1 text-xs font-extrabold text-white shadow-lg">My home</span>
            <svg width="34" height="44" viewBox="0 0 24 31" className="drop-shadow-[0_6px_10px_rgba(29,36,51,0.35)]">
              <path d="M12 30s10-9.3 10-17A10 10 0 0 0 2 13c0 7.7 10 17 10 17z" fill="#00B82E" stroke="#fff" strokeWidth="2" />
              <circle cx="12" cy="12.5" r="3.6" fill="#fff" />
            </svg>
          </div>
        </div>,
          document.body,
        )
      : null;

  const header = (id: string, title: string, back?: () => void) => (
    <div className="flex items-start justify-between gap-2">
      <div>
        <p className="text-[13px] font-bold text-brand-green-dark">Join free{step === 'where' ? '' : ' · step 1 of 2'}</p>
        <h2 id={id} className="font-heading text-xl font-black text-navy">
          {title}
        </h2>
      </div>
      <div className="flex gap-2">
        {back ? (
          <button type="button" onClick={back} className="min-h-10 whitespace-nowrap rounded-full bg-background px-3 text-sm font-bold text-navy">
            ← Back
          </button>
        ) : null}
        <button type="button" onClick={onClose} aria-label="Close" className="grid h-10 w-10 place-items-center rounded-full bg-background text-navy">
          ✕
        </button>
      </div>
    </div>
  );
  const loginLine = (
    <p className="text-center text-sm font-semibold text-muted">
      Already a member?{' '}
      <Link href="/login" className="font-bold text-brand-green-dark">
        Log in
      </Link>
    </p>
  );

  if (step === 'where') {
    const guessAbroad = !!fromCountry;
    const big = (on: boolean) =>
      `flex w-full items-center gap-4 rounded-[22px] border-2 bg-white px-4 py-4 text-left ${on ? 'border-primary shadow-[0_4px_14px_rgba(0,184,46,0.18)]' : 'border-line'}`;
    return (
      <section aria-labelledby="join-where-h" className="flex flex-col gap-3">
        {header('join-where-h', 'Where do you live now?')}
        <button type="button" onClick={() => choose(false)} className={big(!guessAbroad)}>
          <span aria-hidden className="text-3xl">🏠</span>
          <span className="min-w-0 flex-1">
            <span className="block text-[17px] font-black text-navy">In Nigeria</span>
            <span className="block text-sm text-muted">Put a pin on your street, or choose your area from a list</span>
          </span>
          <span aria-hidden className="text-xl text-muted">›</span>
        </button>
        <button type="button" onClick={() => choose(true)} className={big(guessAbroad)}>
          <span aria-hidden className="text-3xl">🌍</span>
          <span className="min-w-0 flex-1">
            <span className="block text-[17px] font-black text-navy">Outside Nigeria</span>
            <span className="block text-sm text-muted">Choose your state and area back home. Follow its news and alerts from anywhere.</span>
          </span>
          <span aria-hidden className="text-xl text-muted">›</span>
        </button>
        {guessAbroad ? (
          <p className="text-center text-xs font-semibold text-muted">
            It looks like you&apos;re in {countryName(fromCountry) ?? 'another country'} right now. Nobody else will see this.
          </p>
        ) : null}
        {loginLine}
      </section>
    );
  }

  if (step === 'list') {
    const SELECT = `${INPUT} pr-3`;
    const areas = areasQ.data?.areas ?? [];
    return (
      <section aria-labelledby="join-list-h" className="flex flex-col gap-3">
        {header('join-list-h', abroad ? 'Where’s home in Nigeria?' : 'Choose your area', () => setStep(abroad ? 'where' : 'how'))}
        <p className="text-sm text-navy">
          {abroad
            ? 'Choose the place you want to follow, like where your family lives. You’ll see its news and safety alerts as they happen. Nobody will see that you live abroad.'
            : 'Choose your state, local government and area.'}
        </p>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-bold text-navy">State</span>
          <select
            className={SELECT}
            value={pickState}
            onChange={(e) => {
              setPickState(e.target.value);
              setPickLga('');
              setPickArea('');
            }}
            disabled={!statesQ.data}
          >
            <option value="">{statesQ.isError ? 'Could not load. Close and try again.' : statesQ.data ? 'Choose a state' : 'Loading…'}</option>
            {(statesQ.data ?? []).map((s) => (
              <option key={s.state} value={s.state}>
                {s.state === 'Federal Capital Territory' ? 'FCT (Abuja)' : s.state}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-bold text-navy">Local Government</span>
          <select
            className={SELECT}
            value={pickLga}
            onChange={(e) => {
              setPickLga(e.target.value);
              setPickArea('');
            }}
            disabled={!pickState}
          >
            <option value="">{pickState ? 'Choose a local government' : 'Choose a state first'}</option>
            {lgaList.map((l) => (
              <option key={l.name} value={l.name}>
                {l.label ?? l.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-bold text-navy">LCDA or area</span>
          <select className={SELECT} value={pickArea} onChange={(e) => setPickArea(e.target.value)} disabled={!pickLga || areasQ.isLoading}>
            <option value="">
              {!pickLga ? 'Choose a local government first' : areasQ.isLoading ? 'Loading…' : 'Not sure? The whole local government is fine'}
            </option>
            {areas.map((a) => (
              <option key={`${a.kind}:${a.name}`} value={a.name}>
                {a.kind === 'lcda' ? `${a.name} LCDA` : a.name}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={pickFromList}
          disabled={!pickState || !pickLga || areasQ.isLoading}
          className="min-h-12 rounded-full bg-primary px-4 text-[15px] font-bold text-white disabled:opacity-50"
        >
          {abroad ? 'Follow this place' : 'This is my area'}
        </button>
        {loginLine}
      </section>
    );
  }

  if (step === 'how') {
    return (
      <section aria-labelledby="join-how-h" className="flex flex-col gap-3">
        {header('join-how-h', 'How should we find your home?', () => setStep('where'))}
        <button type="button" onClick={findMe} className="flex w-full items-center gap-4 rounded-[22px] border-2 border-line bg-white px-4 py-4 text-left border-primary shadow-[0_4px_14px_rgba(0,184,46,0.18)]">
          <span aria-hidden className="text-3xl">📍</span>
          <span className="min-w-0 flex-1">
            <span className="block text-[17px] font-black text-navy">Use my location</span>
            <span className="block text-sm text-muted">Best if you are at home now. Your phone finds your street for you.</span>
          </span>
          <span aria-hidden className="text-xl text-muted">›</span>
        </button>
        <button type="button" onClick={() => setStep('list')} className="flex w-full items-center gap-4 rounded-[22px] border-2 border-line bg-white px-4 py-4 text-left">
          <span aria-hidden className="text-3xl">📋</span>
          <span className="min-w-0 flex-1">
            <span className="block text-[17px] font-black text-navy">Choose from a list</span>
            <span className="block text-sm text-muted">Pick your state, local government and area. Works from anywhere.</span>
          </span>
          <span aria-hidden className="text-xl text-muted">›</span>
        </button>
        <p className="text-center text-xs font-semibold text-muted">Only you see your exact home. Neybors only see your area.</p>
        {loginLine}
      </section>
    );
  }

  if (step === 'street') {
    const MAIN = 'inline-flex min-h-12 w-full items-center justify-center rounded-full bg-primary px-4 text-[15px] font-bold text-white disabled:opacity-50';
    const SIDE = 'min-h-10 w-full rounded-full border border-line bg-white px-4 text-[15px] font-bold text-navy';
    const toList = (
      <button type="button" onClick={() => setStep('list')} className={find === 'found' ? SIDE : MAIN}>
        Choose from a list {find === 'found' ? 'instead' : ''}
      </button>
    );
    let title = 'Finding your street…';
    let body: React.ReactNode = (
      <p className="flex items-center gap-3 text-sm text-navy" aria-live="polite">
        <span aria-hidden className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
        If your phone asks, tap Allow. This takes a few seconds.
      </p>
    );
    let actions: React.ReactNode = toList;
    if (find === 'found' && !mapInNigeria) {
      title = 'You are outside Nigeria right now';
      body = <p className="text-sm text-navy">Your phone says you are not in Nigeria at the moment. Choose your home area from the list instead.</p>;
    } else if (find === 'found') {
      title = 'Is this your street?';
      body = (
        <>
          <p className="rounded-2xl bg-green-soft px-4 py-3 text-[15px] font-bold text-navy" aria-live="polite">
            📍 {areaName ?? 'Finding the area name…'}
          </p>
          <p className="text-sm text-navy">
            The green pin shows your home. Not quite right? Drag the map until the pin sits on your home. Only you see this spot.
          </p>
        </>
      );
      actions = (
        <>
          <button type="button" onClick={confirmStreet} className={MAIN}>
            {zoom < HOME_ZOOM - 1 ? 'Zoom in to my street' : 'Yes, this is my street'}
          </button>
          {toList}
        </>
      );
    } else if (find === 'failed' || find === 'denied') {
      title = 'We could not find you';
      body = (
        <p className="text-sm text-navy">
          {find === 'denied'
            ? 'Location is switched off for this site. No problem: choose your area from a list. It only takes a moment.'
            : 'Your phone could not tell us where you are right now. Choose your area from a list, or try again.'}
        </p>
      );
      actions = (
        <>
          {toList}
          <button type="button" onClick={findMe} className={SIDE}>
            Try again
          </button>
        </>
      );
    }
    return (
      <>
        {pinPortal}
        <section ref={sheetRef} aria-labelledby="join-street-h" className="flex flex-col gap-3">
          {header('join-street-h', title, () => setStep('how'))}
          {body}
          <div className="flex flex-col gap-2">{actions}</div>
          {loginLine}
        </section>
      </>
    );
  }

  return (
    <form onSubmit={join} aria-labelledby="join-you-h" className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[13px] font-bold text-brand-green-dark">Join free · step 2 of 2</p>
          <h2 id="join-you-h" className="font-heading text-xl font-black text-navy">
            {abroad ? `Follow home${homeLga ? ` in ${homeLga}` : ''}` : `Join your neybors${homeLga ? ` in ${homeLga}` : ''}`}
          </h2>
        </div>
        <button type="button" onClick={() => setStep(picked ? 'list' : 'street')} className="min-h-10 whitespace-nowrap rounded-full bg-background px-3 text-sm font-bold text-navy">
          ← Back
        </button>
      </div>

      {googleSignInEnabled() ? (
        <>
          <GoogleJoinButton home={home} area={area} invite={invite} onDone={onClose} />
          <p className="text-center text-xs font-bold text-muted">or with email</p>
        </>
      ) : null}

      {/* Surname, Middle (other) name, First name: the order Nigerian forms use (owner 2026-12-11). */}
      <label className="flex flex-col gap-1">
        <span className="text-sm font-bold text-navy">Surname</span>
        <input className={INPUT} value={surname} onChange={(e) => setSurname(e.target.value)} autoComplete="family-name" maxLength={40} placeholder="Okafor" />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-bold text-navy">
          Middle name (other name) <span className="font-normal text-muted">optional</span>
        </span>
        <input className={INPUT} value={middle} onChange={(e) => setMiddle(e.target.value)} autoComplete="additional-name" maxLength={40} placeholder="Chiamaka" />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-bold text-navy">First name</span>
        <input className={INPUT} value={first} onChange={(e) => setFirst(e.target.value)} autoComplete="given-name" maxLength={40} placeholder="Ada" />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-bold text-navy">Email</span>
        <input className={INPUT} type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="you@example.com" />
      </label>
      {/* One tap for the ending (owner 2026-12-19): fewer typos, less typing on a phone. */}
      {!emailFix && domainChoices.length ? (
        <div className="-mt-1 flex gap-2 overflow-x-auto pb-1" aria-label="Choose your email ending">
          {domainChoices.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setEmail(withDomain(email, d))}
              className="min-h-9 shrink-0 rounded-full border border-line bg-white px-3 text-sm font-bold text-navy"
            >
              @{d}
            </button>
          ))}
        </div>
      ) : null}
      {emailCheck.deliverable === false ? (
        <p role="alert" className="text-sm font-bold text-[#B42318]">
          {emailCheck.errorMessage}
        </p>
      ) : null}
      {emailFix ? (
        <p className="text-sm text-navy" aria-live="polite">
          Did you mean{' '}
          <button type="button" onClick={() => setEmail(emailFix)} className="font-bold text-brand-green-dark underline">
            {emailFix}
          </button>
          ?
        </p>
      ) : null}
      <div className="flex flex-col gap-1">
        <label htmlFor="join-pw" className="text-sm font-bold text-navy">
          Password
        </label>
        <div className="relative">
          <input
            id="join-pw"
            className={`${INPUT} pr-20`}
            type={showPw ? 'text' : 'password'}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={password}
            onChange={(e) => {
              const v = e.target.value;
              // A whole password arriving at once, not typed: the phone suggested one.
              const kind = (e.nativeEvent as InputEvent).inputType;
              const filled = !kind || kind === 'insertReplacementText' || kind === 'insertFromPaste';
              if (filled && v.length >= 12 && v.length - password.length >= 12) {
                setPhoneMadePw(true);
                setShowPw(true);
              } else if (!v) {
                setPhoneMadePw(false);
              }
              setPassword(v);
            }}
            autoComplete="new-password"
            placeholder="8 or more characters"
          />
          <button type="button" onClick={() => setShowPw((v) => !v)} className="absolute right-2 top-1/2 min-h-9 -translate-y-1/2 rounded-full px-3 text-xs font-bold text-muted">
            {showPw ? 'Hide' : 'Show'}
          </button>
        </div>
        {phoneMadePw && password ? (
          <p className="rounded-2xl bg-[#EAF6EE] px-3 py-2 text-sm text-navy" aria-live="polite">
            Your phone made this password for you and saved it. Write it down somewhere safe as well, so you can sign in on another phone.
          </p>
        ) : null}
        {password ? <PasswordStrengthMeter password={password} email={email} username={username} /> : null}
      </div>

      {username ? (
        editName ? (
          <label className="flex flex-col gap-1">
            <span className="text-sm font-bold text-navy">Your @name</span>
            <input
              className={INPUT}
              value={username}
              onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
              maxLength={30}
              autoCapitalize="none"
            />
          </label>
        ) : (
          <p className="text-sm text-navy">
            Your @name: <b>@{username}</b>{' '}
            <button type="button" onClick={() => setEditName(true)} className="font-bold text-brand-green-dark underline">
              change
            </button>
          </p>
        )
      ) : null}

      <details open={!!invite} className="text-sm">
        <summary className="cursor-pointer font-bold text-navy">Invite code {invite ? `· ${invite}` : '(optional)'}</summary>
        <input className={`${INPUT} mt-2`} value={invite} onChange={(e) => setInvite(e.target.value.trim())} placeholder="A friend's @name" autoCapitalize="none" />
        <p className="mt-1 text-xs font-semibold text-muted">You both get 50 HuudCredit once you help a neybor or finish a deal.</p>
      </details>

      <label className="flex items-start gap-3 text-sm text-navy">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-5 w-5 accent-[#00B82E]" />
        <span>
          I agree to the{' '}
          <Link href={LEGAL_LINKS.communityRules} className="font-bold underline">
            community rules
          </Link>
          ,{' '}
          <Link href={LEGAL_LINKS.termsOfService} className="font-bold underline">
            terms
          </Link>{' '}
          and{' '}
          <Link href={LEGAL_LINKS.privacyPolicy} className="font-bold underline">
            privacy policy
          </Link>
          .
        </span>
      </label>

      <button type="submit" disabled={!ready} className="min-h-10 rounded-full bg-primary text-[15px] font-bold text-white disabled:opacity-50">
        {busy ? (retrying ? 'Weak signal, still trying…' : 'Joining…') : 'Join free'}
      </button>
      {hint ? (
        <p className="text-center text-xs font-bold text-muted" aria-live="polite">
          {hint}
        </p>
      ) : null}
      {loginLine}
    </form>
  );
}
