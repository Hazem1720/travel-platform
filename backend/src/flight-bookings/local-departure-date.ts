import { Model } from 'mongoose';
import { localDate } from '../common/helpers/time-zone';
import { Airport } from '../reference/schemas/reference.schemas';

// GEN-06: the date a message gives for a flight is its departure airport's
// local date, not the UTC one. A 21:00 departure from New York (UTC-5) is
// already the next day in UTC, but the traveller flies that evening.
export async function localDepartureDate(
  airports: Model<Airport>,
  segment: { from: string; departureAt: Date | string },
): Promise<string> {
  const airport = await airports
    .findById(segment.from, { timeZone: 1 })
    .lean<{ timeZone?: string }>();
  return localDate(segment.departureAt, airport?.timeZone ?? 'UTC');
}
