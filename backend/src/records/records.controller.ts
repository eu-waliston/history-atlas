import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { RecordsService } from './records.service';
import { JwtAuthGuard, Roles, RolesGuard } from '../auth/jwt.guard';

@Controller('api/records')
export class RecordsController {
  constructor(private svc: RecordsService) {}

  @Get()
  list(@Query() q: any) {
    return this.svc.list({
      from: q.from ? Number(q.from) : undefined,
      to: q.to ? Number(q.to) : undefined,
      region: q.region, theme: q.theme, status: q.status,
      text: q.q, limit: q.limit ? Number(q.limit) : 500,
    });
  }

  @Get(':id')
  one(@Param('id') id: string) { return this.svc.findOne(id); }

  @Get(':id/versions')
  versions(@Param('id') id: string) { return this.svc.versions(id); }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'editor', 'contributor')
  @Post()
  create(@Body() body: any, @Req() req: any) {
    return this.svc.create(body, req.user?.sub);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'editor', 'reviewer')
  @Patch(':id')
  update(@Param('id') id: string, @Body() body: any, @Req() req: any) {
    return this.svc.update(id, body, req.user?.sub, body.reason);
  }
}