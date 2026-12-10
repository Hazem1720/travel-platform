import { NestFactory } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'crypto';
import { Model, Types } from 'mongoose';
import { AppModule } from '../app.module';
import { Airline } from '../airlines/schemas/airline.schema';
import { Post, PostStatus } from '../blog/schemas/post.schema';
import { localDate, localToUtc } from '../common/helpers/time-zone';
import { AccountStatus, Role } from '../common/enums/role.enum';
import {
  CabinCategory,
  Flight,
  FlightStatus,
} from '../flights/schemas/flight.schema';
import { Hotel } from '../hotels/schemas/hotel.schema';
import { Room } from '../hotels/schemas/room.schema';
import {
  BudgetCategory,
  Itinerary,
  ItineraryVisibility,
} from '../itineraries/schemas/itinerary.schema';
import { User } from '../users/schemas/user.schema';
import { loadReferenceData } from './reference-data';

// Demo content so the site does not look empty: hotels with rooms, airlines
// with two weeks of flights, travellers who wrote stories and shared trips.
//
//   npm run seed:demo              add or refresh the demo content
//   npm run seed:demo -- --remove  delete every demo record again
//
// Every record has a fixed id derived from a key below, so a re-run updates
// the same records instead of adding copies, and --remove deletes exactly
// these. The demo travellers get a random password nobody knows: they exist
// to author content and cannot be logged in to. Nothing here is a booking,
// payment, review or rating.

/** A stable ObjectId for a demo record, from its key. */
const oid = (key: string) =>
  new Types.ObjectId(
    createHash('md5').update(`wayfare-demo:${key}`).digest('hex').slice(0, 24),
  );

const DAY = 86_400_000;
const today = () => new Date().toISOString().slice(0, 10);
const plusDays = (date: string, n: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + n * DAY)
    .toISOString()
    .slice(0, 10);

// --- Travellers who author the stories and trips ---------------------------

const AUTHORS = [
  { key: 'mariam', name: 'Mariam Adel', currency: 'EGP' },
  { key: 'youssef', name: 'Youssef Kamal', currency: 'EGP' },
  { key: 'nour', name: 'Nour Hassan', currency: 'AED' },
] as const;

// --- Hotels -----------------------------------------------------------------

const HOTELS = [
  {
    key: 'nile-garden',
    name: 'Nile Garden Hotel',
    address: '14 Corniche El Nil, Garden City',
    cityId: 'cairo',
    countryCode: 'EG',
    starClass: 4,
    description:
      'A quiet hotel on the Nile, ten minutes from Tahrir Square. Rooms on the river side look over the water and the city lights.',
    amenities: ['wifi', 'pool', 'breakfast', 'ac', 'airport_shuttle'],
    // [name, type, beds, sleeps, price per night in USD cents]
    rooms: [
      ['101', 'Double', 1, 2, 9500],
      ['102', 'Twin', 2, 2, 9000],
      ['201', 'Family', 2, 4, 15500],
      ['301', 'Nile Suite', 1, 2, 22000],
    ],
  },
  {
    key: 'creekside',
    name: 'Creekside Hotel',
    address: 'Al Seef Road, Bur Dubai',
    cityId: 'dubai',
    countryCode: 'AE',
    starClass: 5,
    description:
      'On Dubai Creek, a short walk from the old souks and the abra boats. A rooftop pool looks across to Deira.',
    amenities: ['wifi', 'pool', 'spa', 'gym', 'breakfast'],
    rooms: [
      ['1201', 'King', 1, 2, 24000],
      ['1202', 'Twin', 2, 2, 23000],
      ['1401', 'Creek Suite', 2, 4, 41000],
    ],
  },
  {
    key: 'rive-gauche',
    name: 'Hotel Rive Gauche',
    address: '22 Rue Jacob, 6th arrondissement',
    cityId: 'paris',
    countryCode: 'FR',
    starClass: 3,
    description:
      'A small hotel on a Left Bank side street, between Saint-Germain and the Seine. The Louvre is fifteen minutes on foot.',
    amenities: ['wifi', 'breakfast', 'ac'],
    rooms: [
      ['11', 'Double', 1, 2, 16000],
      ['12', 'Single', 1, 1, 11000],
      ['21', 'Triple', 2, 3, 21000],
    ],
  },
  {
    key: 'asakusa-river',
    name: 'Asakusa River Inn',
    address: '2-5 Hanakawado, Taito City',
    cityId: 'tokyo',
    countryCode: 'JP',
    starClass: 3,
    description:
      'A calm inn by the Sumida River, five minutes from Senso-ji. Japanese-style rooms with futons, and a shared bath.',
    amenities: ['wifi', 'breakfast', 'ac', 'laundry'],
    rooms: [
      ['A1', 'Japanese Twin', 2, 2, 12000],
      ['A2', 'Japanese Family', 3, 4, 19000],
      ['B1', 'Western Double', 1, 2, 13500],
    ],
  },
] as const;

const HOTEL_TIERS = [
  { daysBefore: 7, refundPercent: 100 },
  { daysBefore: 2, refundPercent: 50 },
];

// --- Airlines and flights ----------------------------------------------------

const AIRLINES = [
  { key: 'falcon', name: 'Falcon Air', code: 'FQ' },
  { key: 'cedar', name: 'Cedar Airways', code: 'CQ' },
] as const;

// [airline, number, from, to, local departure time, minutes, economy $, business $]
const ROUTES = [
  ['falcon', 'FQ101', 'CAI', 'DXB', '09:30', 215, 260, 780],
  ['falcon', 'FQ102', 'DXB', 'CAI', '14:45', 240, 270, 790],
  ['falcon', 'FQ201', 'CAI', 'RUH', '07:15', 140, 190, 560],
  ['falcon', 'FQ202', 'RUH', 'CAI', '11:40', 165, 195, 570],
  ['falcon', 'FQ301', 'DXB', 'HND', '02:40', 590, 720, 2400],
  ['falcon', 'FQ302', 'HND', 'DXB', '22:30', 660, 740, 2450],
  ['cedar', 'CQ401', 'CAI', 'CDG', '10:20', 300, 340, 1150],
  ['cedar', 'CQ402', 'CDG', 'CAI', '16:50', 285, 350, 1160],
  ['cedar', 'CQ501', 'CDG', 'FRA', '08:05', 75, 120, 380],
  ['cedar', 'CQ502', 'FRA', 'CDG', '18:35', 75, 125, 385],
  ['cedar', 'CQ601', 'LHR', 'JFK', '11:00', 480, 520, 1900],
  ['cedar', 'CQ602', 'JFK', 'LHR', '19:30', 415, 510, 1880],
] as const;
const FLIGHT_DAYS = 21;

const AIRLINE_TIERS = [
  { daysBefore: 14, refundPercent: 100 },
  { daysBefore: 3, refundPercent: 50 },
];

// --- Stories and trips ------------------------------------------------------

type DayPlan = {
  city: string;
  notes?: string;
  activities: [string, string | null, number | null, string?][];
  budgets?: [`${BudgetCategory}`, number, string][];
};

const TRIPS: {
  key: string;
  author: (typeof AUTHORS)[number]['key'];
  title: string;
  countries: string[];
  startIn: number;
  days: DayPlan[];
}[] = [
  {
    key: 'tokyo-budget',
    author: 'mariam',
    title: 'Four days in Tokyo on a student budget',
    countries: ['JP'],
    startIn: 30,
    days: [
      {
        city: 'tokyo',
        notes: 'Arrive early, leave bags at the inn.',
        activities: [
          [
            'Senso-ji Temple at opening',
            '06:30',
            0,
            'Quiet before the crowds.',
          ],
          ['Ramen near Ueno', '12:30', 1200, 'Under 1,500 yen.'],
        ],
        budgets: [['food', 3500, 'JPY']],
      },
      {
        city: 'tokyo',
        activities: [
          ['Tsukiji outer market', '07:00', 2500],
          ['Free view from the Tokyo Metropolitan Building', '16:00', 0],
        ],
        budgets: [
          ['in_city_transport', 1200, 'JPY'],
          ['food', 4000, 'JPY'],
        ],
      },
      {
        city: 'tokyo',
        activities: [['Day trip to Kamakura', '08:30', 2000]],
        budgets: [['in_city_transport', 1900, 'JPY']],
      },
      {
        city: 'tokyo',
        notes: 'Souvenirs, then the airport.',
        activities: [['Akihabara', '10:00', null]],
      },
    ],
  },
  {
    key: 'paris-frankfurt',
    author: 'youssef',
    title: 'Paris and Frankfurt by train in a long weekend',
    countries: ['FR', 'DE'],
    startIn: 18,
    days: [
      {
        city: 'paris',
        activities: [
          [
            'Louvre Museum at opening',
            '09:00',
            22,
            'Book the time slot online.',
          ],
          ['Walk along the Seine', '17:00', 0],
        ],
        budgets: [['food', 45, 'EUR']],
      },
      {
        city: 'paris',
        activities: [['Montmartre and Sacré-Coeur', '10:00', 0]],
        budgets: [
          ['food', 40, 'EUR'],
          ['in_city_transport', 16, 'EUR'],
        ],
      },
      {
        city: 'frankfurt',
        notes: 'Morning train from Gare de l’Est, about 4 hours.',
        activities: [['Römerberg old town square', '15:00', 0]],
        budgets: [['food', 35, 'EUR']],
      },
    ],
  },
  {
    key: 'dubai-parents',
    author: 'nour',
    title: 'Dubai with my parents: slow days, early dinners',
    countries: ['AE'],
    startIn: 45,
    days: [
      {
        city: 'dubai',
        activities: [
          ['Abra ride across the Creek', '10:00', 1, 'One dirham each way.'],
          ['Gold and spice souks', '11:00', null],
        ],
        budgets: [['food', 220, 'AED']],
      },
      {
        city: 'dubai',
        activities: [
          [
            'Burj Khalifa observation deck',
            '17:30',
            169,
            'Sunset slot, book ahead.',
          ],
          ['Dubai Fountain show', '20:00', 0],
        ],
        budgets: [
          ['activities', 507, 'AED'],
          ['food', 260, 'AED'],
        ],
      },
      {
        city: 'dubai',
        notes: 'A rest day by the pool.',
        activities: [['Long lunch at the hotel', '13:00', null]],
      },
    ],
  },
];

const POSTS = [
  {
    key: 'tokyo-ramen',
    author: 'mariam',
    trip: 'tokyo-budget',
    title: 'Tokyo on 10,000 yen a day is possible',
    tags: ['tokyo', 'budget', 'food'],
    daysAgo: 6,
    body: [
      'I had four days and very little money, and Tokyo still felt generous. Most of the best things were free: temples at dawn, the view from the government building, whole afternoons walking between neighbourhoods.',
      'Food was the surprise. A bowl of ramen near Ueno cost less than a coffee at home, and the convenience stores are genuinely good for breakfast.',
      'I stayed by the Sumida River in a small inn with futons. Waking up five minutes from Senso-ji meant seeing it almost empty at 6:30.',
    ],
  },
  {
    key: 'paris-train',
    author: 'youssef',
    trip: 'paris-frankfurt',
    title: 'Two cities, one weekend, no flights between them',
    tags: ['paris', 'frankfurt', 'trains'],
    daysAgo: 12,
    body: [
      'Flying from Paris to Frankfurt takes about as long as the train once you count the airports, so we took the train from Gare de l’Est and watched France turn into Germany.',
      'In Paris, go to the Louvre right at opening with a timed ticket. By eleven it is a different place.',
      'Frankfurt was calmer than I expected. The Römerberg square is small but lovely at dusk.',
    ],
  },
  {
    key: 'dubai-slow',
    author: 'nour',
    trip: 'dubai-parents',
    title: 'Planning Dubai for parents who hate rushing',
    tags: ['dubai', 'family', 'slow travel'],
    daysAgo: 3,
    body: [
      'My parents wanted to see Dubai without the marathon days, so we planned one thing in the morning and one in the evening, with long lunches in between.',
      'The abra across the Creek was their favourite moment, and it costs one dirham. The souks are right there on the other side.',
      'Book the Burj Khalifa for sunset and leave time to sit by the fountain afterwards.',
    ],
  },
  {
    key: 'cairo-first-time',
    author: 'youssef',
    trip: null,
    title: 'What I tell friends visiting Cairo for the first time',
    tags: ['cairo', 'egypt', 'tips'],
    daysAgo: 20,
    body: [
      'Go to the Pyramids early, and give the Grand Egyptian Museum a full afternoon.',
      'Stay near the Nile if you can. Garden City and Zamalek are quieter, and an evening walk along the Corniche is the best way to end a long day.',
    ],
  },
] as const;

async function run() {
  const remove = process.argv.includes('--remove');
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });
  try {
    const model = <T>(name: string) => app.get<Model<T>>(getModelToken(name));
    const users = model<User>(User.name);
    const hotels = model<Hotel>(Hotel.name);
    const rooms = model<Room>(Room.name);
    const airlines = model<Airline>(Airline.name);
    const flights = model<Flight>(Flight.name);
    const posts = model<Post>(Post.name);
    const itineraries = model<Itinerary>(Itinerary.name);

    const authorIds = AUTHORS.map((a) => oid(`user:${a.key}`));
    const hotelIds = HOTELS.map((h) => oid(`hotel:${h.key}`));
    const airlineIds = AIRLINES.map((a) => oid(`airline:${a.key}`));

    if (remove) {
      const r = await Promise.all([
        posts.deleteMany({ authorId: { $in: authorIds } }),
        itineraries.deleteMany({ ownerId: { $in: authorIds } }),
        flights.deleteMany({ airlineId: { $in: airlineIds } }),
        airlines.deleteMany({ _id: { $in: airlineIds } }),
        rooms.deleteMany({ hotelId: { $in: hotelIds } }),
        hotels.deleteMany({ _id: { $in: hotelIds } }),
        users.deleteMany({ _id: { $in: authorIds } }),
      ]);
      const names = [
        'posts',
        'trips',
        'flights',
        'airlines',
        'rooms',
        'hotels',
        'travellers',
      ];
      console.log(
        'Removed demo content:',
        r.map((x, i) => `${x.deletedCount} ${names[i]}`).join(', '),
      );
      return;
    }

    const start = today();
    const zones = new Map(
      loadReferenceData().airports.map((a) => [a._id, a.timeZone]),
    );

    // Travellers: a random password nobody knows, so nobody can log in.
    for (const a of AUTHORS) {
      const passwordHash = await bcrypt.hash(
        randomBytes(24).toString('hex'),
        10,
      );
      await users.updateOne(
        { _id: oid(`user:${a.key}`) },
        {
          $set: {
            name: a.name,
            email: `${a.key}@demo.wayfare.test`,
            role: Role.USER,
            status: AccountStatus.ACTIVE,
            preferredCurrency: a.currency,
            emailVerified: true,
          },
          $setOnInsert: {
            passwordHash,
            acceptedTermsAt: new Date(),
            createdAt: new Date(Date.now() - 60 * DAY),
          },
        },
        { upsert: true, timestamps: false },
      );
    }

    // Hotels and their rooms, bookable for the next 120 days.
    let roomCount = 0;
    for (const h of HOTELS) {
      const hotelId = oid(`hotel:${h.key}`);
      await hotels.updateOne(
        { _id: hotelId },
        {
          $set: {
            name: h.name,
            address: h.address,
            cityId: h.cityId,
            countryCode: h.countryCode,
            description: h.description,
            starClass: h.starClass,
            amenities: [...h.amenities],
            isActive: true,
            checkInTime: '14:00',
            checkOutTime: '12:00',
            cancellationTiers: HOTEL_TIERS,
          },
          $setOnInsert: { images: [], ratingAverage: 0, ratingCount: 0 },
        },
        { upsert: true },
      );
      for (const [name, type, beds, maxOccupancy, price] of h.rooms) {
        await rooms.updateOne(
          { _id: oid(`room:${h.key}:${name}`) },
          {
            $set: {
              hotelId,
              name,
              type,
              beds,
              maxOccupancy,
              pricePerNight: price, // already USD cents
              bookableRanges: [{ from: start, to: plusDays(start, 120) }],
              isActive: true,
            },
          },
          { upsert: true },
        );
        roomCount++;
      }
    }

    // Airlines and three weeks of daily flights from today.
    for (const a of AIRLINES) {
      await airlines.updateOne(
        { _id: oid(`airline:${a.key}`) },
        {
          $set: {
            name: a.name,
            code: a.code,
            isActive: true,
            extraBagPrice: 4500,
            maxExtraBags: 2,
            cancellationTiers: AIRLINE_TIERS,
          },
          $setOnInsert: { logo: null },
        },
        { upsert: true },
      );
    }
    let flightCount = 0;
    for (let d = 1; d <= FLIGHT_DAYS; d++) {
      const date = plusDays(start, d);
      for (const [air, number, from, to, time, minutes, eco, biz] of ROUTES) {
        const zone = zones.get(from)!;
        const departureAt = localToUtc(`${date}T${time}`, zone);
        const key = `flight:${number}:${date}`;
        const cabin = (
          category: CabinCategory,
          seats: number,
          price: number,
          bags: number,
        ) => ({
          _id: oid(`${key}:${category}`),
          category,
          totalSeats: seats,
          price: price * 100,
          freeBags: bags,
          maxKgPerBag: 23,
        });
        await flights.updateOne(
          { _id: oid(key) },
          {
            $set: {
              airlineId: oid(`airline:${air}`),
              flightNumber: number,
              from,
              to,
              departureAt,
              arrivalAt: new Date(departureAt.getTime() + minutes * 60_000),
              departureDate: localDate(departureAt, zone),
              status: FlightStatus.SCHEDULED,
            },
            // Seat counts stay as they are on a re-run, so bookings made on
            // demo flights are never undone.
            $setOnInsert: {
              cabins: [
                {
                  ...cabin(CabinCategory.ECONOMY, 120, eco, 1),
                  bookedSeats: 0,
                  heldSeats: 0,
                },
                {
                  ...cabin(CabinCategory.BUSINESS, 16, biz, 2),
                  bookedSeats: 0,
                  heldSeats: 0,
                },
              ],
            },
          },
          { upsert: true },
        );
        flightCount++;
      }
    }

    // Public trips.
    for (const t of TRIPS) {
      await itineraries.updateOne(
        { _id: oid(`trip:${t.key}`) },
        {
          $set: {
            ownerId: oid(`user:${t.author}`),
            title: t.title,
            countries: t.countries,
            startDate: new Date(`${plusDays(start, t.startIn)}T00:00:00Z`),
            visibility: ItineraryVisibility.PUBLIC,
            hidden: false,
            clonedFrom: null,
            transportCosts: [],
            days: t.days.map((day, i) => ({
              _id: oid(`trip:${t.key}:day:${i}`),
              cityId: day.city,
              notes: day.notes ?? '',
              activities: day.activities.map(
                ([name, time, cost, description], j) => ({
                  _id: oid(`trip:${t.key}:day:${i}:act:${j}`),
                  name,
                  time,
                  description: description ?? '',
                  cost:
                    cost === null
                      ? null
                      : {
                          amount: cost,
                          currency: tripCurrency(t.countries[0]),
                        },
                  images: [],
                }),
              ),
              budgets: (day.budgets ?? []).map(
                ([category, amount, currency], j) => ({
                  _id: oid(`trip:${t.key}:day:${i}:budget:${j}`),
                  category: category as BudgetCategory,
                  amount,
                  currency,
                  note: '',
                }),
              ),
            })),
          },
          $setOnInsert: { linkedBookings: [] },
        },
        { upsert: true },
      );
    }

    // Published stories, some with their trip attached (BLG-13).
    for (const p of POSTS) {
      const publishedAt = new Date(Date.now() - p.daysAgo * DAY);
      await posts.updateOne(
        { _id: oid(`post:${p.key}`) },
        {
          $set: {
            authorId: oid(`user:${p.author}`),
            title: p.title,
            body: p.body.join('\n\n'),
            tags: [...p.tags],
            status: PostStatus.PUBLISHED,
            publishedAt,
            hidden: false,
            itineraryId: p.trip ? oid(`trip:${p.trip}`) : null,
          },
          $setOnInsert: { images: [], likeCount: 0, commentCount: 0 },
        },
        { upsert: true },
      );
    }

    console.log(
      `Demo content ready: ${AUTHORS.length} travellers, ${HOTELS.length} hotels with ${roomCount} rooms, ` +
        `${AIRLINES.length} airlines with ${flightCount} flights (${FLIGHT_DAYS} days), ` +
        `${TRIPS.length} public trips, ${POSTS.length} stories. Remove with: npm run seed:demo -- --remove`,
    );
  } finally {
    await app.close();
  }
}

/** Activity costs in each trip's local currency. */
function tripCurrency(country: string): string {
  return (
    { JP: 'JPY', FR: 'EUR', DE: 'EUR', AE: 'AED', EG: 'EGP' }[country] ?? 'USD'
  );
}

run().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
