import { describe, expect, it, vi } from 'vitest';
vi.mock('@/lib/api-client', () => ({ default: {} }));
import { withNetworkRetries } from './auth.service';

const noAnswer = () => Object.assign(new Error('Network Error'), {});
const http = (status: number) => Object.assign(new Error('x'), { response: { status } });

describe('withNetworkRetries', () => {
  it('retries when there was no answer, then succeeds', async () => {
    const send = vi.fn().mockRejectedValueOnce(noAnswer()).mockRejectedValueOnce(http(502)).mockResolvedValue('ok');
    const seen: number[] = [];
    await expect(withNetworkRetries(send, (n) => seen.push(n), [1, 1])).resolves.toBe('ok');
    expect(send).toHaveBeenCalledTimes(3);
    expect(seen).toEqual([1, 2]);
  });
  it('never retries a real answer like 409 or 401', async () => {
    const send = vi.fn().mockRejectedValue(http(409));
    await expect(withNetworkRetries(send, undefined, [1, 1])).rejects.toBeTruthy();
    expect(send).toHaveBeenCalledTimes(1);
  });
  it('gives up after the last wait', async () => {
    const send = vi.fn().mockRejectedValue(noAnswer());
    await expect(withNetworkRetries(send, undefined, [1, 1])).rejects.toBeTruthy();
    expect(send).toHaveBeenCalledTimes(3);
  });
});
