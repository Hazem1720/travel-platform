import { getModelToken } from '@nestjs/mongoose';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { Model, Types } from 'mongoose';
import { OUTPUT_DIR, useEvaluationEnv } from './eval-env';

// npm run eval:slot [-- --only lock,idle,hold,fx]: right before the slot,
// re-creates the Seed List rows that expire (evaluation/README.md):
//   lock  U4 locked after 5 failed logins, for 15 minutes (ACC-S03)
//   idle  U2's last activity 31 minutes ago, so its session is idle
//         (ACC-S06). Log in as U2 first; U2 must log in again afterwards.
//   hold  HOLD-F5: a 10-minute Pending Payment hold on F5 (FLT-S08)
//   fx    today's exchange rates cached (FX1)
const ALL = ['lock', 'idle', 'hold', 'fx'];

async function run() {
  const i = process.argv.findIndex(
    (a) => a === '--only' || a.startsWith('--only='),
  );
  const only =
    i < 0
      ? ALL
      : (process.argv[i].includes('=')
          ? process.argv[i].split('=')[1]
          : process.argv[i + 1]
        ).split(',');
  const unknown = only.filter((s) => !ALL.includes(s));
  if (unknown.length)
    throw new Error(
      `Unknown step: ${unknown.join(', ')} (use ${ALL.join(',')})`,
    );
  const idsPath = join(OUTPUT_DIR, 'ids.json');
  if (!existsSync(idsPath)) throw new Error('Run npm run eval:seed first');
  const { ids } = JSON.parse(readFileSync(idsPath, 'utf8')) as {
    ids: Record<string, string>;
  };

  const db = useEvaluationEnv();
  const { NestFactory } = await import('@nestjs/core');
  const { AppModule } = await import('../../app.module');
  const { User } = await import('../../users/schemas/user.schema');
  const { FlightBooking } = await import(
    '../../flight-bookings/schemas/flight-booking.schema'
  );
  const { BookingStatus } = await import(
    '../../common/enums/booking-status.enum'
  );
  const { CabinCategory } = await import('../../flights/schemas/flight.schema');
  const { PassengerType } = await import(
    '../../flight-bookings/flight-booking.rules'
  );
  const { FlightHoldService } = await import(
    '../../flight-bookings/flight-hold.service'
  );
  const { PaymentsService } = await import('../../payments/payments.service');
  const { PaymentBookingType } = await import('../../payments/payment-handler');
  const { ExchangeRatesService } = await import(
    '../../exchange-rates/exchange-rates.service'
  );

  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });
  try {
    const users = app.get<Model<unknown>>(getModelToken(User.name), {
      strict: false,
    });
    const bookings = app.get<Model<{ expiresAt: Date | null }>>(
      getModelToken(FlightBooking.name),
      { strict: false },
    );
    const now = Date.now();
    console.log(`Evaluation database "${db}"`);

    if (only.includes('lock')) {
      const until = new Date(now + 15 * 60_000);
      await users.updateOne(
        { _id: ids.U4 },
        { $set: { failedLoginAttempts: 5, lockUntil: until } },
      );
      console.log(`  lock: U4 locked until ${until.toISOString()}`);
    }
    if (only.includes('idle')) {
      await users.updateOne(
        { _id: ids.U2 },
        { $set: { lastActivityAt: new Date(now - 31 * 60_000) } },
        { timestamps: false },
      );
      console.log(
        '  idle: U2 last active 31 minutes ago (log in again after ACC-S06)',
      );
    }
    if (only.includes('hold')) {
      const live = await bookings
        .findOne({
          userId: new Types.ObjectId(ids.U1),
          'segments.flightId': new Types.ObjectId(ids.F5),
          status: BookingStatus.PENDING_PAYMENT,
          expiresAt: { $gt: new Date() },
        })
        .lean();
      if (live) {
        console.log(
          `  hold: HOLD-F5 already held until ${live.expiresAt!.toISOString()} (${String(live._id)})`,
        );
      } else {
        const hold = await app.get(FlightHoldService).hold(ids.U1, {
          outboundFlightId: ids.F5,
          cabin: CabinCategory.ECONOMY,
          passengers: [
            {
              type: PassengerType.ADULT,
              fullName: 'Omar Farouk',
              dateOfBirth: '1990-05-14',
              passportNumber: 'A20456789',
            },
          ],
        });
        const payments = app.get(PaymentsService);
        await payments.acceptPolicies(
          PaymentBookingType.FLIGHT,
          String(hold._id),
          ids.U1,
        );
        await payments.createPayment(
          PaymentBookingType.FLIGHT,
          String(hold._id),
          ids.U1,
        );
        console.log(
          `  hold: HOLD-F5 by U1 on F5 until ${hold.expiresAt!.toISOString()} (${String(hold._id)})`,
        );
      }
    }
    if (only.includes('fx')) {
      const r = await app.get(ExchangeRatesService).getRates();
      console.log(
        `  fx: rates for ${r.date}${r.stale ? ' (stale: the API could not be reached)' : ''}`,
      );
    }
  } finally {
    await app.close();
  }
}

run().catch((e) => {
  console.error(e instanceof Error ? (e.stack ?? e.message) : e);
  process.exit(1);
});
