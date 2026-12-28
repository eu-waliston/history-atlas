import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { RawIngest, HistoricalRecord, DateExpression, Source, Citation } from '../entities';
import { ADAPTERS } from './adapters/adapters';

@Injectable()
export class IngestionService {
  constructor(
    @InjectRepository(RawIngest) private raw: Repository<RawIngest>,
    @InjectRepository(HistoricalRecord) private records: Repository<HistoricalRecord>,
    @InjectRepository(DateExpression) private dates: Repository<DateExpression>,
    @InjectRepository(Source) private sources: Repository<Source>,
    @InjectRepository(Citation) private citations: Repository<Citation>,
    @InjectQueue('ingestion') private queue: Queue,
  ) {}

  private validate(provider: string, limit = 10) {
    if (!ADAPTERS.some(adapter => adapter.name === provider)) {
      throw new BadRequestException('Unknown provider: ' + provider);
    }
    if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
      throw new BadRequestException('limit must be an integer between 1 and 50');
    }
  }

  async enqueue(provider: string, q?: string, limit = 10) {
    this.validate(provider, limit);
    const job = await this.queue.add('fetch', { provider, q, limit }, {
      removeOnComplete: 100,
      removeOnFail: 500,
      attempts: 3,
      backoff: { type: 'exponential', delay: 3000 },
    });
    return { queued: true, jobId: job.id };
  }

  async run(provider: string, q?: string, limit = 10) {
    this.validate(provider, limit);
    const adapter = ADAPTERS.find(item => item.name === provider)!;
    const normalized = await adapter.fetch({ q, limit });
    const created: string[] = [];
    const skipped: string[] = [];

    for (const item of normalized) {
      if (!item.externalId || !item.title || !item.date) continue;
      await this.raw.save(this.raw.create({
        provider,
        externalId: item.externalId,
        rawPayload: item.raw,
        adapterVersion: '1',
        fetchedAt: new Date(),
        processedAt: new Date(),
      }));

      const exists = await this.records.findOne({
        where: { externalProvider: provider, externalId: item.externalId },
      });
      if (exists) {
        skipped.push(item.externalId);
        continue;
      }

      const date = await this.dates.save(this.dates.create(item.date as any));
      const record = await this.records.save(this.records.create({
        type: item.type || 'event',
        title: String(item.title).slice(0, 255),
        summary: item.summary,
        description: item.description,
        region: item.region,
        themes: Array.isArray(item.themes) ? item.themes : [],
        editorialStatus: 'imported',
        dateExpression: date,
        geom: item.coords
          ? { type: 'Point', coordinates: [item.coords.lon, item.coords.lat] }
          : undefined,
        externalProvider: provider,
        externalId: item.externalId,
        license: item.license,
        rightsStatus: (item.rightsStatus as any) || 'unknown',
      }));

      for (const citation of (item.sources || []).slice(0, 20)) {
        const source = await this.sources.save(this.sources.create({
          sourceType: (citation.type as any) || 'database',
          title: String(citation.title || 'External source').slice(0, 255),
          author: citation.author,
          institution: citation.institution,
          publicationYear: citation.year,
          url: citation.url,
          license: citation.license,
          rightsStatus: (citation.rightsStatus as any) || 'unknown',
        }));
        await this.citations.save(this.citations.create({
          recordId: record.id,
          sourceId: source.id,
        }));
      }
      created.push(record.id);
    }
    return { provider, created, skipped, total: normalized.length };
  }
}
