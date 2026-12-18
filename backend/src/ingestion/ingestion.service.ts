import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { RawIngest, HistoricalRecord, DateExpression, Source, Citation } from '../entities';
import { ADAPTERS } from './adapters';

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

  async enqueue(provider: string, q?: string, limit = 10) {
    await this.queue.add('fetch', { provider, q, limit });
    return { queued: true };
  }

  async run(provider: string, q?: string, limit = 10) {
    const adapter = ADAPTERS.find(a => a.name === provider);
    if (!adapter) throw new Error(`Unknown provider ${provider}`);

    const normalized = await adapter.fetch({ q, limit });
    const created: string[] = [];
    const skipped: string[] = [];

    for (const r of normalized) {
      // Preserva payload cru
      await this.raw.save(this.raw.create({
        provider,
        externalId: r.externalId,
        rawPayload: r.raw,
        adapterVersion: '1',
        fetchedAt: new Date(),
        processedAt: new Date(),
      }));

      // Dedup por provider+externalId
      const exists = await this.records.findOne({
        where: { externalProvider: provider, externalId: r.externalId },
      });
      if (exists) { skipped.push(r.externalId); continue; }

      const date = await this.dates.save(this.dates.create(r.date));
      const rec = await this.records.save(this.records.create({
        type: r.type,
        title: r.title,
        summary: r.summary,
        description: r.description,
        region: r.region,
        themes: r.themes || [],
        editorialStatus: 'imported',
        dateExpression: date,
        geom: r.coords
          ? { type: 'Point', coordinates: [r.coords.lon, r.coords.lat] }
          : undefined,
        externalProvider: provider,
        externalId: r.externalId,
        license: r.license,
        rightsStatus: (r.rightsStatus as any) || 'unknown',
      }));

      for (const s of r.sources || []) {
        const src = await this.sources.save(this.sources.create({
          sourceType: s.type as any || 'database',
          title: s.title,
          author: s.author,
          institution: s.institution,
          publicationYear: s.year,
          url: s.url,
          license: s.license,
          rightsStatus: (s.rightsStatus as any) || 'unknown',
        }));
        await this.citations.save(this.citations.create({
          recordId: rec.id, sourceId: src.id,
        }));
      }

      created.push(rec.id);
    }
    return { provider, created, skipped, total: normalized.length };
  }
}