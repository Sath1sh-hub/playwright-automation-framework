import type { APIRequestContext, APIResponse } from '@playwright/test';
import { Logger } from '../utils/Logger';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface RequestOptions {
  data?: unknown;
  params?: Record<string, string | number | boolean>;
  headers?: Record<string, string>;
}

export interface ApiResponse<T> {
  method: HttpMethod;
  url: string;
  status: number;
  ok: boolean;
  headers: Record<string, string>;
  body: T;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = 'ApiError';
  }
}

/**
 * Thin typed wrapper over Playwright's request context. Non-2xx responses are
 * returned, not thrown, so tests can assert on negative paths; use ensureOk()
 * when a failure should stop the flow. Request bodies are never logged.
 */
export class ApiClient {
  private readonly logger = new Logger('ApiClient');
  private authToken: string | undefined;

  constructor(
    private readonly request: APIRequestContext,
    private readonly defaultHeaders: Record<string, string> = { Accept: 'application/json' },
  ) {}

  setAuthToken(token: string): void {
    this.authToken = token;
  }

  clearAuthToken(): void {
    this.authToken = undefined;
  }

  get<T>(url: string, options?: RequestOptions): Promise<ApiResponse<T>> {
    return this.send<T>('GET', url, options);
  }

  post<T>(url: string, options?: RequestOptions): Promise<ApiResponse<T>> {
    return this.send<T>('POST', url, options);
  }

  put<T>(url: string, options?: RequestOptions): Promise<ApiResponse<T>> {
    return this.send<T>('PUT', url, options);
  }

  patch<T>(url: string, options?: RequestOptions): Promise<ApiResponse<T>> {
    return this.send<T>('PATCH', url, options);
  }

  delete<T>(url: string, options?: RequestOptions): Promise<ApiResponse<T>> {
    return this.send<T>('DELETE', url, options);
  }

  static ensureOk<T>(response: ApiResponse<T>): T {
    if (!response.ok) {
      throw new ApiError(
        `${response.method} ${response.url} returned ${response.status}: ${JSON.stringify(response.body)}`,
        response.status,
      );
    }
    return response.body;
  }

  private async send<T>(
    method: HttpMethod,
    url: string,
    options: RequestOptions = {},
  ): Promise<ApiResponse<T>> {
    const headers: Record<string, string> = { ...this.defaultHeaders, ...options.headers };
    if (this.authToken) {
      headers.Authorization ??= `Bearer ${this.authToken}`;
    }

    let response: APIResponse;
    try {
      response = await this.request.fetch(url, {
        method,
        headers,
        data: options.data,
        params: options.params,
      });
    } catch (error) {
      this.logger.error(`${method} ${url} failed`, error);
      throw new ApiError(`${method} ${url} could not be sent`, undefined, { cause: error });
    }

    this.logger.info(`${method} ${url} -> ${response.status()}`);
    return {
      method,
      url,
      status: response.status(),
      ok: response.ok(),
      headers: response.headers(),
      // T is the caller's expectation; tests verify the shape they rely on.
      body: (await this.parseBody(response)) as T,
    };
  }

  private async parseBody(response: APIResponse): Promise<unknown> {
    const text = await response.text();
    if (!text || !response.headers()['content-type']?.includes('application/json')) {
      return text;
    }
    try {
      return JSON.parse(text) as unknown;
    } catch (error) {
      throw new ApiError(`Invalid JSON from ${response.url()}`, response.status(), { cause: error });
    }
  }
}
