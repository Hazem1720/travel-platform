// The backend's error format (docs/api/conventions.md):
// { statusCode, error, message, details?, path, timestamp }
// Validation errors have message "Validation failed" and details keyed by
// field, e.g. { email: ["email must be an email"] } (GEN-02). ApiError shows
// that message as "Some details need fixing" (see toErrorBody).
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

// The backend's fixed title for bad input (common/filters). Pages show an
// error's message as its heading, so this one reads as plain words instead;
// the details under each field are unchanged (GEN-02, GEN-15).
const VALIDATION_FAILED = "Validation failed";
const VALIDATION_TITLE = "Some details need fixing";

function toErrorBody(status: number, body: unknown): ApiErrorBody {
  if (body && typeof body === "object" && "message" in body) {
    const parsed = {
      statusCode: status,
      error: "",
      ...(body as object),
    } as ApiErrorBody;
    if (parsed.message === VALIDATION_FAILED) {
      parsed.message = VALIDATION_TITLE;
    }
    return parsed;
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
    const list = Array.isArray(messages)
      ? messages.map(String)
      : typeof messages === "string"
        ? [messages]
        : [];
    if (list.length) out[field] = list.map((m) => plainFieldMessage(field, m));
  }
  return out;
}

// Common class-validator wordings, in the words a traveller would use.
const PLAIN: [RegExp, string][] = [
  [/^should not be empty$/i, "Fill this in."],
  [/^must contain at least 1 elements?$/i, "Choose at least one."],
  [/^must be a real date( written as YYYY-MM-DD)?$/i, "Enter a real date."],
  [/^must look like \d{4}-\d{2}-\d{2}$/i, "Enter a real date."],
  [/^must be an email$/i, "Enter an email like name@example.com."],
];

/**
 * GEN-02: a message shows under its own field, so the backend's leading
 * field name ("fullName should not be empty") is dropped and common wordings
 * are made plain ("Fill this in."). Anything unknown keeps its text, starting
 * with a capital.
 */
export function plainFieldMessage(field: string, message: string): string {
  const name = field.split(".").pop() ?? field;
  const rest = message.startsWith(`${name} `)
    ? message.slice(name.length + 1)
    : message;
  const hit = PLAIN.find(([pattern]) => pattern.test(rest.trim()));
  if (hit) return hit[1];
  if (rest === message) return message;
  const text = rest.charAt(0).toUpperCase() + rest.slice(1);
  return /[.!?]$/.test(text) ? text : `${text}.`;
}

/** A message that is safe to show to the user for any thrown value. */
export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof TypeError) {
    return "Cannot reach the server. Check your connection and try again.";
  }
  return "Something went wrong. Please try again.";
}
