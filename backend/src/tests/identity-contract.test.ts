import { describe, expect, it } from 'vitest';
import { creatorAccess, identityContract as api } from '../services/global-api/auth.js';

const meta = { correlationId: 'test-1' };
const pair = { accessToken: 'opaque.access', refreshToken: 'new.refresh', expiresIn: 600, tokenType: 'Bearer' };
const user = { id: 'u1', email: 'fixture@example.test', status: 'ACTIVE', roles: ['user'], permissions: [] };
const login = { meta, data: { ...pair, user } };

describe('Global Identity v1 offline contract', () => {
  it('describes login without altering the password, sending credentials or using the generic client', () => {
    expect(api.login(user.email, ' pass ')).toEqual({
      method: 'POST', path: '/api/v1/auth/login', body: { email: user.email, password: ' pass ' },
    });
    expect(() => api.login('invalid', 'secret')).toThrow('Invalid Identity contract');
    expect(() => api.login(user.email, '')).toThrow();
    expect(() => api.login(user.email, 'x'.repeat(129))).toThrow();
    expect(api.readLogin(login)).toEqual(login.data);
  });

  it('accepts rotation without a user and requires a new refresh token', () => {
    expect(api.refresh('previous')).toEqual({
      method: 'POST', path: '/api/v1/auth/refresh', body: { refreshToken: 'previous' },
    });
    expect(api.readRefresh({ meta, data: pair }, 'previous')).toEqual(pair);
    expect(() => api.readRefresh({ meta, data: pair }, pair.refreshToken)).toThrow();
  });

  it('uses only Bearer access for logout and requires upstream success', () => {
    expect(api.logout(pair.accessToken)).toEqual({
      method: 'POST', path: '/api/v1/auth/logout', headers: { Authorization: 'Bearer opaque.access' },
    });
    expect(() => api.logout('bad\r\nvalue')).toThrow();
    expect(api.readLogout({ meta, data: { success: true } })).toEqual({ success: true });
    expect(() => api.readLogout({ meta, data: { loggedOut: true } })).toThrow();
  });

  it.each([
    login.data, { data: login.data }, { meta, data: pair },
    { ...login, error: { code: 'forbidden' } },
    { meta, data: { token: 'local', refreshToken: 'local', user } },
    { meta, data: { ...login.data, tokenType: 'Basic' } },
    { meta, data: { ...login.data, expiresIn: 0 } },
    { meta, data: { ...login.data, user: { ...user, roles: 'Admin' } } },
    { meta, data: { ...login.data, user: { ...user, permissions: [false] } } },
    { meta, data: { ...login.data, user: { ...user, status: 'SUSPENDED' } } },
    { error: { code: 'unauthorized', message: 'private detail' } },
  ])('rejects malformed or incompatible login response %#', (value) => {
    expect(() => api.readLogin(value)).toThrow('Invalid Identity contract');
  });

  it.each(['Admin', 'Heir', 'President', 'user', 'CREATOR', 'unknown'])('does not promote %s', (role) => {
    const data = { ...user, roles: ['user', role], permissions: ['admin:access', 'dashboard:read'] };
    expect(creatorAccess(api.readCurrentUser({ meta, data }, user.id))).toEqual({
      allowed: false, reason: 'NOT_VERIFIED', permissions: [],
    });
    expect(() => api.readCurrentUser({ meta, data }, 'other')).toThrow('subject mismatch');
  });
});

it('requires separate credentials on login and refresh', () => {
  expect(() => api.readLogin({ meta, data: { ...login.data, accessToken: pair.refreshToken } })).toThrow();
  expect(() => api.readRefresh({ meta, data: { ...pair, accessToken: pair.refreshToken } }, 'previous')).toThrow();
  expect(() => api.readRefresh({ meta, data: pair }, pair.accessToken)).toThrow();
});
