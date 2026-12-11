"use client";

/**
 * Save a place you go often: work, school, gym… (restyled 2026-12-11 to the current sheets).
 * Places are private: only you see them on your map. Fans-Out uses them to tell you what is
 * trending near work or school, and safety alerts reach you at every saved place.
 */

import { useEffect, useRef, useState } from "react";
import { AppBottomSheet } from "@/components/ui/AppBottomSheet";
import { getCurrentLocation } from "@/lib/geolocation";
import { FREQUENT_PLACE_KINDS, kindMeta, type FrequentPlaceKind } from "@/lib/frequentPlaces";
import { useAddFrequentPlace } from "@/hooks/useFrequentPlaces";
import { PLACE_EMOJI } from "@/hooks/useMyPins";

type Props = {
  onClose: () => void;
  onSaved?: () => void;
  /** Where the place is, e.g. the centre of the map when picked there. */
  initialCoords?: { lat: number; lng: number };
  initialKind?: FrequentPlaceKind;
  /** Ask for the phone's GPS straight away ("I'm here now" from the map). */
  autoGps?: boolean;
};

/** Rougher than this and the place may land on the wrong street. */
const ROUGH_M = 150;

export function AddFrequentPlaceSheet({ onClose, onSaved, initialCoords, initialKind, autoGps }: Props) {
  const [kind, setKind] = useState<FrequentPlaceKind>(initialKind ?? "work");
  const [label, setLabel] = useState("");
  const [detecting, setDetecting] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(initialCoords ?? null);
  // Where the spot came from: the phone's GPS (owner 2026-12-11: "when they get to their office,
  // they can use the GPS") or the map pin.
  const [source, setSource] = useState<"gps" | "map" | null>(initialCoords ? "map" : null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [gpsError, setGpsError] = useState<"denied" | "failed" | null>(null);
  const add = useAddFrequentPlace();

  // Owner 2026-12-11: never save a GPS place until the reading is within about 150 m (a rough
  // reading can put your office on the next street). A spot picked on the map is always allowed.
  const gpsTooRough = source === "gps" && (accuracy == null || accuracy > ROUGH_M);

  async function detectHere() {
    setDetecting(true);
    setGpsError(null);
    try {
      const loc = await getCurrentLocation();
      if (loc) {
        setCoords({ lat: loc.lat, lng: loc.lng });
        setAccuracy(typeof loc.accuracy === "number" ? Math.round(loc.accuracy) : null);
        setSource("gps");
      } else {
        let denied = false;
        try {
          denied = (await navigator.permissions?.query({ name: "geolocation" as PermissionName }))?.state === "denied";
        } catch {
          denied = false;
        }
        setGpsError(denied ? "denied" : "failed");
      }
    } finally {
      setDetecting(false);
    }
  }

  const asked = useRef(false);
  useEffect(() => {
    if (autoGps && !asked.current) {
      asked.current = true;
      void detectHere();
    }
  }, [autoGps]); // eslint-disable-line react-hooks/exhaustive-deps

  function handleSave() {
    if (!coords || gpsTooRough) return;
    add.mutate(
      { kind, label: label.trim() || kindMeta(kind).label, latitude: coords.lat, longitude: coords.lng },
      {
        onSuccess: () => {
          onSaved?.();
          onClose();
        },
      },
    );
  }

  return (
    <AppBottomSheet open onClose={onClose} title="Save a place" zIndexClass="z-[300]">
      <div className="flex flex-col gap-3 pb-2 text-sm font-semibold text-navy">
        <p className="text-muted">
          Work, school, the gym… Fans-Out tells you what is trending near them, and safety alerts reach you there, day and night.
        </p>

        <div className="grid grid-cols-2 gap-2">
          {FREQUENT_PLACE_KINDS.map((k) => {
            const on = kind === k.id;
            return (
              <button
                key={k.id}
                type="button"
                aria-pressed={on}
                onClick={() => setKind(k.id)}
                className={`flex min-h-11 items-center gap-2 rounded-2xl border px-3 text-left text-[14px] font-bold transition-colors ${
                  on ? "border-primary bg-green-soft text-brand-green-dark" : "border-line bg-white text-navy hover:bg-background"
                }`}
              >
                <span aria-hidden className="text-[18px]">{PLACE_EMOJI[k.id] ?? "📍"}</span>
                {k.label}
              </button>
            );
          })}
        </div>

        <label className="flex flex-col gap-1 text-[13px] text-muted">
          Name (optional)
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={kindMeta(kind).label}
            maxLength={40}
            className="min-h-11 rounded-2xl border border-line bg-white px-3 text-[15px] font-semibold text-navy outline-none focus:border-primary"
          />
        </label>

        {/* Where it is: GPS first (best when you are standing there), or the map pin. */}
        {source === "gps" && coords ? (
          gpsTooRough ? (
            <div role="status" className="rounded-2xl bg-amber-soft p-3 text-[13px] text-amber-ink">
              <p className="font-bold">Not accurate enough to save yet{accuracy != null ? ` (about ${accuracy} m)` : ""}.</p>
              <p className="mt-0.5">
                It needs to be within {ROUGH_M} m. Step outside or near a window, wait a moment, then tap “Try my GPS again”.
                Or pick the spot on the map instead.
              </p>
            </div>
          ) : (
            <p className="rounded-2xl bg-green-soft p-3 text-[13px] text-brand-green-dark">
              📍 Got it{accuracy != null ? `: accurate to about ${accuracy} m` : ""}.
            </p>
          )
        ) : source === "map" ? (
          <p className="rounded-2xl bg-background p-3 text-[13px]">📍 Saved where the map pin is.</p>
        ) : null}

        {gpsError ? (
          <div className="rounded-2xl bg-amber-soft p-3 text-[13px] text-amber-ink">
            {gpsError === "denied"
              ? "Location is off for NeyborHuud. Allow it in your phone or browser settings, or pick the spot on the map instead."
              : "We couldn't get your location. Check that location is on, step outside, and try again, or pick the spot on the map."}
          </div>
        ) : null}

        <button
          type="button"
          onClick={() => void detectHere()}
          disabled={detecting}
          className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-[15px] font-bold disabled:opacity-60 ${
            source === "gps" && !gpsTooRough ? "border border-line bg-white text-navy" : "bg-navy text-white"
          }`}
        >
          <span aria-hidden className={`material-symbols-outlined text-[18px] ${detecting ? "animate-spin motion-reduce:animate-none" : ""}`}>
            {detecting ? "progress_activity" : "my_location"}
          </span>
          {detecting
            ? "Finding you…"
            : source === "gps"
              ? "Try my GPS again"
              : source === "map"
                ? "Use my GPS instead"
                : "I'm here now: use my GPS"}
        </button>
        {!coords ? (
          <p className="text-xs text-muted">
            Best when you are standing at the place. Not there now? Close this and use “Save a place” in the map menu to pick the spot on the map.
          </p>
        ) : null}

        <p className="flex items-center gap-2 text-xs text-muted">
          <span aria-hidden>🔒</span> Only you see your places. Nobody else can.
        </p>

        <button
          type="button"
          onClick={handleSave}
          disabled={!coords || gpsTooRough || add.isPending}
          className="inline-flex min-h-10 items-center justify-center rounded-full bg-primary px-4 text-[15px] font-bold text-white disabled:opacity-50"
        >
          {add.isPending ? "Saving…" : "Save place"}
        </button>
      </div>
    </AppBottomSheet>
  );
}
