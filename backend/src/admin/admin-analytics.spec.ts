import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import { AdminAnalyticsService } from './admin-analytics.service';

const air = new Types.ObjectId();
const hotel = new Types.ObjectId();

function setup(flightRows: any[], hotelRows: any[]) {
  const pipelines: Record<string, any[]> = {};
  const connection: any = {
    collection: (name: string) => ({
      aggregate: (p: any[]) => {
        pipelines[name] = p;
        return {
          toArray: async () =>
            name === 'flightbookings' ? flightRows : hotelRows,
        };
      },
      find: () => ({
        toArray: async () =>
          name === 'airlines'
            ? [{ _id: air, name: 'Nile Air', code: 'NP' }]
            : [{ _id: hotel, name: 'Nile View' }],
      }),
    }),
  };
  return { service: new AdminAnalyticsService(connection), pipelines };
}

describe('BON-01: admin analytics', () => {
  it('sums bookings and revenue per provider, minus refunds, in whole cents', async () => {
    const { service, pipelines } = setup(
      [
        {
          _id: air,
          bookings: 2,
          cancelled: 1,
          grossRevenue: 50000,
          refunded: 10000.4,
        },
      ],
      [
        {
          _id: hotel,
          bookings: 1,
          cancelled: 0,
          grossRevenue: 45000,
          refunded: 0,
        },
      ],
    );
    const res = await service.summary({ from: '2026-11-01', to: '2026-11-30' });
    expect(res.totals).toEqual({
      bookings: 3,
      cancelled: 1,
      grossRevenue: 95000,
      refunded: 10000,
      revenue: 85000,
    });
    expect(res.airlines[0]).toMatchObject({
      name: 'Nile Air',
      code: 'NP',
      revenue: 40000,
    });
    expect(res.hotels[0]).toMatchObject({ name: 'Nile View', revenue: 45000 });
    const match = pipelines.flightbookings[0].$match;
    expect(match.createdAt).toEqual({
      $gte: new Date('2026-11-01T00:00:00Z'),
      $lt: new Date('2026-12-01T00:00:00Z'),
    });
    expect(match.status.$in).toEqual(['Confirmed', 'Completed', 'Cancelled']);
  });

  it('defaults to the last 30 days and refuses from after to', async () => {
    const { service } = setup([], []);
    const res = await service.summary({ to: '2026-11-30' });
    expect(res.from).toBe('2026-11-01');
    expect(res.totals.revenue).toBe(0);
    await expect(
      service.summary({ from: '2026-12-02', to: '2026-12-01' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe('ACC-13: providers a moderator can be linked to', () => {
  function providersSetup(rows: any[], total: number) {
    const calls: Record<string, any> = {};
    const cursor: any = {
      sort: (s: any) => ((calls.sort = s), cursor),
      skip: (n: number) => ((calls.skip = n), cursor),
      limit: (n: number) => ((calls.limit = n), cursor),
      toArray: async () => rows,
    };
    const connection: any = {
      collection: (name: string) => {
        calls.collection = name;
        return {
          countDocuments: async (filter: any) => (
            (calls.count = filter),
            total
          ),
          find: (filter: any) => ((calls.filter = filter), cursor),
        };
      },
    };
    return { service: new AdminAnalyticsService(connection), calls };
  }

  it('pages every airline by name, with or without bookings, and marks inactive ones', async () => {
    const { service, calls } = providersSetup(
      [
        { _id: air, name: 'Cedar Airways', code: 'CQ', isActive: false },
        { _id: new Types.ObjectId(), name: 'Nile Air', code: 'NP' },
      ],
      12,
    );
    const res = await service.providers({
      type: 'airline',
      page: 2,
      limit: 10,
    });
    expect(calls).toMatchObject({
      collection: 'airlines',
      filter: {},
      count: {},
      sort: { name: 1, _id: 1 },
      skip: 10,
      limit: 10,
    });
    expect(res.meta).toEqual({ page: 2, limit: 10, total: 12, totalPages: 2 });
    expect(res.data[0]).toEqual({
      providerId: String(air),
      name: 'Cedar Airways',
      code: 'CQ',
      active: false,
    });
    expect(res.data[1].active).toBe(true);
  });

  it('reads hotels for type=hotel', async () => {
    const { service, calls } = providersSetup(
      [{ _id: hotel, name: 'Nile View' }],
      1,
    );
    const res = await service.providers({ type: 'hotel', page: 1, limit: 10 });
    expect(calls.collection).toBe('hotels');
    expect(res.data).toEqual([
      { providerId: String(hotel), name: 'Nile View', active: true },
    ]);
  });
});
