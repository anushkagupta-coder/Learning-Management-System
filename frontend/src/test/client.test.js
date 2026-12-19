import { describe, expect, it } from 'vitest';
import { resolveApiBaseUrl } from '../api/client';

describe('resolveApiBaseUrl', () => {
  it('defaults to /api when env var is missing or blank', () => {
    expect(resolveApiBaseUrl('')).toBe('/api');
    expect(resolveApiBaseUrl('   ')).toBe('/api');
    expect(resolveApiBaseUrl(undefined)).toBe('/api');
  });

  it('appends /api when origin URL omits the /api prefix', () => {
    expect(resolveApiBaseUrl('https://learning-management-system-fzni.onrender.com')).toBe(
      'https://learning-management-system-fzni.onrender.com/api'
    );
    expect(resolveApiBaseUrl('https://learning-management-system-fzni.onrender.com/')).toBe(
      'https://learning-management-system-fzni.onrender.com/api'
    );
  });

  it('keeps /api intact without duplicating it', () => {
    expect(resolveApiBaseUrl('https://learning-management-system-fzni.onrender.com/api')).toBe(
      'https://learning-management-system-fzni.onrender.com/api'
    );
    expect(resolveApiBaseUrl('https://learning-management-system-fzni.onrender.com/api/')).toBe(
      'https://learning-management-system-fzni.onrender.com/api'
    );
    expect(resolveApiBaseUrl('/api')).toBe('/api');
  });
});
