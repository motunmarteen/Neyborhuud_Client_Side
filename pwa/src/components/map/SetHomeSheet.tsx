'use client';

/**
 * "Where's your home?" for a member who has no home area yet (owner 2026-12-08). A few early
 * accounts were saved before their home area was, so they saw "No neighbours here yet" and no
 * local news. Shown on My Huud when they open the app; "Later" hides it until the next visit.
 * Same choices as joining: use my location, or State, local government and area from a list.
 */

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { nhToast as toast } from '@/lib/toast';
import apiClient from '@/lib/api-client';
import { diasporaService } from '@/services/diaspora.service';
import { AppBottomSheet } from '@/components/ui/AppBottomSheet';

const SELECT =
  'min-h-12 w-full rounded-2xl border border-line bg-white px-4 pr-3 text-[15px] font-semibold text-navy outline-none focus:border-primary disabled:opacity-60';

type Spot = { latitude: number; longitude: number; state?: string; lga?: string; neighborhood?: string; ward?: string; resolutionSource: 'gps' | 'list' };

export function SetHomeSheet({ open, onLater, onSaved }: { open: boolean; onLater: () => void; onSaved: (lga: string) => void }) {
  const qc = useQueryClient();
  const [state, setState] = useState('');
  const [lga, setLga] = useState('');
  const [area, setArea] = useState('');
  const [busy, setBusy] = useState<'gps' | 'list' | null>(null);
  const statesQ = useQuery({ queryKey: ['geo-lgas'], queryFn: diasporaService.lgas, staleTime: Infinity, enabled: open });
  const areasQ = useQuery({
    queryKey: ['geo-areas', state, lga],
    queryFn: () => diasporaService.areas(state, lga),
    staleTime: Infinity,
    enabled: open && !!state && !!lga,
  });
  const lgaList = statesQ.data?.find((s) => s.state === state)?.lgas ?? [];
  const areas = areasQ.data?.areas ?? [];

  const save = async (spot: Spot, how: 'gps' | 'list') => {
    setBusy(how);
    try {
      const res = await apiClient.post<{ lga: string; state: string }>('/auth/location/set-home', { location: spot });
      if (!res.success) throw new Error(res.message || 'Could not save your home area');
      await qc.invalidateQueries({ queryKey: ['currentUser'] });
      const name = res.data?.lga ?? spot.lga ?? 'your area';
      toast.success(`Home set to ${name}. Welcome to your Huud!`);
      onSaved(name);
    } catch (err) {
      const e = err as { message?: string; response?: { data?: { message?: string } } };
      toast.error(e.response?.data?.message || e.message || 'Could not save your home area. Please try again.');
    } finally {
      setBusy(null);
    }
  };

  const useLocation = () => {
    if (!('geolocation' in navigator)) {
      toast.info('Could not find your location', 'Please choose your area from the list below.');
      return;
    }
    setBusy('gps');
    navigator.geolocation.getCurrentPosition(
      (pos) => void save({ latitude: pos.coords.latitude, longitude: pos.coords.longitude, resolutionSource: 'gps' }, 'gps'),
      (err) => {
        setBusy(null);
        toast.info(err.code === 1 ? 'Location is off for NeyborHuud' : 'Could not find your location', 'Please choose your area from the list below.');
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 5 * 60_000 },
    );
  };

  const useList = () => {
    const l = lgaList.find((x) => x.name === lga);
    if (!state || !l) return;
    const a = areas.find((x) => x.name === area) ?? null;
    const centre = a ? { lat: a.lat, lng: a.lng } : areasQ.data?.centre ?? { lat: l.lat, lng: l.lng };
    void save(
      {
        latitude: centre.lat,
        longitude: centre.lng,
        state,
        lga,
        ...(a ? { neighborhood: a.name } : {}),
        ...(a?.kind === 'ward' ? { ward: a.name } : {}),
        resolutionSource: 'list',
      },
      'list',
    );
  };

  return (
    <AppBottomSheet open={open} onClose={onLater} title="Where’s your home?" showClose={false}>
      <div className="flex flex-col gap-3 pb-2">
        <p className="text-sm text-navy">
          Choose your home area so you see your neighbours, local news and safety alerts. Others only ever see your area, never your exact spot.
        </p>
        <button
          type="button"
          onClick={useLocation}
          disabled={!!busy}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-line bg-white px-4 text-[15px] font-bold text-navy disabled:opacity-60"
        >
          <span aria-hidden className="material-symbols-outlined text-[20px]">
            my_location
          </span>
          {busy === 'gps' ? 'Finding you…' : 'I’m at home now: use my location'}
        </button>
        <p className="text-center text-xs font-bold text-muted">or choose it from the list</p>
        <select
          className={SELECT}
          aria-label="State"
          value={state}
          onChange={(e) => {
            setState(e.target.value);
            setLga('');
            setArea('');
          }}
          disabled={!statesQ.data || !!busy}
        >
          <option value="">{statesQ.isError ? 'Could not load. Close and try again.' : statesQ.data ? 'Choose a state' : 'Loading…'}</option>
          {(statesQ.data ?? []).map((s) => (
            <option key={s.state} value={s.state}>
              {s.state === 'Federal Capital Territory' ? 'FCT (Abuja)' : s.state}
            </option>
          ))}
        </select>
        <select
          className={SELECT}
          aria-label="Local government"
          value={lga}
          onChange={(e) => {
            setLga(e.target.value);
            setArea('');
          }}
          disabled={!state || !!busy}
        >
          <option value="">{state ? 'Choose a local government' : 'Choose a state first'}</option>
          {lgaList.map((l) => (
            <option key={l.name} value={l.name}>
              {l.label ?? l.name}
            </option>
          ))}
        </select>
        <select className={SELECT} aria-label="LCDA or area" value={area} onChange={(e) => setArea(e.target.value)} disabled={!lga || areasQ.isLoading || !!busy}>
          <option value="">{!lga ? 'Choose a local government first' : areasQ.isLoading ? 'Loading…' : 'Not sure? The whole local government is fine'}</option>
          {areas.map((a) => (
            <option key={`${a.kind}:${a.name}`} value={a.name}>
              {a.kind === 'lcda' ? `${a.name} LCDA` : a.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={useList}
          disabled={!state || !lga || areasQ.isLoading || !!busy}
          className="min-h-12 rounded-full bg-primary px-4 text-[15px] font-bold text-white disabled:opacity-50"
        >
          {busy === 'list' ? 'Saving…' : 'This is my home area'}
        </button>
        <p className="text-xs text-muted">Live outside Nigeria? Choose where your family lives. Nobody will see that you live abroad.</p>
        <button type="button" onClick={onLater} disabled={!!busy} className="min-h-10 text-sm font-bold text-muted">
          Later
        </button>
      </div>
    </AppBottomSheet>
  );
}
