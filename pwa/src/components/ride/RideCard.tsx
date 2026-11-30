'use client';

/**
 * The car on a trip (Ride Shield part 1). Shown to you on your running trip (with "Check the car"), to
 * guardians on the trip watch page, and on the guardian's SOS help page.
 */

import { useState } from 'react';
import { toast } from 'sonner';
import { PlateCheck } from '@/components/ride/RideFields';
import { rideCar, rideKindLabel, uploadCarPhoto, type Ride } from '@/lib/ride';
import { tripService } from '@/services/trip.service';

export function RideCard({
  ride: initial,
  tripId,
  editable = false,
  onSaved,
  className = '',
}: {
  ride: Ride;
  tripId?: string;
  editable?: boolean;
  onSaved?: (r: Ride) => void;
  className?: string;
}) {
  const [ride, setRide] = useState<Ride>(initial);
  const [checking, setChecking] = useState(false);
  const [seen, setSeen] = useState(initial.seenPlate ?? '');
  const [busy, setBusy] = useState(false);
  const plate = ride.seenPlate || ride.bookedPlate;

  const save = async (patch: Partial<Ride>) => {
    if (!tripId) return;
    setBusy(true);
    try {
      const res = await tripService.updateRide(tripId, { ...ride, ...patch });
      const r = ((res as { data?: { trip?: { ride?: Ride } } })?.data?.trip?.ride ?? { ...ride, ...patch }) as Ride;
      setRide(r);
      onSaved?.(r);
      if (r.plateMatch === false) toast.error("That is not the booked car. Your guardians were told.");
      else toast.success('Car saved.');
      setChecking(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't save. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={`rounded-[22px] bg-white p-4 shadow-[0_2px_10px_rgba(29,36,51,0.06)] ${className}`} aria-label="The car">
      <div className="flex gap-3">
        {ride.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={ride.photoUrl} alt="The car" className="h-20 w-24 shrink-0 rounded-xl object-cover" />
        ) : (
          <span className="grid h-20 w-24 shrink-0 place-items-center rounded-xl bg-background text-3xl" aria-hidden>
            🚗
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-bold text-muted">{rideKindLabel(ride.kind)}</p>
          {plate ? <p className="font-heading text-[20px] font-extrabold tracking-wider text-navy">{plate}</p> : null}
          <p className="text-[14px] text-navy">{[rideCar(ride), ride.driverName ? `driver ${ride.driverName}` : ''].filter(Boolean).join(' · ')}</p>
        </div>
      </div>
      {ride.plateMatch === false ? (
        <p className="mt-3 rounded-xl bg-red-soft px-3 py-2 text-[13px] font-extrabold text-[#B42318]" role="alert">
          ⚠️ The plate on the car ({ride.seenPlate}) is not the booked plate ({ride.bookedPlate}).
        </p>
      ) : ride.plateMatch === true ? (
        <p className="mt-3 text-[13px] font-bold text-brand-green-dark">✓ Plate checked: same as booked.</p>
      ) : null}

      {editable && tripId ? (
        checking ? (
          <div className="mt-3 flex flex-col gap-2">
            <PlateCheck booked={ride.bookedPlate} seen={seen} onSeen={setSeen} />
            <button type="button" disabled={busy} onClick={() => void save({ seenPlate: seen })} className="h-11 rounded-full bg-navy text-[14px] font-bold text-white disabled:opacity-60">
              {busy ? 'Saving…' : 'Save'}
            </button>
          </div>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            {ride.bookedPlate && ride.plateMatch === undefined ? (
              <button type="button" onClick={() => setChecking(true)} className="h-10 rounded-full bg-navy px-4 text-[13px] font-bold text-white">
                Check the car
              </button>
            ) : null}
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await tripService.reportReckless(tripId);
                  toast.success('Your guardians were told about the driving.');
                } catch {
                  toast.error("Couldn't send it. Try again.");
                } finally {
                  setBusy(false);
                }
              }}
              className="h-10 rounded-full bg-background px-4 text-[13px] font-bold text-[#B42318] disabled:opacity-60"
            >
              Reckless driving? Tell my guardians
            </button>
            {!ride.photoUrl ? (
              <label className="inline-flex h-10 cursor-pointer items-center rounded-full bg-background px-4 text-[13px] font-bold text-navy">
                Add a photo
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="sr-only"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    try {
                      await save({ photoUrl: await uploadCarPhoto(f) });
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : "The photo didn't upload.");
                    }
                  }}
                />
              </label>
            ) : null}
          </div>
        )
      ) : null}
    </section>
  );
}
