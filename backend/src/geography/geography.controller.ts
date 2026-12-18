import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { GeographyService } from './geography.service';
import { JwtAuthGuard, Roles, RolesGuard } from '../auth/jwt.guard';

@Controller('api/geography')
export class GeographyController {
  constructor(private svc: GeographyService) {}

  @Get('borders')
  borders(@Query('year') year: string) {
    return this.svc.bordersByYear(Number(year) || 1200);
  }

  @Get('years')
  years() {
    return this.svc.listYears();
  }

  @Post('borders/import')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'editor')
  importBorders(
    @Body()
    body: {
      year: number;
      sourceUrl: string;
      sourceName: string;
      license: string;
      features: any[];
    },
  ) {
    return this.svc.insertBatch(
      body.year,
      body.features,
      body.sourceUrl,
      body.sourceName,
      body.license,
    );
  }
}
