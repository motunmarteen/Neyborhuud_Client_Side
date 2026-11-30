import { describe, expect, it } from 'vitest';
import { COACH, LESSONS, beatMs, lessonBySlug } from './firstAid';

describe('first-aid lessons', () => {
  it('have unique slugs and can be found by slug', () => {
    const slugs = LESSONS.map((l) => l.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(lessonBySlug(s)?.slug).toBe(s);
  });

  it('every lesson says when to call 112, and no other emergency number appears', () => {
    for (const l of LESSONS) {
      expect(l.call112).toMatch(/112/);
      const text = JSON.stringify(l);
      // 112 is the only number shown anywhere (owner rule 2026-11-27).
      expect(text).not.toMatch(/\b(199|911|999|122|767|0800)\b/);
    }
  });

  it('every lesson has steps and things not to do', () => {
    for (const l of LESSONS) {
      expect(l.steps.length).toBeGreaterThanOrEqual(3);
      expect(l.doNot.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('CPR coach keeps the guideline pace (100–120 a minute)', () => {
    for (const c of Object.values(COACH)) {
      expect(c.bpm).toBeGreaterThanOrEqual(100);
      expect(c.bpm).toBeLessThanOrEqual(120);
      expect(c.pushes).toBe(30);
    }
    expect(beatMs(110)).toBe(545);
  });

  it('infant lessons never suggest tummy thrusts', () => {
    const infant = lessonBySlug('choking-infant')!;
    const doing = infant.steps.map((s) => `${s.title} ${s.detail ?? ''}`).join(' ').toLowerCase();
    expect(doing).not.toMatch(/tummy|abdominal/);
    expect(infant.doNot.join(' ').toLowerCase()).toMatch(/never give tummy thrusts/);
  });
});
