import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ReportListQueryDto } from './report-list-query.dto';

describe('ReportListQueryDto (F39)', () => {
  it('accepts open, closed or nothing, and refuses anything else', async () => {
    for (const status of ['open', 'closed', undefined]) {
      expect(
        await validate(plainToInstance(ReportListQueryDto, { status })),
      ).toEqual([]);
    }
    const errors = await validate(
      plainToInstance(ReportListQueryDto, { status: 'dismissed' }),
    );
    expect(errors.map((e) => e.property)).toEqual(['status']);
  });
});
