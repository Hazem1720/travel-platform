import { getConnectionToken } from '@nestjs/mongoose';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { Connection, Types } from 'mongoose';
import { OUTPUT_DIR, plusDays, useEvaluationEnv } from './eval-env';

// npm run eval:check: reads the evaluation database and checks every Seed
// List row against what the pack asks for, so the "Ready?" column can be
// ticked from evidence. Read-only.

type Doc = Record<string, any>;

async function run() {
  const idsPath = join(OUTPUT_DIR, 'ids.json');
  if (!existsSync(idsPath)) throw new Error('Run npm run eval:seed first');
  const { D, ids } = JSON.parse(readFileSync(idsPath, 'utf8')) as {
    D: string;
    ids: Record<string, string>;
  };
  const dbName = useEvaluationEnv();
  const { NestFactory } = await import('@nestjs/core');
  const { AppModule } = await import('../../app.module');
  const { utcToLocal } = await import('../../common/helpers/time-zone');
  process.env.SEED_REFERENCE_ON_START = 'false';
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error'],
  });
  const results: [string, boolean, string][] = [];
  const check = (row: string, ok: boolean, detail = '') =>
    results.push([row, ok, detail]);
  try {
    const db = app.get<Connection>(getConnectionToken()).db!;
    const col = (n: string) => db.collection<Doc>(n);
    const oid = (k: string) => new Types.ObjectId(ids[k]);
    const one = (n: string, k: string) => col(n).findOne({ _id: oid(k) });
    const local = (d: Date, tz = 'Africa/Cairo') =>
      utcToLocal(d, tz).slice(0, 10);

    // Reference and config
    const cities = await col('cities').countDocuments();
    const lxr = await col('airports').findOne({ _id: 'LXR' as any });
    check(
      'REF',
      cities >= 9 && lxr?.timeZone === 'Africa/Cairo',
      `${cities} cities, LXR ${lxr?.timeZone}`,
    );
    const notEgp = await col('payments').countDocuments({
      currency: { $ne: 'EGP' },
    });
    check('CFG', notEgp === 0, 'every payment in EGP');

    // Accounts
    const user = (k: string) => one('users', k);
    const a1 = await user('A1');
    check('A1', a1?.role === 'admin', a1?.email);
    const u1 = await user('U1');
    check(
      'U1',
      u1?.status === 'active' && u1?.preferredCurrency === 'EGP',
      'active, EGP',
    );
    check('U2', (await user('U2'))?.status === 'active');
    check('U3', (await user('U3'))?.status === 'suspended');
    const u4 = await user('U4');
    check(
      'U4',
      u4?.failedLoginAttempts >= 5 && u4?.lockUntil > new Date(),
      u4?.lockUntil
        ? `locked until ${u4.lockUntil.toISOString()}`
        : 'not locked: run npm run eval:slot',
    );
    for (const k of ['U5', 'U6', 'U7'])
      check(k, (await user(k))?.status === 'active');
    for (const [k, p] of [
      ['M1', 'AL1'],
      ['M2', 'AL2'],
      ['M3', 'H1'],
      ['M4', 'H2'],
      ['M5', 'AL4'],
    ]) {
      const m = await user(k);
      check(
        k,
        String(m?.assignedProviderId) === ids[p] &&
          m?.mustChangePassword === false,
        `assigned to ${p}`,
      );
    }
    const accounts = await col('users').countDocuments();
    check('ACC-LIST', accounts >= 11, `${accounts} accounts`);
    const u2 = await user('U2');
    const idle = u2?.lastActivityAt
      ? Date.now() - u2.lastActivityAt.getTime()
      : 0;
    check(
      'S1',
      idle > 30 * 60_000,
      idle
        ? `U2 idle ${Math.round(idle / 60_000)} min`
        : 'run npm run eval:slot',
    );

    // Airlines and flights
    const al1 = await one('airlines', 'AL1');
    const tiers = (al1?.cancellationTiers ?? [])
      .map((t: Doc) => `${t.daysBefore}d=${t.refundPercent}%`)
      .join(' ');
    check(
      'AL1',
      !!al1?.logo &&
        al1?.extraBagPrice === 20000 &&
        al1?.maxExtraBags === 2 &&
        tiers === '7d=100% 3d=50% 1d=20%',
      tiers,
    );
    const flight = (k: string) => one('flights', k);
    const econ = (f: Doc | null) =>
      f?.cabins?.find((c: Doc) => c.category === 'Economy');
    const free = (c: Doc) => c.totalSeats - c.bookedSeats - c.heldSeats;
    const f1 = await flight('F1');
    check(
      'F1',
      f1?.from === 'CAI' &&
        f1?.to === 'LXR' &&
        local(f1.departureAt) === plusDays(D, 5) &&
        econ(f1)?.price === 100000 &&
        econ(f1)?.freeBags === 1 &&
        econ(f1)?.maxKgPerBag === 23 &&
        free(econ(f1)) >= 10,
      `free Economy ${free(econ(f1))}`,
    );
    const f2 = await flight('F2');
    check(
      'F2',
      f2?.from === 'LXR' &&
        f2?.to === 'CAI' &&
        local(f2.departureAt) === plusDays(D, 9),
    );
    const f3 = await flight('F3');
    check(
      'F3',
      free(econ(f3)) === 1 && !(f3?.from === 'CAI' && f3?.to === 'LXR'),
      `${f3?.from}-${f3?.to}, ${free(econ(f3))} Economy seat`,
    );
    const f4 = await flight('F4');
    check(
      'F4',
      local(f4!.departureAt) === plusDays(D, 5) && f4?.to !== 'LXR',
      `${f4?.from}-${f4?.to}`,
    );
    check('F5', (await flight('F5'))?.status === 'Scheduled');
    const f6 = await flight('F6');
    check(
      'F6',
      f6?.status === 'Departed' && f6.departureAt < new Date(),
      'Departed',
    );
    const f7 = await flight('F7');
    check(
      'F7',
      !!f7 && f7.from === 'JFK' && f7.to === 'LHR',
      `${utcToLocal(f7!.departureAt, 'America/New_York')} New York = ${f7!.departureAt.toISOString()} UTC`,
    );
    check('F8', String((await flight('F8'))?.airlineId) === ids.AL2);
    const f9 = await flight('F9');
    check(
      'F9',
      String(f9?.airlineId) === ids.AL4 && f9?.status === 'Scheduled',
    );
    const f10 = await flight('F10');
    const f11 = await flight('F11');
    check(
      'F10/F11',
      f10?.to === 'CAI' &&
        f11?.from === 'CAI' &&
        f11?.to === f10?.from &&
        local(f10!.departureAt, 'Asia/Dubai') === plusDays(D, 5) &&
        local(f11!.departureAt) === plusDays(D, 8),
    );
    const empty = await col('flights').countDocuments({
      from: 'CAI',
      to: 'HND',
    });
    check('EMPTY', empty === 0, `CAI-HND on ${plusDays(D, 5)}`);

    // Bookings and payments
    const paid = async (k: string) => {
      const p = await col('payments').findOne({ bookingId: oid(k) });
      return p?.status === 'Succeeded' && /^pi_/.test(p.stripePaymentIntentId);
    };
    const fb = (k: string) => one('flightbookings', k);
    const hb = (k: string) => one('hotelbookings', k);
    const owned = (b: Doc | null, u: string) => String(b?.userId) === ids[u];
    for (const [k, u, f, status] of [
      ['FB1', 'U1', 'F4', 'Confirmed'],
      ['FB3', 'U2', 'F4', 'Confirmed'],
      ['FB4', 'U6', 'F9', 'Confirmed'],
      ['FB5', 'U2', 'F5', 'Confirmed'],
      ['FB2', 'U1', '', 'Cancelled'],
      ['FB6', 'U1', 'F6', 'Completed'],
    ]) {
      const b = await fb(k);
      const onFlight = !f || String(b?.segments?.[0]?.flightId) === ids[f];
      check(
        k,
        b?.status === status && owned(b, u) && onFlight && (await paid(k)),
        `${b?.status}, ${b?.reference}`,
      );
    }
    const fb3 = await fb('FB3');
    check(
      'FB3 total',
      fb3?.totalAmount === 100000,
      `${fb3?.totalAmount / 100} EGP`,
    );
    const fb7 = await fb('FB7');
    const fb7Pay = await col('payments').findOne({ bookingId: oid('FB7') });
    check(
      'FB7',
      fb7?.status === 'Expired' &&
        owned(fb7, 'U2') &&
        fb7Pay?.status === 'Expired',
      `payment ${fb7Pay?.status}`,
    );
    const hold = await col('flightbookings').findOne({
      'segments.flightId': oid('F5'),
      status: 'PendingPayment',
      expiresAt: { $gt: new Date() },
    });
    check(
      'HOLD-F5',
      !!hold,
      hold
        ? `until ${hold.expiresAt.toISOString()}`
        : 'run npm run eval:slot right before FLT-S08',
    );
    for (const [k, u, room, status, inD, outD] of [
      ['HB2', 'U1', 'R1', 'Confirmed', 20, 22],
      ['HB4', 'U2', 'R8', 'Confirmed', 5, 6],
      ['HB5', 'U2', 'R4', 'Confirmed', 6, 7],
    ] as const) {
      const b = await hb(k);
      check(
        k,
        b?.status === status &&
          owned(b, u) &&
          String(b?.rooms?.[0]?.roomId) === ids[room] &&
          b?.checkIn === plusDays(D, inD) &&
          b?.checkOut === plusDays(D, outD) &&
          (await paid(k)),
        `${b?.reference}, ${b?.totalAmount / 100} EGP`,
      );
    }
    const hb1 = await hb('HB1');
    const reviewed = await col('reviews').countDocuments({
      bookingId: oid('HB1'),
    });
    check(
      'HB1',
      hb1?.status === 'Completed' &&
        hb1.checkOut < D &&
        String(hb1?.rooms?.[0]?.roomId) === ids.R7 &&
        reviewed === 0,
      `checked out ${hb1?.checkOut}, no review`,
    );
    const hb3 = await hb('HB3');
    check('HB3', hb3?.status === 'Expired');
    check(
      'HB6',
      (await hb('HB6'))?.status === 'Cancelled' && (await paid('HB6')),
    );
    const refunds = await col('refunds').countDocuments({
      stripeRefundId: { $regex: /^re_/ },
    });
    const unpaid =
      (await col('flightbookings').countDocuments({
        status: { $in: ['Confirmed', 'Completed', 'Cancelled'] },
      })) +
      (await col('hotelbookings').countDocuments({
        status: { $in: ['Confirmed', 'Completed', 'Cancelled'] },
      }));
    const succeeded = await col('payments').countDocuments({
      status: 'Succeeded',
      stripePaymentIntentId: /^pi_/,
    });
    check(
      'STR',
      refunds >= 1 && succeeded >= unpaid,
      `${succeeded} Stripe payments for ${unpaid} paid bookings, ${refunds} refunds`,
    );

    // Hotels and rooms
    const h1 = await one('hotels', 'H1');
    const h1Tiers = (h1?.cancellationTiers ?? [])
      .map((t: Doc) => `${t.daysBefore}d=${t.refundPercent}%`)
      .join(' ');
    check(
      'H1',
      h1?.cityId === 'cairo' &&
        h1?.images?.length === 3 &&
        h1?.checkInTime === '14:00' &&
        h1?.checkOutTime === '12:00' &&
        h1Tiers === '7d=100% 3d=50% 1d=20%',
      `${h1?.starClass} stars, rating ${h1?.ratingAverage} (${h1?.ratingCount})`,
    );
    const h2 = await one('hotels', 'H2');
    const h2Reviews = await col('reviews').countDocuments({
      hotelId: oid('H2'),
    });
    check('H2', h2?.cityId === 'cairo' && h2Reviews === 0);
    check('H4', (await one('hotels', 'H4'))?.cityId === 'luxor');
    const room = (k: string) => one('rooms', k);
    for (const [k, price] of [
      ['R1', 100000],
      ['R2', 150000],
      ['R3', 120000],
      ['R6', 200000],
      ['R7', 200000],
      ['R8', 90000],
    ] as const) {
      const r = await room(k);
      check(
        k,
        r?.pricePerNight === price && r?.maxOccupancy === 2,
        `${price / 100}/night`,
      );
    }
    const r5Blocked = await col('roomlocks').countDocuments({
      roomId: oid('R5'),
      kind: 'Blocked',
      date: { $gte: plusDays(D, 5), $lte: plusDays(D, 8) },
    });
    check('R5', r5Blocked === 4, `${r5Blocked} blocked nights`);
    const r6Used = await col('hotelbookings').countDocuments({
      'rooms.roomId': oid('R6'),
    });
    check('R6', r6Used === 0, 'never reserved');
    const rv = await col('reviews')
      .find({ hotelId: oid('H1') })
      .toArray();
    const reviewers = new Set(rv.map((r) => String(r.userId)));
    check(
      'RV1',
      rv.length >= 11 && reviewers.size >= 11 && reviewers.has(ids.U5),
      `${rv.length} reviews by ${reviewers.size} users`,
    );

    // Itineraries
    const trip = (k: string) => one('itineraries', k);
    const i1 = await trip('I1');
    check(
      'I1',
      i1?.visibility === 'Private' &&
        i1?.days.map((d: Doc) => d.cityId).join(',') ===
          'cairo,cairo,luxor,luxor' &&
        i1.days.every((d: Doc) => d.notes && d.activities.length),
      local(i1!.startDate, 'UTC'),
    );
    const i2 = await trip('I2');
    const i2Images = i2?.days.flatMap((d: Doc) =>
      d.activities.flatMap((a: Doc) => a.images),
    ).length;
    check(
      'I2',
      i2?.visibility === 'Public' &&
        /Nile/.test(i2.title) &&
        i2.days.length === 5 &&
        i2Images > 0 &&
        i2.transportCosts.length > 0,
      `${i2Images} activity images`,
    );
    const i3 = await trip('I3');
    const i3c = await trip('I3c');
    check(
      'I3/I3c',
      i3?.days.length === 60 &&
        String(i3c?.clonedFrom?.itineraryId) === ids.I3 &&
        String(i3c?.ownerId) === ids.U2,
    );
    const i4 = await trip('I4');
    const i4Total =
      (i4?.days ?? []).reduce(
        (s: number, d: Doc) =>
          s +
          d.budgets.reduce((a: number, b: Doc) => a + b.amount, 0) +
          d.activities.reduce(
            (a: number, x: Doc) => a + (x.cost?.amount ?? 0),
            0,
          ),
        0,
      ) +
      (i4?.transportCosts ?? []).reduce((s: number, t: Doc) => s + t.amount, 0);
    check('I4', i4Total === 4500, `${i4Total} EGP`);
    const i5 = await trip('I5');
    check(
      'I5',
      JSON.stringify(i5?.days).includes('"USD"') &&
        JSON.stringify(i5?.days).includes('"EGP"'),
    );
    check(
      'I6/I7',
      (await trip('I6'))?.visibility === 'Public' &&
        (await trip('I7'))?.visibility === 'Public',
    );
    const fxToday = await col('exchange_rates').findOne({
      date: new Date().toISOString().slice(0, 10),
    });
    check(
      'FX1',
      !!fxToday?.rates?.EGP,
      fxToday ? `1 USD = ${fxToday.rates.EGP} EGP` : 'run npm run eval:slot',
    );

    // Blog
    const post = (k: string) => one('posts', k);
    const p1 = await post('P1');
    check(
      'P1',
      p1?.status === 'Draft' && p1.tags.length === 2 && p1.images.length === 1,
    );
    const p2 = await post('P2');
    const c1 = await one('comments', 'C1');
    const l1 = await col('likes').countDocuments({
      postId: oid('P2'),
      userId: oid('U2'),
    });
    check(
      'P2',
      p2?.status === 'Published' &&
        ['egypt', 'nile'].every((t) => p2.tags.includes(t)) &&
        p2.images.length === 2 &&
        String(c1?.authorId) === ids.U2 &&
        l1 === 1,
    );
    check('P3', (await post('P3'))?.status === 'Published');
    const set = [];
    for (let i = 4; i <= 14; i++) set.push(await post(`P${i}`));
    const authors = new Set(set.map((p) => String(p?.authorId)));
    const scores = set.map((p) => (p?.likeCount ?? 0) + (p?.commentCount ?? 0));
    const distinct =
      new Set(scores.slice(0, 9)).size === 9 &&
      scores[9] === scores[10] &&
      set[9]!.publishedAt.getTime() !== set[10]!.publishedAt.getTime();
    check(
      'P4-P14',
      set.every(
        (p) =>
          p?.status === 'Published' &&
          /Luxor/.test(p.title) &&
          p.tags.includes('luxor'),
      ) &&
        authors.size === 11 &&
        distinct,
      `scores ${scores.join(',')}`,
    );
    check('P15', (await post('P15'))?.status === 'Published');
    check(
      'MOD1',
      !!(await post('P6')) &&
        !!(await one('comments', 'C3')) &&
        (await col('reports').countDocuments({
          targetId: { $in: [ids.P6, ids.C3] },
        })) === 0,
      'P6 and C3 not reported',
    );
    const reps = await col('reports').find({ status: 'open' }).toArray();
    const reporters = new Set(reps.map((r) => String(r.reporterId)));
    check(
      'REP1-REP4',
      reps.length === 4 &&
        reporters.size === 4 &&
        ['post', 'comment', 'review', 'itinerary'].every((t) =>
          reps.some((r) => r.targetType === t),
        ),
      `${reps.length} open reports`,
    );
    const audit = await col('auditlogs').countDocuments();
    check('LOG1', audit >= 3, `${audit} admin actions`);
    const nots = await col('notifications')
      .find({ userId: oid('U1'), readAt: null })
      .toArray();
    const types = new Set(nots.map((n) => n.type));
    check(
      'NOT1',
      ['BOOKING_CONFIRMED', 'FLIGHT_SCHEDULE_CHANGED'].every((t) =>
        types.has(t),
      ) &&
        (types.has('BOOKING_CANCELLED') || types.has('REFUND_ISSUED')),
      [...types].join(', '),
    );
    check(
      'IMG',
      existsSync(join(OUTPUT_DIR, 'files', 'big.jpg')),
      'evaluation/output/files (npm run eval:files)',
    );
  } finally {
    await app.close();
  }

  const failed = results.filter(([, ok]) => !ok);
  console.log(`Evaluation database "${dbName}", D = ${D}`);
  for (const [row, ok, detail] of results) {
    console.log(`${ok ? 'ready  ' : 'MISSING'}  ${row.padEnd(11)} ${detail}`);
  }
  console.log(`\n${results.length - failed.length}/${results.length} ready`);
  if (failed.length) process.exitCode = 1;
}

run().catch((e) => {
  console.error(e instanceof Error ? (e.stack ?? e.message) : e);
  process.exit(1);
});
