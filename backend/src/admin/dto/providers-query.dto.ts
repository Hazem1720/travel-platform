import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { PaginationQueryDto } from '../../common/pagination/pagination-query.dto';

// ACC-13: GET /api/admin/providers?type=hotel&page=1 (10 per page, GEN-05).
export class ProvidersQueryDto extends PaginationQueryDto {
  @ApiProperty({ enum: ['hotel', 'airline'], example: 'hotel' })
  @IsIn(['hotel', 'airline'], { message: 'type must be hotel or airline' })
  type: 'hotel' | 'airline';
}
