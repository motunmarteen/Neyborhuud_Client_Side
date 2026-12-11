"use client";

/**
 * My places (restyled 2026-12-11): your home and the places you go often. Only you see them.
 * Each saved place has its own Fans-Out switch; safety alerts reach every place that is on.
 * `?add=work` (from the Fans-Out nudge) opens the save sheet on Work.
 */

import { useEffect, useState } from "react";
import Link from "next/link";
import { AppBrowseLayout } from "@/components/layout/AppBrowseLayout";
import { useMyPlaces, usePlaceAlerts, useRemoveFrequentPlace } from "@/hooks/useFrequentPlaces";
import { AddFrequentPlaceSheet } from "@/components/location/AddFrequentPlaceSheet";
import { FREQUENT_PLACE_KINDS, kindMeta, type FrequentPlaceKind } from "@/lib/frequentPlaces";
import { PLACE_EMOJI } from "@/hooks/useMyPins";

const CARD = "rounded-[22px] bg-white p-4 shadow-[0_2px_10px_rgba(29,36,51,0.06)]";

export default function MyPlacesPage() {
  const { data, isLoading, refetch } = useMyPlaces();
  const remove = useRemoveFrequentPlace();
  const alerts = usePlaceAlerts();
  const [adding, setAdding] = useState<FrequentPlaceKind | null>(null);

  useEffect(() => {
    const kind = new URLSearchParams(window.location.search).get("add");
    if (kind && FREQUENT_PLACE_KINDS.some((k) => k.id === kind)) setAdding(kind as FrequentPlaceKind);
  }, []);

  const home = data?.home;
  const places = data?.frequentPlaces ?? [];

  return (
    <AppBrowseLayout
      maxWidth="680"
      header={
        <div className={CARD}>
          <h1 className="text-[20px] font-extrabold text-navy">My places</h1>
          <p className="mt-1 text-[14px] font-semibold text-muted">
            Your home and the places you go often. Fans-Out tells you what is trending near them. 🔒 Only you see your places.
          </p>
        </div>
      }
    >
      <div className="flex flex-col gap-3 pb-4">
        <section className={CARD}>
          <div className="flex items-start gap-3">
            <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-green-soft text-[22px]">🏠</span>
            <div className="min-w-0 flex-1">
              <h2 className="text-[15px] font-extrabold text-navy">Home</h2>
              {isLoading ? (
                <div className="mt-1 h-4 w-2/3 animate-pulse rounded bg-background" />
              ) : (
                <p className="truncate text-[13px] font-semibold text-muted">
                  {home?.formattedAddress ?? ([home?.neighborhood, home?.lga, home?.state].filter(Boolean).join(", ") || "Not set yet")}
                </p>
              )}
              <Link href="/verify-location" className="mt-1 inline-flex text-[13px] font-bold text-primary">
                Change home
              </Link>
            </div>
          </div>
        </section>

        <section className={CARD}>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-extrabold text-navy">Places you go often</h2>
            <button
              type="button"
              onClick={() => setAdding("work")}
              className="inline-flex min-h-9 items-center rounded-full bg-primary px-4 text-[14px] font-bold text-white"
            >
              Add a place
            </button>
          </div>

          {isLoading ? (
            <div className="flex flex-col gap-2">
              {[1, 2].map((i) => (
                <div key={i} className="h-16 animate-pulse rounded-2xl bg-background" />
              ))}
            </div>
          ) : places.length === 0 ? (
            <div className="rounded-2xl bg-background p-4 text-center">
              <p className="text-[14px] font-bold text-navy">No places yet</p>
              <p className="mt-1 text-[13px] font-semibold text-muted">
                Add work or school to hear what is happening there. You can also save a place from the map menu.
              </p>
              <button type="button" onClick={() => setAdding("work")} className="mt-3 text-[14px] font-bold text-primary">
                Add my work
              </button>
            </div>
          ) : (
            <ul className="flex flex-col gap-2">
              {places.map((p) => {
                const meta = kindMeta(p.kind);
                const on = p.fansOut !== false;
                return (
                  <li key={p.id} className="rounded-2xl border border-line p-3">
                    <div className="flex items-start gap-3">
                      <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-background text-[20px]">
                        {PLACE_EMOJI[p.kind] ?? "📍"}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] font-bold text-navy">{p.label}</p>
                        <p className="truncate text-[13px] font-semibold text-muted">
                          {[meta.label, p.lga ?? p.formattedAddress].filter(Boolean).join(" · ")}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => remove.mutate(p.id)}
                        disabled={remove.isPending}
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted hover:bg-background disabled:opacity-50"
                        aria-label={`Remove ${p.label}`}
                      >
                        <span aria-hidden className="material-symbols-outlined text-[20px]">delete</span>
                      </button>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={on}
                      onClick={() => alerts.mutate({ id: p.id, on: !on })}
                      className="mt-2 flex w-full items-center gap-3 rounded-xl bg-background px-3 py-2 text-left"
                    >
                      <span aria-hidden className="text-[18px]">🔥</span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="text-[13px] font-bold text-navy">Fans-Out alerts here</span>
                        <span className="text-xs font-semibold text-muted">
                          {on
                            ? p.kind === "work" || p.kind === "school"
                              ? "Trends on weekdays, 7am to 7pm. Safety any time."
                              : "Trends in the day. Safety any time."
                            : "Off. You get nothing about this place."}
                        </span>
                      </span>
                      <span aria-hidden className={`h-6 w-11 shrink-0 rounded-full p-0.5 transition-colors ${on ? "bg-brand-green-dark" : "bg-line"}`}>
                        <span className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${on ? "translate-x-5" : ""}`} />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <Link href="/settings/location" className="text-center text-[13px] font-bold text-muted underline">
          How far around you posts come from
        </Link>
      </div>

      {adding ? <AddFrequentPlaceSheet initialKind={adding} onClose={() => setAdding(null)} onSaved={() => void refetch()} /> : null}
    </AppBrowseLayout>
  );
}
