import { describe, expect, it } from 'vitest';
import { suggestEmail } from './emailTypo';

describe('suggestEmail', () => {
  it('fixes listed and unlisted near-misses', () => {
    expect(suggestEmail('ada@gmial.com')).toBe('ada@gmail.com');
    expect(suggestEmail('ada@gmaik.com')).toBe('ada@gmail.com');
    expect(suggestEmail('ada@yahoo.cim')).toBe('ada@yahoo.com');
    expect(suggestEmail('ada@hotnail.com')).toBe('ada@hotmail.com');
    expect(suggestEmail('Ada@Gmail')).toBe('ada@gmail.com');
  });
  it('leaves good and unrelated addresses alone', () => {
    expect(suggestEmail('ada@gmail.com')).toBeNull();
    expect(suggestEmail('ada@hotmail.co.uk')).toBeNull();
    expect(suggestEmail('ada@unilag.edu.ng')).toBeNull();
    expect(suggestEmail('ada@company.ng')).toBeNull();
    expect(suggestEmail('ada@gm')).toBeNull();
    expect(suggestEmail('ada')).toBeNull();
  });
});

import { emailDomainChoices, withDomain } from './emailTypo';
describe('email endings', () => {
  it('offers all endings after a name, filtered after the @', () => {
    expect(emailDomainChoices('ada')).toHaveLength(6);
    expect(emailDomainChoices('a')).toEqual([]);
    expect(emailDomainChoices('ada@')).toHaveLength(6);
    expect(emailDomainChoices('ada@y')).toEqual(['yahoo.com', 'ymail.com']);
    expect(emailDomainChoices('ada@gmail.com')).toEqual([]);
    expect(emailDomainChoices('ada@company.ng')).toEqual([]);
    expect(emailDomainChoices('ada', { needAt: true })).toEqual([]);
    expect(emailDomainChoices('ada@', { needAt: true })).toHaveLength(6);
    expect(emailDomainChoices('@ada')).toEqual([]);
  });
  it('fills in the ending', () => {
    expect(withDomain('Ada', 'gmail.com')).toBe('ada@gmail.com');
    expect(withDomain('ada@gm', 'gmail.com')).toBe('ada@gmail.com');
  });
});
