import { describe, expect, it } from 'vitest';
import { isWatched } from './onRequestCreated';
import { DEFAULT_SETTINGS } from '../storage/settings';

const s = { ...DEFAULT_SETTINGS, projectKey: 'FHD' };

describe('isWatched', () => {
  it('needs a configured project', () => expect(isWatched(DEFAULT_SETTINGS, 'FHD', null)).toBe(false));
  it('matches the project', () => {
    expect(isWatched(s, 'FHD', null)).toBe(true);
    expect(isWatched(s, 'OPS', null)).toBe(false);
  });
  it('matches the request type when one is set', () => {
    const typed = { ...s, requestTypeId: '12' };
    expect(isWatched(typed, 'FHD', '12')).toBe(true);
    expect(isWatched(typed, 'FHD', '13')).toBe(false);
    expect(isWatched(typed, 'FHD', null)).toBe(false);
  });
});
