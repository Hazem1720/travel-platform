import { ApiError } from "./errors";

type FetchResult<T> = {
  data?: T;
  error?: unknown;
  response: Response;
};

/**
 * Turns an openapi-fetch result into its data, or throws an ApiError.
 *   const user = await unwrap(api.GET("/api/auth/me"));
 */
export async function unwrap<T>(promise: Promise<FetchResult<T>>): Promise<T> {
  const { data, error, response } = await promise;
  if (!response.ok || error !== undefined) {
    throw new ApiError(response.status, error);
  }
  return data as T;
}
