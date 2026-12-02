/** Error normalizado a partir de { error: { code, message, requestId, details } } del backend. */
export interface ApiError {
  status: number;
  code: string;
  message: string;
  requestId?: string;
  details?: unknown;
}

export const isApiError = (e: unknown): e is ApiError =>
  !!e && typeof e === 'object' && 'code' in e && 'status' in e && 'message' in e;