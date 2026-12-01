import { describe, expect, it } from 'vitest';
import { describeChanges, parseSettingsInput } from './settingsInput';
import { DEFAULT_SETTINGS } from './settings';

const valid = {
  projectKey: 'FHD',
  requestTypeId: '12',
  confluenceSpaceKey: 'FIN',
  confluenceSpaceId: '98304',
  mode: 'check',
  demoMode: true,
};

describe('parseSettingsInput', () => {
  it('accepts valid settings and drops unknown fields', () => {
    expect(parseSettingsInput({ ...valid, evil: 'x' })).toEqual(valid);
  });

  it('treats empty strings as not set, and drops the request type without a project', () => {
    const out = parseSettingsInput({ ...valid, projectKey: '', requestTypeId: '12' });
    expect(out.projectKey).toBeNull();
    expect(out.requestTypeId).toBeNull();
  });

  it.each([
    [{ mode: 'yolo' }, /mode/],
    [{ demoMode: 'yes' }, /demo mode/],
    [{ projectKey: 'fhd; drop' }, /project/],
    [{ requestTypeId: '../1' }, /request type/],
    [{ confluenceSpaceKey: 'F I N' }, /Confluence space/],
  ])('rejects %o', (patch, msg) => {
    expect(() => parseSettingsInput({ ...valid, ...patch })).toThrow(msg);
  });

  it('rejects missing input', () => {
    expect(() => parseSettingsInput(undefined)).toThrow();
  });
});

describe('describeChanges', () => {
  it('lists changed fields only', () => {
    const after = { ...DEFAULT_SETTINGS, projectKey: 'FHD', demoMode: true };
    expect(describeChanges(DEFAULT_SETTINGS, after)).toBe('projectKey: none → FHD; demoMode: false → true');
    expect(describeChanges(after, after)).toBe('no changes');
  });
});
