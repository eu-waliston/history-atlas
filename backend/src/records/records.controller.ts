import {
  BadRequestException, Body, Controller, Get, Param, Patch, Post, Query,
  Req, UseGuards,
} from '@nestjs/common';
import { RecordsService } from './records.service';
import { JwtAuthGuard, Roles, RolesGuard } from '../auth/jwt.guard';

@Controller('api/records')
export class RecordsController {
  constructor(private svc: RecordsService) {}

  @Get()
  list(@Query() query: any) {
    const from = query.from === undefined ? undefined : Number(query.from);
    const to = query.to === undefined ? undefined : Number(query.to);
    const limit = query.limit === undefined ? 500 : Number(query.limit);
    if ((from !== undefined && !Number.isInteger(from)) ||
        (to !== undefined && !Number.isInteger(to)) ||
        !Number.isInteger(limit) || limit < 1) {
      throw new BadRequestException('from, to and limit must be valid integers');
    }
    return this.svc.list({
      from,
      to,
      region: query.region,
      theme: query.theme,
      status: query.status,
      text: query.q,
      limit,
    });
  }

  @Get(':id')
  one(@Param('id') id: string) {
    return this.svc.findOne(id);
  }

  @Get(':id/versions')
  versions(@Param('id') id: string) {
    return this.svc.versions(id);
  }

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
    return this.svc.update(id, body, req.user?.sub, body?.reason);
  }
}
