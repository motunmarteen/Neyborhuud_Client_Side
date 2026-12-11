import type { Metadata } from 'next';
import { ArrowRight, Plus, Siren, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { CardsAndChipsDemo } from './CardsAndChipsDemo';
import { SheetDemo } from './SheetDemo';
import { TopBarDemo } from './TopBarDemo';
import { PostCardDemo } from './PostCardDemo';
import { CommentsDemo } from './CommentsDemo';
import { BrowseTilesDemo } from './BrowseTilesDemo';
import { ToastDemo } from './ToastDemo';
import { StatesDemo } from './StatesDemo';
import { PinsDemo } from './PinsDemo';
import { MapDemo } from './MapDemo';
import { SkyDemo } from './SkyDemo';
import { LivePinsDemo } from './LivePinsDemo';
import { MapAdsDemo } from './MapAdsDemo';
import { BottomNav } from '@/components/feed/BottomNav';

export const metadata: Metadata = {
  title: 'Design kit',
  robots: { index: false, follow: false },
};

/**
 * Living reference for the Phase 2 design foundation (F-01 colours, F-02 fonts, F-03 buttons, ...).
 * Every building block is shown here as it is built, so it can be checked on a phone in one place.
 */

const SWATCHES: { name: string; hex: string; use: string; dark?: boolean }[] = [
  { name: 'Green', hex: '#00B82E', use: 'Brand, main buttons', dark: true },
  { name: 'Deep green', hex: '#0E8A3E', use: 'Pressed, text on green tint', dark: true },
  { name: 'Navy', hex: '#1D2433', use: 'Main text', dark: true },
  { name: 'Muted', hex: '#5B6478', use: 'Secondary text', dark: true },
  { name: 'Faint', hex: '#9AA3B1', use: 'Hints, placeholders' },
  { name: 'Line', hex: '#DDE3EC', use: 'Borders, dividers' },
  { name: 'Background', hex: '#EEF2F7', use: 'App background' },
  { name: 'Safety red', hex: '#E5484D', use: 'SOS, danger, errors', dark: true },
  { name: 'Amber', hex: '#F6C344', use: 'HuudCredit, warnings' },
  { name: 'Purple', hex: '#7A4FD8', use: 'Events, Sentinel AI', dark: true },
  { name: 'Blue', hex: '#3B82C4', use: 'Links, info', dark: true },
];

const TINTS = [
  { name: 'Green tint', hex: '#E8F7EC' },
  { name: 'Red tint', hex: '#FDECEC' },
  { name: 'Amber tint', hex: '#FFF4E5' },
  { name: 'Purple tint', hex: '#F0EBFF' },
  { name: 'Blue tint', hex: '#E6F0FA' },
];

function Section({ id, title, note, children }: { id: string; title: string; note: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="rounded-3xl bg-white p-5 shadow-sm">
      <h2 id={id} className="text-xl font-extrabold text-navy">{title}</h2>
      <p className="mt-1 text-sm text-muted">{note}</p>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default function DesignKitPage() {
  return (
    <main className="min-h-screen bg-background px-4 pb-32 pt-8 text-navy">
      <div className="mx-auto flex max-w-xl flex-col gap-5">
        <header>
          <p className="text-xs font-bold tracking-wider text-brand-green-dark">NeyborHuud · Phase 2</p>
          <h1 className="mt-1 text-3xl font-black">Design kit</h1>
          <p className="mt-1 text-sm text-muted">The building blocks every screen is made from. Light theme only.</p>
        </header>

        <Section id="colours" title="Colours (F-01)" note="Use these tokens; no new hex colours in components.">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {SWATCHES.map((s) => (
              <div key={s.hex} className="overflow-hidden rounded-2xl border border-line">
                <div className="flex h-16 items-end p-2" style={{ background: s.hex }}>
                  <span className={`text-xs font-bold ${s.dark ? 'text-white' : 'text-navy'}`}>{s.hex}</span>
                </div>
                <div className="p-2">
                  <p className="text-sm font-bold">{s.name}</p>
                  <p className="text-xs text-muted">{s.use}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {TINTS.map((t) => (
              <span key={t.hex} className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold" style={{ background: t.hex }}>
                {t.name} {t.hex}
              </span>
            ))}
          </div>
        </Section>

        <Section id="type" title="Type (F-02)" note="Nunito for headings, Nunito Sans for text.">
          <p className="font-heading text-3xl font-black">What is happening on your street?</p>
          <p className="mt-2 font-heading text-xl font-extrabold">Ọjà Ìbàdàn · Nnọọ · Sannu ɓ ɗ ƙ</p>
          <p className="mt-2 text-[15px] leading-relaxed">
            Power is back on Adeola Odeku. Two neybors confirmed it, and you earned <strong>5 HuudCredit</strong>{' '}
            for the update. Gate fee: <strong>₦2,500</strong>.
          </p>
          <p className="mt-1 text-sm text-muted">Secondary text looks like this.</p>
          <p className="mt-1 text-xs text-faint">Hints and timestamps look like this · 2 mins ago</p>
        </Section>

        <Section id="buttons" title="Buttons (F-03)" note="Pills. One green button per screen for the main action. Default height 48px.">
          <div className="flex flex-col gap-3">
            <Button fullWidth rightIcon={<ArrowRight className="h-4 w-4" />}>Enter your Huud</Button>
            <Button variant="secondary" fullWidth leftIcon={<MapPin className="h-4 w-4" />}>Use my location</Button>
            <Button variant="danger" fullWidth leftIcon={<Siren className="h-4 w-4" />}>Send SOS</Button>
            <div className="flex flex-wrap gap-2">
              <Button variant="soft" leftIcon={<Plus className="h-4 w-4" />}>Follow</Button>
              <Button variant="ghost">Not now</Button>
              <Button loading>Saving</Button>
              <Button disabled>Confirm my street</Button>
            </div>
            <p className="mt-2 text-xs font-bold tracking-wider text-faint">Sizes</p>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm">Small 40</Button>
              <Button size="md">Medium 48</Button>
              <Button size="lg">Large 56</Button>
            </div>
            <p className="text-xs text-muted">Small buttons still have a 48px tap area.</p>
          </div>
        </Section>

        <Section id="cards" title="Cards and chips (F-04)" note="White cards with soft shadows. Filter chips turn navy when on, like the map layers.">
          <CardsAndChipsDemo />
        </Section>

        <Section id="sheets" title="Bottom sheet (F-05)" note="The slide-up panel. Title, close button, scrolling body, main action pinned at the bottom.">
          <SheetDemo />
        </Section>

        <Section id="topbar" title="Top bar (F-06)" note="Floats over the map. Logo and your area on the left; HuudCredit, alerts, create and you on the right.">
          <TopBarDemo />
        </Section>

        <Section id="postcard" title="Post card (proposal)" note="One card for every post type. The icon on the avatar shows what each post is (only safety alerts pulse). Try like, follow, vote, the safety buttons and I'm going.">
          <PostCardDemo />
        </Section>

        <Section id="comments" title="Comments" note="Every comment list (posts, products, events) uses this row: a pale bubble, time and Reply under it, and one heart with its count on the right. The heart changes on tap and goes back with a message if it fails. Only verified accounts get the blue tick.">
          <CommentsDemo />
        </Section>

        <Section id="tiles" title="Browse tiles (F-13)" note="Marketplace, jobs, services and events stay two per row, in the post card's look. Tap the heart or bookmark, Apply, or I'm going.">
          <BrowseTilesDemo />
        </Section>

        <Section id="toasts" title="Toasts and thank-you card (F-08)" note="Navy card for messages. Every useful action gets the white thank-you card; the coin and +amount show only when the server really gave HuudCredit.">
          <ToastDemo />
        </Section>

        <Section id="states" title="Empty, error and loading (F-09)" note="Say what is missing and what to do next. Errors reassure and offer Try again; offline says so. Loading shows light shapes of what is coming, never a dark flash.">
          <StatesDemo />
        </Section>

        <Section id="pins" title="Map pins and badges (F-10)" note="White emoji pins. Ring colour means: red safety, amber light or advisory, blue FYI, purple help, green yours. Only live safety pins ripple. You are the green pin; the Area Champion wears a crown; the Sentinel orb's ring is your area's mood.">
          <PinsDemo />
        </Section>

        <Section id="map" title="Map (M-01, M-02)" note="Real streets across Nigeria from OpenStreetMap (via OpenFreeMap), in the Home Concept colours, with 3D buildings. Pinch to zoom, twist to turn, drag two fingers up or down to tilt; the compass resets. Calm mode keeps it flat.">
          <MapDemo />
        </Section>

        <Section id="sky" title="Live sky, horizon and weather (M-03 to M-05)" note="Weather follows the real weather there (harmattan haze from November to March). The sky follows the real sun for the place on the map, so Maiduguri wakes before Lagos. Stars at night, sun and moon cross east to west, warm light at dawn and sunset. The far horizon has palms in the south and savanna acacias in the north, coloured by the air at that hour.">
          <SkyDemo />
        </Section>

        <Section id="livepins" title="Live pins (M-07)" note="What is happening around you, in seven layers you can switch on and off. A pin shows the area (about one street block), never an exact spot; several things in one block share a pin with a count. Fresh safety reports ripple. These are sample pins; in the app they come live from your neybors.">
          <LivePinsDemo />
        </Section>

        <Section id="mapads" title="Map ads" note="Businesses can book a billboard at a real place, a plot on their area's Ad Wall, or a sponsored pin. Billboards light up at night. Every ad says “Ad”, is checked before it goes live, and never sits on safety alerts. Paid with HuudCredit or naira. These are sample ads.">
          <MapAdsDemo />
        </Section>

        <Section id="bottombar" title="Bottom bar (F-07)" note="Icons only: My Huud · Feed · SOS · Chats · Sentinel. It is live at the bottom of this page: tap SOS to open it, press and hold for a silent SOS.">
          <ul className="flex flex-col gap-1.5 text-sm text-navy">
            <li>🏠 <b>My Huud</b> — your area on the map</li>
            <li>🗂️ <b>Feed</b> — everything neybors post (stacked cards icon)</li>
            <li>🆘 <b>SOS</b> — raised in the middle. Tap opens SOS; hold until the ring fills for a silent SOS</li>
            <li>💬 <b>Chats</b> — messages and groups</li>
            <li>🛡️ <b>Sentinel</b> — all the safety tools. (Ask Huud is the 🔍 in the top bar.)</li>
            <li>➕ <b>Create</b> is in the Feed&apos;s &ldquo;What is happening around you?&rdquo; card and on the map</li>
          </ul>
        </Section>
      </div>
      <BottomNav />
    </main>
  );
}
