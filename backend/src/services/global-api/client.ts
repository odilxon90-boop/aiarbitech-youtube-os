export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

export interface GlobalApiClientOptions {
  baseURL: string;
  apiKey: string;
  timeout?: number;
  retries?: number;
  fetchImpl?: typeof fetch;
  fixtureOnly?: boolean;
}

export class GlobalApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly retryable = false,
  ) {
    super(message);
    this.name = 'GlobalApiError';
  }
}

export class GlobalApiClient {
  private readonly baseURL: string;
  private readonly apiKey: string;
  private readonly timeout: number;
  private readonly retries: number;
  private readonly fetchImpl: typeof fetch;

  constructor(options: GlobalApiClientOptions) {
    // Legacy wrappers have no authoritative Core binding. Only an injected
    // reserved-domain fixture is usable; presence of a URL/key is not approval.
    if (options.fixtureOnly !== true || typeof options.fetchImpl !== 'function' || options.fetchImpl === globalThis.fetch) {
      throw new GlobalApiError('Global API contract is not verified; external requests are disabled.', 503, false);
    }
    let base: URL;
    try { base = new URL(options.baseURL); } catch { throw new GlobalApiError('Invalid synthetic fixture base.', 400); }
    if (base.origin !== 'https://api.test' || base.pathname !== '/' || base.username || base.password || base.search || base.hash || options.apiKey !== 'synthetic-fixture-key') {
      throw new GlobalApiError('Only a reserved synthetic fixture and dummy credential are permitted.', 400, false);
    }
    this.baseURL = base.origin;
    this.apiKey = options.apiKey;
    this.timeout = options.timeout ?? 5_000;
    this.retries = options.retries ?? 2;
    if (!Number.isSafeInteger(this.timeout)||this.timeout<100||this.timeout>10000||!Number.isSafeInteger(this.retries)||this.retries<0||this.retries>3) {
      throw new GlobalApiError('Invalid bounded fixture timeout/retry configuration.', 400);
    }
    this.fetchImpl = options.fetchImpl;
  }

  get<T>(path: string): Promise<T> {
    return this.request<T>('GET', path);
  }

  post<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>('POST', path, body);
  }

  put<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>('PUT', path, body);
  }

  delete<T>(path: string): Promise<T> {
    return this.request<T>('DELETE', path);
  }

  private async request<T>(method: HttpMethod, path: string, body?: unknown): Promise<T> {
    if (typeof path!=='string'||!path.startsWith('/')||path.startsWith('//')||/[\\#]/.test(path)||path.length>4096)throw new GlobalApiError('Invalid synthetic API path.',400);
    const target=new URL(path,this.baseURL);
    if (target.origin!==this.baseURL||target.username||target.password||target.pathname!==path.split('?')[0])throw new GlobalApiError('Invalid synthetic API path.',400);
    const allowedRetries=method==='GET'?this.retries:0;
    let lastError: GlobalApiError | undefined;

    for (let attempt = 0; attempt <= allowedRetries; attempt += 1) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeout);
        try {
          const response = await this.fetchImpl(target.href, {
            method,
            headers: {
              Accept: 'application/json',
              'Content-Type': 'application/json',
              'X-API-Key': this.apiKey,
            },
            ...(body === undefined ? {} : { body: JSON.stringify(body) }),
            signal: controller.signal,
            redirect: 'error',
          });

          if (!response.ok) {
            const retryable = method === 'GET' && (response.status >= 500 || response.status === 429);
            throw new GlobalApiError(`Global API returned ${response.status}`, response.status, retryable);
          }

          return (await response.json()) as T;
        } finally {
          clearTimeout(timeoutId);
        }
      } catch (error) {
        lastError =
          error instanceof GlobalApiError
            ? error
            : new GlobalApiError(
                error instanceof Error && error.name === 'AbortError'
                  ? `Global API request timed out after ${this.timeout}ms`
                  : 'Global API request failed',
                undefined,
                method === 'GET',
              );

        if (!lastError.retryable || attempt === allowedRetries) throw lastError;
      }
    }

    throw lastError ?? new GlobalApiError('Global API request failed');
  }
}
