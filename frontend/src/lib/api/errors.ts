// The backend's error format (docs/api/conventions.md):
// { statusCode, error, message, details?, path, timestamp }
// Validation errors have message "Validation failed" and details keyed by
// field, e.g. { email: ["email must be an email"] } (GEN-02).
export type ApiErrorBody = {
  statusCode: number;
  error: string;
  message: string;
  details?: unknown;
  path?: string;
  timestamp?: string;
};

export type FieldErrors = Record<string, string[]>;

export class ApiError extends Error {
  readonly status: number;
  readonly body: ApiErrorBody;

  constructor(status: number, body: unknown) {
    const parsed = toErrorBody(status, body);
    super(parsed.message);
    this.name = "ApiError";
    this.status = status;
    this.body = parsed;
  }

  /** Per-field messages to show under each input (GEN-02). */
  get fieldErrors(): FieldErrors {
    return fieldErrorsOf(this.body);
  }
}

function toErrorBody(status: number, body: unknown): ApiErrorBody {
  if (body && typeof body === "object" && "message" in body) {
    return {
      statusCode: status,
      error: "",
      ...(body as object),
    } as ApiErrorBody;
  }
  return {
    statusCode: status,
    error: "Error",
    message:
      status >= 500
        ? "Something went wrong on our side. Please try again."
        : "The request failed. Please try again.",
  };
}

export function fieldErrorsOf(body: ApiErrorBody | undefined): FieldErrors {
  const details = body?.details;
  if (!details || typeof details !== "object" || Array.isArray(details)) {
    return {};
  }
  const out: FieldErrors = {};
  for (const [field, messages] of Object.entries(details)) {
    if (Array.isArray(messages)) out[field] = messages.map(String);
    else if (typeof messages === "string") out[field] = [messages];
  }
  return out;
}

/** A message that is safe to show to the user for any thrown value. */
export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof TypeError) {
    return "Cannot reach the server. Check your connection and try again.";
  }
  return "Something went wrong. Please try again.";
}
