import { z } from 'zod';
import { env } from '@/shared/config/env';

/** Ошибка бэкенда в едином формате `{ error: { code, message } }`; сеть и формат — отдельные коды. */
export class BackendError extends Error {
  constructor(message: string, public code: string, public status = 0) {
    super(message);
  }
}

const ErrorBody = z.object({ error: z.object({ code: z.string(), message: z.string() }) });

export interface BackendResponse<T> { status: number; data: T }

interface Options { query?: Record<string, string | number | boolean | undefined>; body?: unknown; signal?: AbortSignal }

/** Один вход для всех запросов к UzSpace API: сеть → статус → Zod. `schemas` задаёт разбор по коду ответа. */
export async function backend<T>(
  method: 'GET' | 'POST' | 'PATCH',
  path: string,
  schemas: Record<number, z.ZodType<T> | null>,
  { query, body, signal }: Options = {},
): Promise<BackendResponse<T>> {
  const qs = query ? new URLSearchParams(Object.entries(query).filter(([, v]) => v !== undefined).map(([k, v]) => [k, String(v)])).toString() : '';
  let res: Response;
  try {
    res = await fetch(`${env.backendUrl}${path}${qs ? `?${qs}` : ''}`, {
      method,
      signal,
      headers: { Accept: 'application/json', ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new BackendError('Cannot reach the server', 'network');
  }
  const json: unknown = res.status === 204 ? null : await res.json().catch(() => null);
  if (!(res.status in schemas)) {
    const e = ErrorBody.safeParse(json);
    throw new BackendError(e.success ? e.data.error.message : `HTTP ${res.status}`, e.success ? e.data.error.code : 'http', res.status);
  }
  const schema = schemas[res.status];
  if (!schema) return { status: res.status, data: undefined as T };
  const parsed = schema.safeParse(json);
  if (!parsed.success) throw new BackendError('Unexpected response format', 'bad_format', res.status);
  return { status: res.status, data: parsed.data };
}
