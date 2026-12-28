import { Body, BadRequestException, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { GeographyService } from './geography.service';
import { JwtAuthGuard, Roles, RolesGuard } from '../auth/jwt.guard';

@Controller('api/geography')
export class GeographyController {
  constructor(private svc: GeographyService) {}

  @Get('borders')
  borders(@Query('year') year: string) {
    const parsed = year === undefined ? 1200 : Number(year);
    if (!Number.isInteger(parsed) || parsed < -100000 || parsed > 10000) {
      throw new BadRequestException('year must be a valid historical year');
    }
    return this.svc.bordersByYear(parsed);
  }

  @Get('years')
  years() {
    return this.svc.listYears();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'editor')
  @Post('borders/import')
  importBorders(@Body() body: {
    year: number;
    sourceUrl: string;
    sourceName: string;
    license: string;
    features: any[];
  }) {
    return this.svc.insertBatch(
      body?.year,
      body?.features,
      body?.sourceUrl,
      body?.sourceName,
      body?.license,
    );
  }
}
