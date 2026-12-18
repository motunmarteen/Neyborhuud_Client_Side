import { SafetyGuideLink } from '@/components/sentinel/SentinelHowItWorks';
const STEPS = [
  {
    icon: 'touch_app',
    title: 'Arm or trigger',
    body: 'Tap “Press for SOS” on the Now tab: a short countdown lets you cancel a mistake. Or press and hold the red SOS button at the bottom for a silent SOS, sent at once.',
  },
  {
    icon: 'groups',
    title: 'Circle responds',
    body: 'Your guardians’ phones ring with your live location, and they can tap “I’m responding”. Neyborhuud does not call the police for you: call 112 for the police, fire or ambulance.',
  },
  {
    icon: 'task_alt',
    title: 'Mark safe',
    body: 'When the danger passes, tap “I’m safe now” (or “Done” for a silent SOS). Your guardians are told you are safe, and a recap is saved in History.',
  },
] as const;

export function SosHowItWorks() {
  return (
    <div className="space-y-0">
      <p className="text-[13px] font-bold text-muted px-6 pt-4 pb-2">How SOS works</p>
      <div className="flex flex-col bg-white">
        {STEPS.map((step, i) => (
          <div key={step.title} className="flex gap-4 border-b border-line py-5 px-6 last:border-b-0 bg-white rounded-none shadow-none">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600 font-bold border border-blue-100/50">
              <span className="text-xs font-black tabular-nums">{i + 1}</span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px] text-blue-600" aria-hidden>
                  {step.icon}
                </span>
                <p className="text-sm font-bold text-navy">
                  {step.title}
                </p>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                {step.body}
              </p>
            </div>
          </div>
        ))}
      </div>
      <div className="px-6 pb-4">
        <SafetyGuideLink section="sos" />
      </div>
    </div>
  );
}
