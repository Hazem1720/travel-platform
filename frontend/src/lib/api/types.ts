// Types generated from the backend's Swagger document (schema.d.ts).
// Regenerate after a backend change with: npm run api:types
import type { components, paths } from "./schema";

export type { components, paths };

/** A DTO from Swagger by name, e.g. Schema<"UserProfileDto">. */
export type Schema<Name extends keyof components["schemas"]> =
  components["schemas"][Name];

export type CurrentUser = Schema<"UserProfileDto">;
export type Role = CurrentUser["role"];

/** The backend's list shape (GEN-05): { data, meta }. */
export type Paginated<T> = {
  data: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};
