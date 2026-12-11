import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsOptional, IsString, Matches } from 'class-validator';
import { PaginationQueryDto } from '../../common/pagination/pagination-query.dto';
import { IsDateOnly } from '../../hotels/dto/date-only';
import { FlightStatus } from '../schemas/flight.schema';
import { IATA_CODE } from './create-flight.dto';

const trimUpper = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toUpperCase() : value;

// F20 (GEN-15): an airline with 130 flights needs to find one quickly.
export class FlightQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: FlightStatus, example: FlightStatus.SCHEDULED })
  @IsOptional()
  @IsEnum(FlightStatus)
  status?: FlightStatus;

  @ApiPropertyOptional({
    example: 'NP1',
    description: 'Flight number or its beginning (NP1 finds NP101, NP120...)',
  })
  @IsOptional()
  @Transform(trimUpper)
  @IsString()
  @Matches(/^[A-Z0-9]{1,7}$/, {
    message: 'number must be letters and digits, such as NP101',
  })
  number?: string;

  @ApiPropertyOptional({ example: 'CAI', description: 'Departure airport' })
  @IsOptional()
  @Transform(trimUpper)
  @IsString()
  @Matches(IATA_CODE, { message: 'from must be a 3-letter IATA code' })
  from?: string;

  @ApiPropertyOptional({ example: 'DXB', description: 'Arrival airport' })
  @IsOptional()
  @Transform(trimUpper)
  @IsString()
  @Matches(IATA_CODE, { message: 'to must be a 3-letter IATA code' })
  to?: string;

  @ApiPropertyOptional({
    example: '2026-12-01',
    description: 'Local departure date at the departure airport',
  })
  @IsOptional()
  @IsDateOnly()
  date?: string;
}
