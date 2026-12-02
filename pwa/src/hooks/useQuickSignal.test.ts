import { describe, expect, it } from 'vitest';
import { QUICK_SIGNALS, incidentCategoryFor } from './useQuickSignal';

// Must match createIncidentSchema in the server (incidentReport.validation.ts).
const SERVER = ['crime', 'fire', 'flood', 'accident', 'public_health', 'infrastructure', 'utility', 'environmental', 'suspicious', 'missing_person', 'other'];

describe('Quick Signals that file an incident report', () => {
  it('always use a category the server accepts', () => {
    for (const p of QUICK_SIGNALS.filter((s) => s.type === 'incident')) {
      expect(SERVER, p.id).toContain(incidentCategoryFor(p));
    }
  });
  it('transformer fault is a utility report and street flooding a flood', () => {
    const by = (id: string) => incidentCategoryFor(QUICK_SIGNALS.find((s) => s.id === id)!);
    expect(by('p_fault')).toBe('utility');
    expect(by('t_flood')).toBe('flood');
  });
});
