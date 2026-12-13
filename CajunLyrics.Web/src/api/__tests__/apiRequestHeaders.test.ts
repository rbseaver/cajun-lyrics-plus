import { apiRequestHeaders } from '../apiRequestHeaders';

describe('apiRequestHeaders', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('sends X-Api-Key when VITE_API_KEY is set', () => {
    vi.stubEnv('VITE_API_KEY', 'test-key');

    expect(apiRequestHeaders()).toEqual({ 'X-Api-Key': 'test-key' });
  });

  it('omits the key when VITE_API_KEY is unset', () => {
    vi.stubEnv('VITE_API_KEY', '');

    expect(apiRequestHeaders()).toEqual({});
  });

  it('merges caller-supplied headers with the key', () => {
    vi.stubEnv('VITE_API_KEY', 'test-key');

    expect(apiRequestHeaders({ Accept: 'application/json' })).toEqual({
      Accept: 'application/json',
      'X-Api-Key': 'test-key',
    });
  });
});
