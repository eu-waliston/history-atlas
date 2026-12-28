import { BadRequestException, Body, Controller, Get, Patch, Req, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { HistoricalRecord, EditorialQueue, RawIngest } from '../entities';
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
      where: { editorialStatus: In(['imported', 'in_review', 'verified', 'disputed']) },
      order: { createdAt: 'DESC' }, take: 200,
    });
    return pending.map(record => ({
      id: record.id, title: record.title, type: record.type,
      provider: record.externalProvider, externalId: record.externalId,
      createdAt: record.createdAt, license: record.license,
      rightsStatus: record.rightsStatus, editorialStatus: record.editorialStatus,
    }));
  }

  @Patch('records/:id/status')
  async setStatus(@Req() req: any, @Body() body: { status: string; reason?: string }) {
    if (!body || typeof body.status !== 'string') throw new BadRequestException('status is required');
    const id = req.params.id as string;
    const record = await this.recordsSvc.update(
      id, { editorialStatus: body.status }, req.user?.sub,
      body.reason || ('status → ' + body.status),
    );
    if (body.status === 'published') await this.records.update(id, { publishedAt: new Date() });
    await this.queue.save(this.queue.create({
      recordId: id, action: 'status_change', payload: { status: body.status },
      status: 'done', requestedBy: req.user?.sub,
    }));
    return record;
  }

  @Get('raw/:provider/:externalId')
  async rawPayload(@Req() req: any) {
    const rows = await this.raw.find({
      where: { provider: req.params.provider, externalId: req.params.externalId },
      order: { fetchedAt: 'DESC' }, take: 1,
    });
    return rows[0] || null;
  }
}
