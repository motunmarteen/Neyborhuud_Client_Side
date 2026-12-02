import { describe, expect, it } from 'vitest';
import { dayMonth, friendLine, greeting } from './celebrate';

describe('celebrate words', () => {
  it('greets the person whose day it is', () => {
    expect(greeting('Ada', [{ occasion: 'birthday', title: 'Birthday' }])).toBe('Happy birthday, Ada!');
    expect(greeting('', [{ occasion: 'special', title: 'Wedding anniversary' }])).toBe('Happy wedding anniversary!');
    expect(greeting('Ada', [{ occasion: 'joined', title: '1 year on NeyborHuud', years: 1 }])).toBe('Happy 1 year on NeyborHuud, Ada!');
  });
  it('tells friends what, never the age', () => {
    expect(friendLine([{ occasion: 'birthday', title: 'Birthday' }, { occasion: 'special', title: 'Wedding anniversary' }])).toBe('Birthday today · Wedding anniversary');
    expect(dayMonth(6, 12)).toBe('12 June');
  });
});
