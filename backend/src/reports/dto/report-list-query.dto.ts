import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../common/pagination/pagination-query.dto';

// F39 (GEN-14): the admin sees the closed reports too, not only the open ones.
export class ReportListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    enum: ['open', 'closed'],
    default: 'open',
    description:
      'open: waiting for a decision, newest first. closed: dismissed or resolved, most recently closed first.',
  })
  @IsOptional()
  @IsIn(['open', 'closed'])
  status?: 'open' | 'closed';
}
