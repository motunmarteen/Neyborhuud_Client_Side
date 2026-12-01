'use client';

/**
 * Ride Shield part 1 (owner 2026-11-30): "I'm getting in a car" on Start a safe trip. Kind of ride,
 * plate, colour, model, driver's first name, a photo of the car, and "Is this the right car?".
 */

import { useState } from 'react';
import { toast } from 'sonner';
import { RIDE_KINDS, platesMatch, uploadCarPhoto, type Ride } from '@/lib/ride';

const FIELD = 'h-11 w-full rounded-xl bg-background px-3 text-[14px] text-navy';

/** "Is this the right car?": type the plate you see; green or red at once. */
export function PlateCheck({ booked, seen, onSeen }: { booked?: string; seen?: string; onSeen: (v: string) => void }) {
  const verdict = platesMatch(booked, seen);
  return (
    <div className="flex flex-col gap-1">
      <label className="flex flex-col gap-1 text-[14px] font-bold text-navy">
        Is this the right car? Type the plate you see on it
        <input
          value={seen ?? ''}
          onChange={(e) => onSeen(e.target.value.toUpperCase())}
          placeholder="Plate on the car"
          autoCapitalize="characters"
          maxLength={20}
          className={`${FIELD} font-normal tracking-wider`}
        />
      </label>
      {verdict === true ? (
        <p className="rounded-xl bg-green-soft px-3 py-2 text-[14px] font-bold text-brand-green-dark" role="status">
          ✓ Same plate as booked.
        </p>
      ) : verdict === false ? (
        <p className="rounded-xl bg-red-soft px-3 py-2 text-[14px] font-extrabold text-[#B42318]" role="alert">
          ⚠️ Don&apos;t get in. This is not the car you booked. Cancel the ride in your app and wait somewhere busy.
        </p>
      ) : booked ? (
        <p className="text-[12px] text-muted">Check it before you open the door.</p>
      ) : null}
    </div>
  );
}

export function RideFields({ value, onChange }: { value: Ride | null; onChange: (r: Ride | null) => void }) {
  const [uploading, setUploading] = useState(false);
  const r = value;
  const set = (patch: Partial<Ride>) => onChange({ ...(r ?? { kind: 'ride_app' }), ...patch });

  const photo = async (file?: File | null) => {
    if (!file) return;
    setUploading(true);
    try {
      set({ photoUrl: await uploadCarPhoto(file) });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "The photo didn't upload.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-white p-3 shadow-[0_2px_10px_rgba(29,36,51,0.06)]">
      <label className="flex items-center gap-3 text-[15px] font-extrabold text-navy">
        <input type="checkbox" checked={!!r} onChange={(e) => onChange(e.target.checked ? { kind: 'ride_app' } : null)} className="h-5 w-5" />
        I&apos;m getting in a car, keke or okada
      </label>
      {r ? (
        <>
          <p className="-mt-1 text-[12px] text-muted">
            Everything here is optional. Whatever you add goes to your guardians, and with your SOS if anything goes wrong.
          </p>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Kind of ride">
            {RIDE_KINDS.map((k) => (
              <button
                key={k.id}
                type="button"
                role="radio"
                aria-checked={r.kind === k.id}
                onClick={() => set({ kind: k.id })}
                className={`h-9 rounded-full px-3 text-[13px] font-bold ${r.kind === k.id ? 'bg-navy text-white' : 'bg-background text-navy'}`}
              >
                {k.label}
              </button>
            ))}
          </div>
          <label className="flex flex-col gap-1 text-[14px] font-bold text-navy">
            {r.kind === 'ride_app' ? 'Plate number shown in the ride app (optional)' : 'Plate number (optional)'}
            <span className="text-[12px] font-normal text-muted">
              Lets us check it is the right car, and tells your guardians which car you are in. Skip it if you can&apos;t see it.
            </span>
            <input
              value={r.bookedPlate ?? ''}
              onChange={(e) => set({ bookedPlate: e.target.value.toUpperCase() })}
              placeholder="e.g. LSR 123 AB"
              autoCapitalize="characters"
              maxLength={20}
              className={`${FIELD} font-normal tracking-wider`}
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <input value={r.colour ?? ''} onChange={(e) => set({ colour: e.target.value })} placeholder="Colour" aria-label="Colour" maxLength={30} className={FIELD} />
            <input value={r.model ?? ''} onChange={(e) => set({ model: e.target.value })} placeholder="Make and model" aria-label="Make and model" maxLength={40} className={FIELD} />
            <input value={r.driverName ?? ''} onChange={(e) => set({ driverName: e.target.value })} placeholder="Driver's first name (optional)" aria-label="Driver's first name" maxLength={40} className={`${FIELD} col-span-2`} />
          </div>
          {r.kind === 'ride_app' || r.kind === 'taxi' ? (
            <PlateCheck booked={r.bookedPlate} seen={r.seenPlate} onSeen={(v) => set({ seenPlate: v })} />
          ) : null}
          <label className="flex flex-col gap-1 text-[14px] font-bold text-navy">
            Photo of the car with its plate (strongly suggested)
            <input type="file" accept="image/*" capture="environment" onChange={(e) => void photo(e.target.files?.[0])} className="text-[13px] font-normal" />
          </label>
          {uploading ? <p className="text-[12px] text-muted">Uploading photo…</p> : null}
          {r.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={r.photoUrl} alt="The car" className="max-h-40 w-full rounded-xl object-cover" />
          ) : null}
        </>
      ) : null}
    </div>
  );
}
