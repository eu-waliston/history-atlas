import { Body, Controller, Get, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  HistoricalRecord, EditorialQueue, RawIngest,
} from '../entities';
import { JwtAuthGuard, Roles, RolesGuard } from '../auth/jwt.guard';
import { RecordsService } from '../records/records.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'editor', 'reviewer')
@Controller('api/editorial')
export class EditorialController {
  constructor(
    @InjectRepository(HistoricalRecord) private records: Repository<HistoricalRecord>,
    @InjectRepository(EditorialQueue) private queue: Repository<EditorialQueue>,
    @InjectRepository(RawIngest) private raw: Repository<RawIngest>,
    private recordsSvc: RecordsService,
  ) {}

  @Get('queue')
  async listQueue() {
    const pending = await this.records.find({
      where: { editorialStatus: 'imported' },
      order: { createdAt: 'DESC' }, take: 100,
    });
    return pending.map(r => ({
      id: r.id, title: r.title, type: r.type,
      provider: r.externalProvider, externalId: r.externalId,
      createdAt: r.createdAt, license: r.license,
      rightsStatus: r.rightsStatus,
    }));
  }

  @Patch('records/:id/status')
  async setStatus(
    @Req() req: any,
    @Body() body: { status: string; reason?: string },
  ) {
    const record = await this.recordsSvc.update(
      (req.params as any).id,
      { editorialStatus: body.status, reason: body.reason },
      req.user?.sub,
      body.reason || `status → ${body.status}`,
    );
    if (body.status === 'published') {
      await this.records.update((req.params as any).id, { publishedAt: new Date() });
    }
    await this.queue.save(this.queue.create({
      recordId: (req.params as any).id,
      action: 'status_change',
      payload: { status: body.status },
      status: 'done',
      requestedBy: req.user?.sub,
    }));
    return record;
  }

  @Get('raw/:provider/:externalId')
  async rawPayload(@Req() req: any) {
    const rows = await this.raw.find({
      where: {
        provider: (req.params as any).provider,
        externalId: (req.params as any).externalId,
      },
      order: { fetchedAt: 'DESC' }, take: 1,
    });
    return rows[0] || null;
  }
}