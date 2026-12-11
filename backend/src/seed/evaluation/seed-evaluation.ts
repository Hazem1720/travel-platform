import { INestApplicationContext } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import * as bcrypt from 'bcrypt';
import { Model, Types } from 'mongoose';
// A namespace import compiles to require('stripe'), the constructor itself
// (the same as payments/stripe.gateway.ts).
import * as Stripe from 'stripe';
import { AdminAccountsService } from '../../admin/admin-accounts.service';
import { AirlinesService } from '../../airlines/airlines.service';
import { Airline } from '../../airlines/schemas/airline.schema';
import { BlogService } from '../../blog/blog.service';
import { Post, PostStatus } from '../../blog/schemas/post.schema';
import { CommentsService } from '../../comments/comments.service';
import { AccountStatus, Role } from '../../common/enums/role.enum';
import { BookingStatus } from '../../common/enums/booking-status.enum';
import { localToUtc, utcToLocal } from '../../common/helpers/time-zone';
import { AuthUser } from '../../common/types/auth-user.type';
import { ExchangeRatesService } from '../../exchange-rates/exchange-rates.service';
import { ExchangeRate } from '../../exchange-rates/schemas/exchange-rate.schema';
import { FlightBookingCancellationService } from '../../flight-bookings/flight-booking-cancellation.service';
import { PassengerType } from '../../flight-bookings/flight-booking.rules';
import { FlightHoldService } from '../../flight-bookings/flight-hold.service';
import { FlightBooking } from '../../flight-bookings/schemas/flight-booking.schema';
import { FlightsService } from '../../flights/flights.service';
import {
  CabinCategory,
  Flight,
  FlightStatus,
} from '../../flights/schemas/flight.schema';
import { HotelCancellationService } from '../../hotel-bookings/hotel-cancellation.service';
import { HotelHoldService } from '../../hotel-bookings/hotel-hold.service';
import { ReviewsService } from '../../hotel-bookings/reviews.service';
import { HotelBooking } from '../../hotel-bookings/schemas/hotel-booking.schema';
import { Review } from '../../hotel-bookings/schemas/review.schema';
import { RoomLock } from '../../hotel-bookings/schemas/room-lock.schema';
import { HotelsService } from '../../hotels/hotels.service';
import { RoomsService } from '../../hotels/rooms.service';
import { PublicItinerariesService } from '../../itineraries/public-itineraries.service';
import {
  BudgetCategory,
  Itinerary,
  ItineraryVisibility,
  TransportMode,
} from '../../itineraries/schemas/itinerary.schema';
import { PaymentBookingType } from '../../payments/payment-handler';
import { PaymentsService } from '../../payments/payments.service';
import { Payment } from '../../payments/schemas/payment.schema';
import { ReportsService } from '../../reports/reports.service';
import { ReportTargetType } from '../../reports/schemas/report.schema';
import { UploadsService } from '../../uploads/uploads.service';
import { User } from '../../users/schemas/user.schema';
import { passwordsFor, plusDays, pngUpload, writeOutput } from './eval-env';

// Seeds every row of the final evaluation Seed List (SP1 Final Evaluation
// Student Pack) into the evaluation database, with dates relative to D.
// Bookings go through the real hold, policy, payment and cancellation
// services, and every confirmed booking is paid with a real Stripe
// test-mode PaymentIntent (card pm_card_visa), confirmed the way the
// webhook confirms it. Bookings that must lie in the past (FB6, HB1, the
// RV1 stays) are booked and paid in the future first, then moved back.
//
// Writes evaluation/output/handout.md (git-ignored): every account with its
// password, the ids the evaluator needs, and the live-scenario inputs.

type Ids = Record<string, string>;
const DAY = 86_400_000;
const CAIRO = 'Africa/Cairo';

const TIERS = [
  { daysBefore: 7, refundPercent: 100 },
  { daysBefore: 3, refundPercent: 50 },
  { daysBefore: 1, refundPercent: 20 },
];

// Accounts. "X" travellers author the Luxor search set (P4-P14) and the
// RV1 reviews, which each need a different user.
const ACCOUNTS: {
  key: string;
  name: string;
  email: string;
  role: Role;
  note: string;
}[] = [
  {
    key: 'A1',
    name: 'Amira Saleh',
    email: 'admin@wayfare.test',
    role: Role.ADMIN,
    note: 'Seeded admin',
  },
  {
    key: 'U1',
    name: 'Omar Farouk',
    email: 'u1.omar@wayfare.test',
    role: Role.USER,
    note: 'Main traveler (owns I1-I5, P1, P2, FB1, FB2, FB6, HB1, HB2, HB6). Never cancel FB1 or HB2',
  },
  {
    key: 'U2',
    name: 'Salma Nabil',
    email: 'u2.salma@wayfare.test',
    role: Role.USER,
    note: 'Second traveler (P3, I3c, I7, FB3, FB5, FB7, HB4, HB5)',
  },
  {
    key: 'U3',
    name: 'Karim Adel',
    email: 'u3.karim@wayfare.test',
    role: Role.USER,
    note: 'Suspended',
  },
  {
    key: 'U4',
    name: 'Hana Youssef',
    email: 'u4.hana@wayfare.test',
    role: Role.USER,
    note: 'Locked after 5 failed logins (re-apply: npm run eval:slot)',
  },
  {
    key: 'U5',
    name: 'Tarek Mansour',
    email: 'u5.tarek@wayfare.test',
    role: Role.USER,
    note: 'Disposable: P15, I6, a comment on P2, a review in RV1',
  },
  {
    key: 'U6',
    name: 'Mona Ibrahim',
    email: 'u6.mona@wayfare.test',
    role: Role.USER,
    note: 'For suspension: FB4 and a published post',
  },
  {
    key: 'U7',
    name: 'Youssef Hamdy',
    email: 'u7.youssef@wayfare.test',
    role: Role.USER,
    note: 'For admin password reset',
  },
  ...Array.from({ length: 11 }, (_, i) => ({
    key: `X${i + 1}`,
    name: [
      'Dina Kamal',
      'Sherif Lotfy',
      'Nadia Hosny',
      'Ahmed Zaki',
      'Rania Fouad',
      'Mostafa Gamal',
      'Laila Samir',
      'Hesham Naguib',
      'Yasmin Ezzat',
      'Khaled Ramzy',
      'Farida Selim',
    ][i],
    email: `x${i + 1}@wayfare.test`,
    role: Role.USER,
    note: `Extra traveler: author of P${i + 4}${i < 10 ? `, reviewer in RV1` : ''}`,
  })),
];

const MODERATORS = [
  {
    key: 'M1',
    name: 'Hossam Wahba',
    email: 'm1.airline@wayfare.test',
    role: Role.AIRLINE_MODERATOR,
    provider: 'AL1',
  },
  {
    key: 'M2',
    name: 'Noha Sabry',
    email: 'm2.airline@wayfare.test',
    role: Role.AIRLINE_MODERATOR,
    provider: 'AL2',
  },
  {
    key: 'M3',
    name: 'Walid Shafik',
    email: 'm3.hotel@wayfare.test',
    role: Role.HOTEL_MODERATOR,
    provider: 'H1',
  },
  {
    key: 'M4',
    name: 'Ingy Fahmy',
    email: 'm4.hotel@wayfare.test',
    role: Role.HOTEL_MODERATOR,
    provider: 'H2',
  },
  {
    key: 'M5',
    name: 'Sameh Rizk',
    email: 'm5.airline@wayfare.test',
    role: Role.AIRLINE_MODERATOR,
    provider: 'AL4',
  },
] as const;

const EGP = (pounds: number) => pounds * 100;

export async function seedEvaluation(
  app: INestApplicationContext,
  D: string,
): Promise<string> {
  const model = <T>(name: string) =>
    app.get<Model<T>>(getModelToken(name), { strict: false });
  const users = model<User>(User.name);
  const airlinesM = model<Airline>(Airline.name);
  const flightsM = model<Flight>(Flight.name);
  const flightBookings = model<FlightBooking>(FlightBooking.name);
  const hotelBookings = model<HotelBooking>(HotelBooking.name);
  const roomLocks = model<RoomLock>(RoomLock.name);
  const reviewsM = model<Review>(Review.name);
  const paymentsM = model<Payment>(Payment.name);
  const itineraries = model<Itinerary>(Itinerary.name);
  const postsM = model<Post>(Post.name);
  const rates = model<ExchangeRate>(ExchangeRate.name);

  if (await users.exists({})) {
    throw new Error(
      'The evaluation database already has accounts. Use npm run eval:reset to start again.',
    );
  }

  const admin = app.get(AdminAccountsService);
  const airlines = app.get(AirlinesService);
  const blog = app.get(BlogService);
  const comments = app.get(CommentsService);
  const flights = app.get(FlightsService);
  const flightHold = app.get(FlightHoldService);
  const flightCancel = app.get(FlightBookingCancellationService);
  const hotels = app.get(HotelsService);
  const rooms = app.get(RoomsService);
  const hotelHold = app.get(HotelHoldService);
  const hotelCancel = app.get(HotelCancellationService);
  const reviews = app.get(ReviewsService);
  const payments = app.get(PaymentsService);
  const reports = app.get(ReportsService);
  const publicTrips = app.get(PublicItinerariesService);
  const fx = app.get(ExchangeRatesService);
  const uploads = app.get(UploadsService);

  const key = process.env.STRIPE_SECRET_KEY;
  if (!key?.startsWith('sk_test_') && !key?.startsWith('rk_test_')) {
    throw new Error('STRIPE_SECRET_KEY (test mode) is needed in backend/.env');
  }
  const stripe = new Stripe(key);

  const ids: Ids = {};
  const notes: string[] = [];
  const log = (msg: string) => console.log(`  ${msg}`);
  const todayCairo = utcToLocal(new Date(), CAIRO).slice(0, 10);
  // "Past" rows sit before both today and D, so they are past on the day.
  const P = todayCairo < D ? todayCairo : D;
  const at = (date: string, time: string) => `${date}T${time}`;

  // --- Accounts ------------------------------------------------------------
  console.log('Accounts');
  const allKeys = [
    ...ACCOUNTS.map((a) => a.key),
    ...MODERATORS.map((m) => m.key),
    'NEW-MOD',
  ];
  const pw = passwordsFor(allKeys);
  const auth: Record<string, AuthUser> = {};
  for (const a of ACCOUNTS) {
    const user = await users.create({
      name: a.name,
      email: a.email,
      passwordHash: await bcrypt.hash(pw[a.key], 10),
      role: a.role,
      status: AccountStatus.ACTIVE,
      preferredCurrency: 'EGP',
      emailVerified: true,
      acceptedTermsAt: new Date(),
      mustChangePassword: false,
    });
    ids[a.key] = String(user._id);
    auth[a.key] = { id: ids[a.key], role: a.role, assignedProviderId: null };
  }
  log(`${ACCOUNTS.length} accounts (A1, U1-U7, X1-X11)`);

  // --- Providers -----------------------------------------------------------
  console.log('Airlines and hotels');
  const newAirline = async (k: string, name: string, code: string) => {
    const a = await airlines.create({ name, code });
    const id = String(a._id);
    await airlines.setBaggagePolicy(id, {
      extraBagPrice: EGP(200),
      maxExtraBags: 2,
    });
    await airlines.setCancellationPolicy(id, { tiers: TIERS });
    await airlines.setLogo(id, [pngUpload(`${name} logo`)]);
    ids[k] = id;
  };
  await newAirline('AL1', 'Horus Air', 'HR');
  await newAirline('AL2', 'Falcon Gulf', 'FG');
  await newAirline('AL4', 'Sahara Link', 'SL');

  const newHotel = async (
    k: string,
    dto: {
      name: string;
      address: string;
      cityId: string;
      starClass: number;
      amenities: string[];
      description: string;
    },
    photos: number,
  ) => {
    const h = await hotels.create({ ...dto, countryCode: 'EG' });
    const id = String(h._id);
    await hotels.setPolicies(id, {
      checkInTime: '14:00',
      checkOutTime: '12:00',
      cancellationTiers: TIERS,
    });
    if (photos) {
      await hotels.addImages(
        id,
        Array.from({ length: photos }, (_, i) =>
          pngUpload(`${dto.name} photo ${i + 1}`),
        ),
      );
    }
    ids[k] = id;
  };
  await newHotel(
    'H1',
    {
      name: 'Garden City Palace',
      address: '12 Corniche El Nil, Garden City, Cairo',
      cityId: 'cairo',
      starClass: 5,
      amenities: [
        'wifi',
        'pool',
        'spa',
        'gym',
        'restaurant',
        'airport shuttle',
      ],
      description:
        'A riverside hotel in Garden City, ten minutes from Tahrir Square.',
    },
    3,
  );
  await newHotel(
    'H2',
    {
      name: 'Zamalek Courtyard Inn',
      address: '8 Brazil Street, Zamalek, Cairo',
      cityId: 'cairo',
      starClass: 3,
      amenities: ['wifi', 'breakfast'],
      description: 'A quiet guesthouse on Zamalek island. No reviews yet.',
    },
    1,
  );
  await newHotel(
    'H4',
    {
      name: 'Karnak View Hotel',
      address: '21 Corniche El Nil, Luxor',
      cityId: 'luxor',
      starClass: 4,
      amenities: ['wifi', 'pool', 'restaurant'],
      description: 'On the east bank, a short walk from Karnak Temple.',
    },
    1,
  );

  // Rooms. `to` is the day after the last night (HTL-04).
  const open = { from: plusDays(D, 1), to: plusDays(D, 31) };
  const newRoom = async (
    hotel: string,
    k: string,
    name: string,
    pricePounds: number,
  ) => {
    const r = await rooms.create(ids[hotel], {
      name,
      type: 'Double',
      beds: 1,
      maxOccupancy: 2,
      pricePerNight: EGP(pricePounds),
    });
    ids[k] = String(r._id);
    await rooms.addAvailability(ids[hotel], ids[k], open);
  };
  const H1_ROOMS: [string, string, number][] = [
    ['R1', '101', 1000],
    ['R2', '102', 1500],
    ['R3', '103', 1200],
    ['R4', '104', 1100],
    ['R5', '105', 1000],
    ['R6', '106', 2000],
    ['R7', '107', 2000],
    ['R8', '108', 900],
  ];
  for (const [k, name, price] of H1_ROOMS) await newRoom('H1', k, name, price);
  await rooms.updateAvailability(ids.H1, ids.R5, {
    block: { from: plusDays(D, 5), to: plusDays(D, 9) },
  });
  await newRoom('H2', 'H2-R1', '201', 800);
  await newRoom('H2', 'H2-R2', '202', 800);
  await newRoom('H4', 'H4-R1', '301', 1300);
  await newRoom('H4', 'H4-R2', '302', 1300);
  log('3 airlines, 3 hotels, 12 rooms (R5 blocked D+5 to D+8)');

  // --- Moderators (admin actions: audit log LOG1) --------------------------
  console.log('Moderators');
  for (const m of MODERATORS) {
    const created = await admin.createModerator(auth.A1, {
      name: m.name,
      email: m.email,
      role: m.role,
      providerId: ids[m.provider],
      temporaryPassword: pw[m.key],
    });
    ids[m.key] = created._id;
    // Ready to use on the day: no forced password change at first login.
    await users.updateOne(
      { _id: created._id },
      { $set: { mustChangePassword: false } },
    );
    auth[m.key] = {
      id: created._id,
      role: m.role,
      assignedProviderId: ids[m.provider],
    };
  }
  log('M1-M5 created by A1');

  // --- Flights -------------------------------------------------------------
  console.log('Flights');
  const newFlight = async (
    k: string,
    mod: string,
    flightNumber: string,
    from: string,
    to: string,
    dep: string,
    arr: string,
    economySeats = 30,
  ) => {
    const f = await flights.create(auth[mod], {
      flightNumber,
      from,
      to,
      departureLocal: dep,
      arrivalLocal: arr,
    });
    ids[k] = f._id;
    await flights.addCabin(auth[mod], f._id, {
      category: CabinCategory.ECONOMY,
      totalSeats: economySeats,
      price: EGP(1000),
      freeBags: 1,
      maxKgPerBag: 23,
    });
    await flights.addCabin(auth[mod], f._id, {
      category: CabinCategory.BUSINESS,
      totalSeats: 8,
      price: EGP(2000),
      freeBags: 2,
      maxKgPerBag: 32,
    });
  };
  await newFlight(
    'F1',
    'M1',
    'HR101',
    'CAI',
    'LXR',
    at(plusDays(D, 5), '08:00'),
    at(plusDays(D, 5), '09:05'),
  );
  await newFlight(
    'F2',
    'M1',
    'HR102',
    'LXR',
    'CAI',
    at(plusDays(D, 9), '18:00'),
    at(plusDays(D, 9), '19:05'),
  );
  await newFlight(
    'F3',
    'M1',
    'HR201',
    'CAI',
    'LHR',
    at(plusDays(D, 6), '10:00'),
    at(plusDays(D, 6), '13:30'),
    1,
  );
  await newFlight(
    'F4',
    'M1',
    'HR301',
    'CAI',
    'DXB',
    at(plusDays(D, 5), '13:00'),
    at(plusDays(D, 5), '18:30'),
  );
  await newFlight(
    'F5',
    'M1',
    'HR401',
    'CAI',
    'CDG',
    at(plusDays(D, 7), '09:00'),
    at(plusDays(D, 7), '12:30'),
  );
  // F6 is booked while in the future, then moved before D (Departed).
  await newFlight(
    'F6',
    'M1',
    'HR501',
    'CAI',
    'RUH',
    at(plusDays(D, 3), '10:00'),
    at(plusDays(D, 3), '13:00'),
  );
  await newFlight(
    'F7',
    'M2',
    'FG300',
    'JFK',
    'LHR',
    at(plusDays(D, 12), '21:30'),
    at(plusDays(D, 13), '09:30'),
  );
  await newFlight(
    'F8',
    'M2',
    'FG100',
    'CAI',
    'DXB',
    at(plusDays(D, 10), '07:00'),
    at(plusDays(D, 10), '12:30'),
  );
  await newFlight(
    'F10',
    'M2',
    'FG210',
    'DXB',
    'CAI',
    at(plusDays(D, 5), '09:00'),
    at(plusDays(D, 5), '10:45'),
  );
  await newFlight(
    'F11',
    'M2',
    'FG211',
    'CAI',
    'DXB',
    at(plusDays(D, 8), '15:00'),
    at(plusDays(D, 8), '20:45'),
  );
  await newFlight(
    'F9',
    'M5',
    'SL700',
    'CAI',
    'RUH',
    at(plusDays(D, 6), '11:00'),
    at(plusDays(D, 6), '14:00'),
  );
  log('11 flights (F1-F11)');

  // --- Paying through Stripe ------------------------------------------------
  const intentFor = async (bookingId: string) => {
    const p = await paymentsM
      .findOne({ bookingId: new Types.ObjectId(bookingId) })
      .lean();
    if (!p) throw new Error(`No payment for booking ${bookingId}`);
    return p.stripePaymentIntentId;
  };
  const pay = async (
    type: PaymentBookingType,
    bookingId: string,
    user: string,
  ) => {
    await payments.acceptPolicies(type, bookingId, ids[user]);
    await payments.createPayment(type, bookingId, ids[user]);
    const piId = await intentFor(bookingId);
    const pi = await stripe.paymentIntents.confirm(piId, {
      payment_method: 'pm_card_visa',
    });
    if (pi.status !== 'succeeded')
      throw new Error(`Stripe payment ${pi.id}: ${pi.status}`);
    // What the webhook does with payment_intent.succeeded (PAY-01).
    await payments.handleStripeEvent('payment_intent.succeeded', {
      id: pi.id,
      status: pi.status,
      amount: pi.amount,
      amountReceived: pi.amount_received,
      currency: pi.currency,
      clientSecret: pi.client_secret,
      metadata: pi.metadata,
    });
  };
  const passenger = (name: string) => ({
    type: PassengerType.ADULT,
    fullName: name,
    dateOfBirth: '1990-05-14',
    passportNumber: `A${Math.floor(10_000_000 + Math.random() * 89_999_999)}`,
  });
  const holdFlight = async (
    user: string,
    flight: string,
    cabin = CabinCategory.ECONOMY,
  ) => {
    const name = ACCOUNTS.find((a) => a.key === user)!.name;
    const b = await flightHold.hold(ids[user], {
      outboundFlightId: ids[flight],
      cabin,
      passengers: [passenger(name)],
    });
    return String(b._id);
  };
  const bookFlight = async (k: string, user: string, flight: string) => {
    ids[k] = await holdFlight(user, flight);
    await pay(PaymentBookingType.FLIGHT, ids[k], user);
  };
  const holdHotel = async (
    user: string,
    hotel: string,
    room: string,
    checkIn: string,
    checkOut: string,
  ) => {
    const b = await hotelHold.hold(auth[user], {
      hotelId: ids[hotel],
      checkIn,
      checkOut,
      rooms: [{ roomId: ids[room], adults: 2, childAges: [] }],
    });
    return String(b._id);
  };
  const bookHotel = async (
    k: string,
    user: string,
    hotel: string,
    room: string,
    checkIn: string,
    checkOut: string,
  ) => {
    ids[k] = await holdHotel(user, hotel, room, checkIn, checkOut);
    await pay(PaymentBookingType.HOTEL, ids[k], user);
  };
  const expectStatus = async (
    m: Model<any>,
    k: string,
    status: BookingStatus,
  ) => {
    const b = await m
      .findById(ids[k], { status: 1, reference: 1 })
      .lean<{ status: string; reference: string | null }>();
    if (b?.status !== status)
      throw new Error(`${k} is ${b?.status}, expected ${status}`);
    if (b.reference) ids[`${k}.ref`] = b.reference;
  };

  // --- Flight bookings ------------------------------------------------------
  console.log('Flight bookings (Stripe test payments)');
  await bookFlight('FB1', 'U1', 'F4');
  await bookFlight('FB3', 'U2', 'F4');
  await bookFlight('FB4', 'U6', 'F9');
  await bookFlight('FB5', 'U2', 'F5');
  await bookFlight('FB6', 'U1', 'F6');
  await bookFlight('FB2', 'U1', 'F1');
  for (const k of ['FB1', 'FB2', 'FB3', 'FB4', 'FB5', 'FB6']) {
    await expectStatus(flightBookings, k, BookingStatus.CONFIRMED);
  }
  // FB2: cancelled by U1, refunded through Stripe (STR: an earlier refund).
  const fb2 = await flightCancel.preview(auth.U1, ids.FB2);
  await flightCancel.cancel(auth.U1, ids.FB2, fb2.refundAmount);
  await expectStatus(flightBookings, 'FB2', BookingStatus.CANCELLED);
  // FB7: U2's hold with a PaymentIntent, expired: the intent is cancelled
  // and the seat released (what the expiry job does).
  ids.FB7 = await holdFlight('U2', 'F1');
  await payments.acceptPolicies(PaymentBookingType.FLIGHT, ids.FB7, ids.U2);
  await payments.createPayment(PaymentBookingType.FLIGHT, ids.FB7, ids.U2);
  await flightBookings.updateOne(
    { _id: ids.FB7 },
    { $set: { expiresAt: new Date(Date.now() - 60_000) } },
  );
  await payments.releaseInventory(PaymentBookingType.FLIGHT, ids.FB7);
  await expectStatus(flightBookings, 'FB7', BookingStatus.EXPIRED);
  const fb7Intent = await stripe.paymentIntents.retrieve(
    await intentFor(ids.FB7),
  );
  if (fb7Intent.status !== 'canceled')
    throw new Error(`FB7 intent is ${fb7Intent.status}`);
  await flightBookings.updateOne(
    { _id: ids.FB7 },
    {
      $set: {
        createdAt: new Date(Date.now() - 2 * 3_600_000),
        expiresAt: new Date(Date.now() - 2 * 3_600_000 + 600_000),
      },
    },
    { timestamps: false },
  );

  // F6 and FB6 move into the past: Departed, and the booking Completed.
  const f6 = await flightsM.findById(ids.F6).lean();
  const f6Dep = localToUtc(at(plusDays(P, -3), '10:00'), CAIRO);
  const f6Arr = localToUtc(at(plusDays(P, -3), '13:00'), 'Asia/Riyadh');
  await flightsM.updateOne(
    { _id: ids.F6 },
    {
      $set: {
        departureAt: f6Dep,
        arrivalAt: f6Arr,
        departureDate: plusDays(P, -3),
        status: FlightStatus.DEPARTED,
      },
    },
  );
  await flightBookings.updateOne(
    { _id: ids.FB6 },
    {
      $set: {
        'segments.0.departureAt': f6Dep,
        'segments.0.arrivalAt': f6Arr,
        status: BookingStatus.COMPLETED,
        completedAt: f6Arr,
        createdAt: new Date(f6Dep.getTime() - 20 * DAY),
        confirmedAt: new Date(f6Dep.getTime() - 20 * DAY),
      },
    },
    { timestamps: false },
  );
  if (!f6) throw new Error('F6 missing');
  log(
    'FB1, FB3-FB5 Confirmed; FB2 Cancelled with refund; FB6 Past; FB7 Expired',
  );

  // NOT1: a schedule change on F4 notifies U1 (FB1) and U2 (FB3).
  await flights.update(auth.M1, ids.F4, {
    departureLocal: at(plusDays(D, 5), '13:30'),
    arrivalLocal: at(plusDays(D, 5), '19:00'),
  });

  // --- Hotel bookings ---------------------------------------------------------
  console.log('Hotel reservations (Stripe test payments)');
  await bookHotel('HB2', 'U1', 'H1', 'R1', plusDays(D, 20), plusDays(D, 22));
  await bookHotel('HB4', 'U2', 'H1', 'R8', plusDays(D, 5), plusDays(D, 6));
  await bookHotel('HB5', 'U2', 'H1', 'R4', plusDays(D, 6), plusDays(D, 7));
  await bookHotel('HB6', 'U1', 'H1', 'R3', plusDays(D, 14), plusDays(D, 15));
  await bookHotel('HB1', 'U1', 'H1', 'R7', plusDays(D, 26), plusDays(D, 28));
  for (const k of ['HB1', 'HB2', 'HB4', 'HB5', 'HB6']) {
    await expectStatus(hotelBookings, k, BookingStatus.CONFIRMED);
  }
  const hb6 = await hotelCancel.preview(auth.U1, ids.HB6);
  await hotelCancel.cancel(auth.U1, ids.HB6, hb6.refundAmount);
  await expectStatus(hotelBookings, 'HB6', BookingStatus.CANCELLED);

  // HB3: U2's reservation hold, expired with its intent cancelled.
  ids.HB3 = await holdHotel('U2', 'H1', 'R2', plusDays(D, 10), plusDays(D, 11));
  await payments.acceptPolicies(PaymentBookingType.HOTEL, ids.HB3, ids.U2);
  await payments.createPayment(PaymentBookingType.HOTEL, ids.HB3, ids.U2);
  await hotelBookings.updateOne(
    { _id: ids.HB3 },
    { $set: { expiresAt: new Date(Date.now() - 60_000) } },
  );
  await payments.releaseInventory(PaymentBookingType.HOTEL, ids.HB3);
  await expectStatus(hotelBookings, 'HB3', BookingStatus.EXPIRED);
  await hotelBookings.updateOne(
    { _id: ids.HB3 },
    {
      $set: {
        createdAt: new Date(Date.now() - 3 * 3_600_000),
        expiresAt: new Date(Date.now() - 3 * 3_600_000 + 600_000),
      },
    },
    { timestamps: false },
  );

  // A stay booked in the future, moved to the past and Completed (as the
  // stay-completion job would), so it can be reviewed.
  const movePast = async (k: string, checkIn: string, nights: number) => {
    const checkOut = plusDays(checkIn, nights);
    const b = await hotelBookings.findById(ids[k]).lean();
    if (!b) throw new Error(`${k} missing`);
    const locks = await roomLocks
      .find({ bookingId: b._id })
      .sort({ date: 1 })
      .lean();
    for (const [i, lock] of locks.entries()) {
      await roomLocks.updateOne(
        { _id: lock._id },
        { $set: { date: plusDays(checkIn, i % nights) } },
      );
    }
    const when = new Date(Date.parse(`${checkIn}T00:00:00Z`) - 14 * DAY);
    await hotelBookings.updateOne(
      { _id: b._id },
      {
        $set: {
          checkIn,
          checkOut,
          status: BookingStatus.COMPLETED,
          completedAt: new Date(Date.parse(`${checkOut}T12:00:00Z`)),
          createdAt: when,
          confirmedAt: when,
        },
      },
      { timestamps: false },
    );
  };
  await movePast('HB1', plusDays(P, -12), 2);

  // RV1: eleven Completed stays on H1, each reviewed by a different user.
  console.log('Reviews (RV1)');
  const reviewers = [
    'U5',
    ...Array.from({ length: 10 }, (_, i) => `X${i + 1}`),
  ];
  const stayRooms = ['R2', 'R3', 'R4', 'R8'];
  const ratings = [5, 4, 5, 3, 4, 5, 2, 4, 5, 3, 4];
  const texts = [
    'Lovely river view and very helpful staff.',
    'Clean rooms, breakfast could be better.',
    'Perfect location for walking to Tahrir.',
    'Good value, a bit noisy at night.',
    'Comfortable beds and a great pool.',
    'Excellent service from check-in to check-out.',
    'The room was smaller than in the photos.',
    'Quiet, friendly and close to the Nile.',
    'Would stay again on my next Cairo trip.',
    'Average stay, nothing special.',
    'Spa was the highlight of the trip.',
  ];
  for (const [i, user] of reviewers.entries()) {
    const k = `RV1-${i + 1}`;
    const room = stayRooms[i % stayRooms.length];
    const night = plusDays(D, 23 + Math.floor(i / stayRooms.length));
    await bookHotel(`${k}.stay`, user, 'H1', room, night, plusDays(night, 1));
    const checkIn = plusDays(P, -70 + i * 5);
    await movePast(`${k}.stay`, checkIn, 1);
    const r = await reviews.create(auth[user], ids[`${k}.stay`], {
      rating: ratings[i],
      text: texts[i],
    });
    ids[k] = String((r as { _id: unknown })._id);
    await reviewsM.updateOne(
      { _id: ids[k] },
      {
        $set: {
          createdAt: new Date(Date.parse(`${plusDays(checkIn, 2)}T10:00:00Z`)),
        },
      },
      { timestamps: false },
    );
  }
  ids['RV1-U5'] = ids['RV1-1'];
  log(
    'HB2, HB4, HB5 Confirmed; HB6 Cancelled with refund; HB3 Expired; HB1 Completed; 11 reviews',
  );

  // --- Itineraries --------------------------------------------------------------
  console.log('Itineraries');
  const day = (
    cityId: string,
    notes: string,
    activities: {
      name: string;
      time?: string;
      cost?: [number, string];
      images?: string[];
    }[],
    budgets: [BudgetCategory, number, string][] = [],
  ) => ({
    _id: new Types.ObjectId(),
    cityId,
    notes,
    activities: activities.map((a) => ({
      _id: new Types.ObjectId(),
      name: a.name,
      description: '',
      time: a.time ?? null,
      cost: a.cost ? { amount: a.cost[0], currency: a.cost[1] } : null,
      images: a.images ?? [],
    })),
    budgets: budgets.map(([category, amount, currency]) => ({
      _id: new Types.ObjectId(),
      category,
      amount,
      currency,
      note: '',
    })),
  });
  const trip = async (
    k: string,
    owner: string,
    title: string,
    visibility: ItineraryVisibility,
    start: string,
    days: ReturnType<typeof day>[],
    transport: {
      mode: TransportMode;
      from: string;
      to: string;
      amount: number;
      currency: string;
      dayIndex: number;
    }[] = [],
  ) => {
    const doc = await itineraries.create({
      ownerId: new Types.ObjectId(ids[owner]),
      title,
      countries: ['EG'],
      startDate: new Date(`${start}T00:00:00Z`),
      visibility,
      hidden: false,
      days,
      transportCosts: transport.map((t) => ({
        _id: new Types.ObjectId(),
        mode: t.mode,
        fromCityId: t.from,
        toCityId: t.to,
        amount: t.amount,
        currency: t.currency,
        dayId: days[t.dayIndex]._id,
      })),
      linkedBookings: [],
      clonedFrom: null,
    });
    ids[k] = String(doc._id);
  };
  await trip(
    'I1',
    'U1',
    'Cairo and Luxor in four days',
    ItineraryVisibility.PRIVATE,
    plusDays(D, 5),
    [
      day('cairo', 'Arrive and settle in.', [
        { name: 'Egyptian Museum', time: '15:00' },
      ]),
      day('cairo', 'Old Cairo walking day.', [
        { name: 'Khan el-Khalili bazaar', time: '18:00' },
      ]),
      day('luxor', 'Morning flight to Luxor.', [
        { name: 'Karnak Temple', time: '16:00' },
      ]),
      day('luxor', 'West bank.', [
        { name: 'Valley of the Kings', time: '07:00' },
      ]),
    ],
  );
  const i2Images = await uploads.save([
    pngUpload('Nile felucca'),
    pngUpload('Philae temple'),
  ]);
  await trip(
    'I2',
    'U1',
    'Five days along the Nile',
    ItineraryVisibility.PUBLIC,
    plusDays(D, 30),
    [
      day(
        'cairo',
        'Start in Cairo.',
        [
          {
            name: 'Felucca ride at sunset',
            time: '17:00',
            cost: [300, 'EGP'],
            images: [i2Images[0]],
          },
        ],
        [[BudgetCategory.FOOD, 400, 'EGP']],
      ),
      day(
        'cairo',
        'Pyramids day.',
        [
          {
            name: 'Giza Pyramids and Sphinx',
            time: '08:00',
            cost: [700, 'EGP'],
          },
        ],
        [[BudgetCategory.IN_CITY_TRANSPORT, 250, 'EGP']],
      ),
      day(
        'luxor',
        'Train south to Luxor.',
        [
          {
            name: 'Luxor Temple by night',
            time: '20:00',
            cost: [500, 'EGP'],
            images: [i2Images[1]],
          },
        ],
        [[BudgetCategory.ACCOMMODATION, 2200, 'EGP']],
      ),
      day('luxor', 'West bank tombs.', [
        { name: 'Valley of the Kings', time: '07:00', cost: [750, 'EGP'] },
      ]),
      day(
        'luxor',
        'Slow last morning by the river.',
        [{ name: 'Nile breakfast cruise', time: '09:00' }],
        [[BudgetCategory.FOOD, 350, 'EGP']],
      ),
    ],
    [
      {
        mode: TransportMode.TRAIN,
        from: 'cairo',
        to: 'luxor',
        amount: 900,
        currency: 'EGP',
        dayIndex: 2,
      },
    ],
  );
  await trip(
    'I3',
    'U1',
    'Sixty days in Egypt',
    ItineraryVisibility.PUBLIC,
    plusDays(D, 40),
    Array.from({ length: 60 }, (_, i) =>
      day(
        i < 30 ? 'cairo' : 'luxor',
        `Day ${i + 1}.`,
        i % 10 === 0 ? [{ name: i < 30 ? 'Cairo Tower' : 'Luxor Museum' }] : [],
      ),
    ),
  );
  await trip(
    'I4',
    'U1',
    'Budget weekend in Cairo',
    ItineraryVisibility.PRIVATE,
    plusDays(D, 15),
    [
      day(
        'cairo',
        'Arrival.',
        [{ name: 'Citadel of Saladin', cost: [700, 'EGP'] }],
        [
          [BudgetCategory.FOOD, 500, 'EGP'],
          [BudgetCategory.ACCOMMODATION, 2000, 'EGP'],
          [BudgetCategory.IN_CITY_TRANSPORT, 300, 'EGP'],
        ],
      ),
      day('luxor', 'On to Luxor.', []),
    ],
    [
      {
        mode: TransportMode.BUS,
        from: 'cairo',
        to: 'luxor',
        amount: 1000,
        currency: 'EGP',
        dayIndex: 1,
      },
    ],
  );
  await trip(
    'I5',
    'U1',
    'Mixed-currency day trip',
    ItineraryVisibility.PRIVATE,
    plusDays(D, 18),
    [
      day(
        'cairo',
        'Food in pounds, a tour in dollars.',
        [{ name: 'Private Nile dinner cruise', cost: [50, 'USD'] }],
        [[BudgetCategory.FOOD, 1000, 'EGP']],
      ),
    ],
  );
  await trip(
    'I6',
    'U5',
    "Tarek's Cairo highlights",
    ItineraryVisibility.PUBLIC,
    plusDays(D, 20),
    [day('cairo', 'Highlights.', [{ name: 'Al-Azhar Park' }])],
  );
  await trip(
    'I7',
    'U2',
    'Luxor in two days',
    ItineraryVisibility.PUBLIC,
    plusDays(D, 25),
    [
      day('luxor', 'East bank.', [{ name: 'Karnak Temple' }]),
      day('luxor', 'West bank.', [{ name: 'Hatshepsut Temple' }]),
    ],
  );
  const clone = await publicTrips.clone(auth.U2, ids.I3);
  ids.I3c = String((clone as { _id: unknown })._id);
  log('I1-I7 and I3c (U2 cloned I3)');

  // --- Blog -------------------------------------------------------------------
  console.log('Posts, comments, likes');
  const post = async (
    k: string,
    user: string,
    title: string,
    body: string,
    tags: string[],
    status: PostStatus,
    images = 0,
  ) => {
    const p = await blog.create(auth[user], { title, body, tags, status });
    ids[k] = String(p._id);
    if (images) {
      await blog.addImages(
        auth[user],
        ids[k],
        Array.from({ length: images }, (_, i) =>
          pngUpload(`${title} ${i + 1}`),
        ),
      );
    }
  };
  const lorem = (topic: string) =>
    `${topic}. We spent the morning walking and the afternoon by the river. ` +
    'Tips: go early, carry water and cash, and leave time to sit and watch the boats.';
  await post(
    'P1',
    'U1',
    'Draft: packing for the Nile',
    lorem('Notes on what to pack for a Nile trip'),
    ['egypt', 'packing'],
    PostStatus.DRAFT,
    1,
  );
  await post(
    'P2',
    'U1',
    'A week on the Nile',
    lorem('Our week from Cairo to Aswan on the Nile'),
    ['egypt', 'nile'],
    PostStatus.PUBLISHED,
    2,
  );
  await post(
    'P3',
    'U2',
    'Street food in Downtown Cairo',
    lorem('Where we ate koshary and feteer'),
    ['cairo', 'food'],
    PostStatus.PUBLISHED,
  );
  await post(
    'P15',
    'U5',
    'Cairo on a long weekend',
    lorem('Three days in Cairo'),
    ['cairo'],
    PostStatus.PUBLISHED,
  );
  await post(
    'P16',
    'U6',
    'First time in Riyadh',
    lorem('A short business trip to Riyadh'),
    ['riyadh'],
    PostStatus.PUBLISHED,
  );
  const luxorTitles = [
    'Sunrise balloon over Luxor',
    'Luxor temples in one day',
    'Where to eat in Luxor',
    'Luxor west bank by bicycle',
    'A felucca afternoon in Luxor',
    'Luxor on a budget',
    'Luxor museum guide',
    'Karnak sound and light in Luxor',
    'Luxor with kids',
    'Luxor to Aswan by train',
    'Hidden tombs of Luxor',
  ];
  for (const [i, title] of luxorTitles.entries()) {
    await post(
      `P${i + 4}`,
      `X${i + 1}`,
      title,
      lorem(`${title} in Luxor`),
      ['luxor', 'egypt'],
      PostStatus.PUBLISHED,
    );
  }

  const comment = async (
    k: string,
    user: string,
    postKey: string,
    body: string,
  ) => {
    const c = await comments.create(auth[user], ids[postKey], { body });
    ids[k] = String(c._id);
  };
  await comment(
    'C1',
    'U2',
    'P2',
    'Great tips, saving this for our trip in March!',
  );
  await comments.like(auth.U2, ids.P2);
  ids.L1 = 'like by U2 on P2';
  await comment('C2', 'X1', 'P2', 'This is just an ad, nothing useful here.');
  await comment(
    'C-U5',
    'U5',
    'P2',
    'How many days would you recommend for Aswan?',
  );
  await comment(
    'C3',
    'U7',
    'P6',
    'Buy cheap tours from my site, best prices!!!',
  );

  // P4-P14: distinct likes + comments, except P13 and P14 (same score,
  // P13 published later). Scores 12 down to 3, then 2 and 2.
  const pool = [
    'U1',
    'U2',
    'U5',
    'U6',
    'U7',
    ...Array.from({ length: 11 }, (_, i) => `X${i + 1}`),
  ];
  const scores = [12, 11, 10, 9, 8, 7, 6, 5, 4, 2, 2];
  for (const [i, score] of scores.entries()) {
    const k = `P${i + 4}`;
    const author = `X${i + 1}`;
    const already = k === 'P6' ? 1 : 0; // C3
    const likers = pool.filter((u) => u !== author).slice(0, score - already);
    for (const u of likers) await comments.like(auth[u], ids[k]);
    const publishedAt = new Date(Date.now() - (30 - i * 2) * DAY);
    await postsM.updateOne({ _id: ids[k] }, { $set: { publishedAt } });
  }
  const scoreOf = async (k: string) => {
    const p = await postsM
      .findById(ids[k], { likeCount: 1, commentCount: 1 })
      .lean();
    return (p?.likeCount ?? 0) + (p?.commentCount ?? 0);
  };
  for (const [i, score] of scores.entries()) {
    const got = await scoreOf(`P${i + 4}`);
    if (got !== score)
      throw new Error(`P${i + 4} score ${got}, expected ${score}`);
  }
  log('P1-P16, C1-C3, L1; P4-P14 scores 12..4, then 2 and 2');

  // --- Reports (REP1-REP4) ------------------------------------------------------
  console.log('Reports');
  const report = async (
    k: string,
    user: string,
    targetType: ReportTargetType,
    target: string,
    reason: string,
  ) => {
    const r = await reports.create(auth[user], {
      targetType,
      targetId: ids[target],
      reason,
    });
    ids[k] = String((r as { _id: unknown })._id);
  };
  await report(
    'REP1',
    'X3',
    ReportTargetType.POST,
    'P5',
    'Copied from another website.',
  );
  await report('REP2', 'X4', ReportTargetType.COMMENT, 'C2', 'Spam comment.');
  await report(
    'REP3',
    'X6',
    ReportTargetType.REVIEW,
    'RV1-5',
    'This review is about a different hotel.',
  );
  await report(
    'REP4',
    'X7',
    ReportTargetType.ITINERARY,
    'I7',
    'Inappropriate title and content.',
  );

  // --- Admin actions (LOG1, U3) --------------------------------------------------
  await admin.suspend(auth.A1, ids.U3, 'Evaluation: suspended traveler (U3)');
  log('U3 suspended; audit log has 6 admin actions');

  // --- Exchange rates (FX1) ---------------------------------------------------------
  console.log('Exchange rates');
  try {
    const r = await fx.getRates();
    // Yesterday's copy, so the FX failure test (FXF) has older rates to fall back on.
    const yesterday = plusDays(r.date, -1);
    await rates.updateOne(
      { date: yesterday },
      {
        $set: {
          date: yesterday,
          base: 'USD',
          rates: r.rates,
          fetchedAt: new Date(Date.now() - DAY),
        },
      },
      { upsert: true },
    );
    log(`rates cached for ${r.date} (1 USD = ${r.rates.EGP} EGP)`);
  } catch (err) {
    notes.push(
      `Exchange rates could not be fetched (${(err as Error).message}); run npm run eval:slot before the slot.`,
    );
  }

  // --- Handout ------------------------------------------------------------------------
  const flightInfo = async (k: string) => {
    const f = await flightsM.findById(ids[k]).lean();
    const air = await airlinesM.findById(f!.airlineId, { code: 1 }).lean();
    return { f: f!, code: air!.code };
  };
  const lines: string[] = [];
  const row = (...cells: string[]) => lines.push(`| ${cells.join(' | ')} |`);
  lines.push(`# Final evaluation handout (D = ${D})`, '');
  lines.push(
    'Generated by `npm run eval:seed`. Keep private: it holds every password. Platform currency EGP.',
    '',
  );
  lines.push('## Accounts', '');
  row('Seed ID', 'Role', 'Name', 'Email', 'Password', 'Notes');
  row('---', '---', '---', '---', '---', '---');
  for (const a of ACCOUNTS)
    row(a.key, a.role, a.name, a.email, pw[a.key], a.note);
  for (const m of MODERATORS)
    row(
      m.key,
      m.role,
      m.name,
      m.email,
      pw[m.key],
      `Assigned to ${m.provider} only`,
    );
  lines.push('', '## Live-scenario inputs (not seeded)', '');
  lines.push(
    `- ACC-S01 registration: email \`new.traveler.${D.replace(/-/g, '')}@wayfare.test\`, any password with a letter and a digit.`,
  );
  lines.push(
    `- ADM-S01 NEW-MOD: email \`new.moderator.${D.replace(/-/g, '')}@wayfare.test\`, temporary password \`${pw['NEW-MOD']}\`.`,
  );
  lines.push(
    '- ADM-S01 AL3: airline "Delta Nile Airways", code `DN`, logo `evaluation/output/files/airline-logo.png`.',
  );
  lines.push(
    '- ADM-S01 H3: hotel "Maadi Riverside Lodge", 5 Road 9, Maadi, Cairo (city cairo, EG), 4 stars, photo `evaluation/output/files/valid.jpg`.',
  );
  lines.push(
    `- EMPTY search: CAI to HND on ${plusDays(D, 5)} (no flights on that route at all).`,
  );
  lines.push('', '## Flights', '');
  row(
    'Seed ID',
    'Number',
    'Route',
    'Departure (local)',
    'Departure (UTC)',
    'Arrival (local)',
    'Arrival (UTC)',
    'Id',
  );
  row('---', '---', '---', '---', '---', '---', '---', '---');
  const tzOf: Record<string, string> = {
    CAI: CAIRO,
    LXR: CAIRO,
    DXB: 'Asia/Dubai',
    LHR: 'Europe/London',
    CDG: 'Europe/Paris',
    RUH: 'Asia/Riyadh',
    JFK: 'America/New_York',
  };
  for (const k of [
    'F1',
    'F2',
    'F3',
    'F4',
    'F5',
    'F6',
    'F7',
    'F8',
    'F9',
    'F10',
    'F11',
  ]) {
    const { f, code } = await flightInfo(k);
    row(
      k,
      `${code} ${f.flightNumber}`,
      `${f.from} → ${f.to}`,
      `${utcToLocal(f.departureAt, tzOf[f.from])} ${tzOf[f.from]}`,
      f.departureAt.toISOString(),
      `${utcToLocal(f.arrivalAt, tzOf[f.to])} ${tzOf[f.to]}`,
      f.arrivalAt.toISOString(),
      ids[k],
    );
  }
  lines.push(
    '',
    'F3 has exactly 1 Economy seat. F4 was rescheduled once (NOT1). F7 crosses time zones (New York to London).',
    '',
  );
  lines.push('## Bookings', '');
  row('Seed ID', 'Owner', 'Reference', 'Id');
  row('---', '---', '---', '---');
  const owners: Record<string, string> = {
    FB1: 'U1',
    FB2: 'U1',
    FB3: 'U2',
    FB4: 'U6',
    FB5: 'U2',
    FB6: 'U1',
    FB7: 'U2',
    HB1: 'U1',
    HB2: 'U1',
    HB3: 'U2',
    HB4: 'U2',
    HB5: 'U2',
    HB6: 'U1',
  };
  for (const k of Object.keys(owners))
    row(k, owners[k], ids[`${k}.ref`] ?? '-', ids[k]);
  lines.push(
    '',
    'FB3 cancelled on D refunds 500 (50%); HB4 cancelled on D refunds 450 (50%).',
    '',
  );
  lines.push('## Other ids', '');
  row('Seed ID', 'Id');
  row('---', '---');
  const skip = new Set([
    ...ACCOUNTS.map((a) => a.key),
    ...MODERATORS.map((m) => m.key),
    ...Object.keys(owners),
  ]);
  for (const [k, v] of Object.entries(ids)) {
    if (!skip.has(k) && !k.endsWith('.ref') && !k.endsWith('.stay')) row(k, v);
  }
  lines.push('', '## Before the slot', '');
  lines.push(
    "1. `npm run eval:slot` (U4 lock, U2 idle session, HOLD-F5, today's rates). U2: log in first, run it, then ACC-S06.",
  );
  lines.push(
    '2. `stripe listen --forward-to localhost:3000/api/payments/webhook` running.',
  );
  lines.push(
    '3. Backend on this database: `npm run build` then `npm run eval:start`. Frontend: `NEXT_PUBLIC_PLATFORM_CURRENCY=EGP` in `frontend/.env.local`.',
  );
  if (notes.length)
    lines.push('', '## Warnings', '', ...notes.map((n) => `- ${n}`));
  const handout = writeOutput('handout.md', lines.join('\n') + '\n');
  writeOutput('ids.json', JSON.stringify({ D, ids }, null, 2) + '\n');
  for (const n of notes) console.warn(`WARNING: ${n}`);
  return handout;
}
