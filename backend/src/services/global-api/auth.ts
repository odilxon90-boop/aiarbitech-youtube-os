import { z } from 'zod';

// Offline contract only. No host, fetch, retries, bearer verification or session creation.
// Keep these descriptions on the server. Never log request bodies or headers.
const text = z.string().regex(/^\S+$/);
const token = z.string().regex(/^[A-Za-z0-9._~-]+$/);
const login = z.object({ email: z.string().email(), password: z.string().min(1).max(128) });
const user = z.object({
  id: text,
  email: z.string().email(),
  status: z.literal('ACTIVE'),
  roles: z.array(z.string().min(1)),
  permissions: z.array(z.string().min(1)),
});
const pair = z.object({
  accessToken: token,
  refreshToken: token,
  tokenType: z.literal('Bearer'),
  expiresIn: z.number().int().positive().safe(),
});

export type GlobalUser = z.infer<typeof user>;
export type AuthTokens = z.infer<typeof pair>;

function read<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new Error('Invalid Identity contract');
  return result.data;
}

function unpack<T>(schema: z.ZodType<T>, response: unknown): T {
  const envelope = read(z.object({
    meta: z.object({ correlationId: text }),
    data: z.unknown(),
    error: z.never().optional(),
  }), response);
  return read(schema, envelope.data);
}

export const identityContract = {
  login(email: string, password: string) {
    return { method: 'POST', path: '/api/v1/auth/login', body: read(login, { email, password }) } as const;
  },
  refresh(refreshToken: string) {
    return { method: 'POST', path: '/api/v1/auth/refresh', body: { refreshToken: read(token, refreshToken) } } as const;
  },
  logout(accessToken: string) {
    return {
      method: 'POST', path: '/api/v1/auth/logout',
      headers: { Authorization: 'Bearer ' + read(token, accessToken) },
    } as const;
  },
  readLogin(response: unknown) {
    const result = unpack(pair.extend({ user }), response);
    if (result.accessToken === result.refreshToken) throw new Error('Invalid Identity contract');
    return result;
  },
  readRefresh(response: unknown, previous: string) {
    const next = unpack(pair, response);
    if (next.accessToken === next.refreshToken || next.accessToken === previous) throw new Error('Invalid Identity contract');
    if (next.refreshToken === previous) throw new Error('Identity did not rotate the refresh token');
    return next;
  },
  readLogout(response: unknown) {
    return unpack(z.object({ success: z.literal(true) }), response);
  },
  // Proposed only. No /identity/me fallback or registered upstream endpoint.
  readCurrentUser(response: unknown, expectedSubject: string) {
    const current = unpack(user, response);
    if (current.id !== expectedSubject) throw new Error('Identity subject mismatch');
    return current;
  },
};

// The Global roles/permissions have no approved YouTube OS mapping.
// Parsing a successful login must never grant capabilities or mint a local JWT.
export function creatorAccess(_user: GlobalUser) {
  return { allowed: false, reason: 'NOT_VERIFIED', permissions: [] } as const;
}
