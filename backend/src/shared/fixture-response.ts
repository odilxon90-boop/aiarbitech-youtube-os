import { successResponse } from '../contracts/api.js';

// Preserve existing data shapes (including array bodies), but explicitly
// label every legacy fixture response in API metadata.
export function fixtureResponse<T>(data: T, correlationId: string) {
  const response = successResponse(data, correlationId);
  return { ...response, meta: { ...response.meta, mockOnly: true as const, networkRequestPerformed: false as const } };
}
