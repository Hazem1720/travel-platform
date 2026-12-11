import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { FlightQueryDto } from './flight-query.dto';

const errorsOf = async (query: Record<string, string>) =>
  (await validate(plainToInstance(FlightQueryDto, query))).map(
    (e) => e.property,
  );

describe('FlightQueryDto (F20)', () => {
  it('accepts a number prefix, a route and a date, uppercasing codes', async () => {
    const dto = plainToInstance(FlightQueryDto, {
      number: ' np1 ',
      from: 'cai',
      to: 'dxb',
      date: '2026-12-01',
    });
    expect(await validate(dto)).toEqual([]);
    expect([dto.number, dto.from, dto.to]).toEqual(['NP1', 'CAI', 'DXB']);
  });

  it('refuses regex characters, bad codes and impossible dates', async () => {
    expect(
      await errorsOf({ number: 'NP.*', from: 'CAIRO', date: '2026-02-30' }),
    ).toEqual(['number', 'from', 'date']);
  });
});
