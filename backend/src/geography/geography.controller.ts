import { Controller, Get, Query } from '@nestjs/common';
import { GeographyService } from './geography.service';

@Controller('api/geography')
export class GeographyController {
  constructor(private svc: GeographyService) {}

  @Get('borders')
  borders(@Query('year') year: string) {
    return this.svc.bordersByYear(Number(year) || 1200);
  }

  @Get('years')
  years() { return this.svc.listYears(); }
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'editor')
@Post('borders/import')
importBorders(@Body() body: {
  year: number; sourceUrl: string; sourceName: string;
  license: string; features: any[];
}) {
  return this.svc.insertBatch(
    body.year, body.features, body.sourceUrl, body.sourceName, body.license,
  );
}