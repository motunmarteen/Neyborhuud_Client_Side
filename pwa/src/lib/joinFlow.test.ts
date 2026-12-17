import { describe, expect, it, vi } from 'vitest';
import { joinHint } from './joinHint';
import { suggestEmail } from './emailTypo';
import { APP_HOST_SCRIPT } from './appHostScript';

const full = {
  surname: 'Okafor', first: 'Ada', email: { status: 'valid' }, username: { status: 'valid', errorMessage: null },
  password: { ok: true }, agree: true,
};

describe('joinHint', () => {
  it('says nothing only when everything is ready', () => {
    expect(joinHint(full)).toBeNull();
  });
  it('gives a reason for every missing part, surname included', () => {
    expect(joinHint({ ...full, surname: ' ' })).toMatch(/surname/i);
    expect(joinHint({ ...full, first: '' })).toMatch(/first name/i);
    for (const status of ['idle', 'invalid', 'checking', 'taken']) {
      expect(joinHint({ ...full, email: { status } })).toBeTruthy();
      expect(joinHint({ ...full, username: { status, errorMessage: null } })).toBeTruthy();
    }
    expect(joinHint({ ...full, password: { ok: false, message: '' } })).toBeTruthy();
    expect(joinHint({ ...full, agree: false })).toBeTruthy();
  });
});

describe('suggestEmail', () => {
  it('spots common slips and leaves good emails alone', () => {
    expect(suggestEmail('Ada@gmial.com ')).toBe('ada@gmail.com');
    expect(suggestEmail('ada@yahoo.con')).toBe('ada@yahoo.com');
    expect(suggestEmail('ada@gmail.com')).toBeNull();
    expect(suggestEmail('ada@yahoo.co.uk')).toBeNull();
    expect(suggestEmail('ada')).toBeNull();
  });
});

describe('APP_HOST_SCRIPT', () => {
  const run = (hostname: string, pathname: string, token: string | null) => {
    const replace = vi.fn();
    new Function('location', 'localStorage', APP_HOST_SCRIPT)({ hostname, pathname, search: '?join=1', hash: '', replace }, { getItem: () => token });
    return replace.mock.calls[0]?.[0] ?? null;
  };
  it('moves visitors to the app address and leaves everyone else', () => {
    expect(run('www.neyborhuud.com', '/huud', null)).toBe('https://app.neyborhuud.com/huud?join=1');
    expect(run('www.neyborhuud.com', '/huud', 'tok')).toBeNull();
    expect(run('www.neyborhuud.com', '/', null)).toBeNull();
    expect(run('www.neyborhuud.com', '/huud-economy', null)).toBeNull();
    expect(run('app.neyborhuud.com', '/huud', null)).toBeNull();
  });
});
