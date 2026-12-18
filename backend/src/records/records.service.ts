import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import {
  HistoricalRecord, DateExpression, Citation, Source, RecordVersion, MediaAsset,
} from '../entities';

@Injectable()
export class RecordsService {
  constructor(
    @InjectRepository(HistoricalRecord) private records: Repository<HistoricalRecord>,
    @InjectRepository(DateExpression) private dates: Repository<DateExpression>,
    @InjectRepository(Citation) private citations: Repository<Citation>,
    @InjectRepository(Source) private sources: Repository<Source>,
    @InjectRepository(RecordVersion) private versions: Repository<RecordVersion>,
    @InjectRepository(MediaAsset) private media: Repository<MediaAsset>,
  ) {}

  async list(q: {
    from?: number; to?: number; region?: string; theme?: string;
    status?: string; text?: string; limit?: number;
  }) {
    const qb = this.records.createQueryBuilder('r')
      .leftJoinAndSelect('r.dateExpression', 'd')
      .where('r.editorialStatus IN (:...ok)', { ok: ['verified', 'published', 'disputed'] });

    if (q.region) qb.andWhere('r.region = :region', { region: q.region });
    if (q.theme) qb.andWhere(':theme = ANY(r.themes)', { theme: q.theme });
    if (q.text) qb.andWhere('(r.title ILIKE :t OR r.summary ILIKE :t)', { t: `%${q.text}%` });
    if (q.from !== undefined) qb.andWhere(
      'COALESCE(d.startYear, d.yearValue) >= :from', { from: q.from });
    if (q.to !== undefined) qb.andWhere(
      'COALESCE(d.endYear, d.yearValue) <= :to', { to: q.to });

    qb.orderBy('COALESCE(d.startYear, d.yearValue)', 'ASC');
    qb.limit(Math.min(q.limit ?? 500, 2000));
    const rows = await qb.getMany();
    return Promise.all(rows.map(r => this.decorate(r)));
  }

  async findOne(id: string) {
    const r = await this.records.findOne({ where: { id } });
    if (!r) throw new NotFoundException();
    return this.decorate(r);
  }

  private async decorate(r: HistoricalRecord) {
    const [citations, media, versions] = await Promise.all([
      this.citations.find({ where: { recordId: r.id }, relations: ['source'] }),
      this.media.find({ where: { recordId: r.id } }),
      this.versions.count({ where: { recordId: r.id } }),
    ]);
    return {
      id: r.id,
      title: r.title,
      type: r.type,
      summary: r.summary,
      description: r.description,
      region: r.region,
      themes: r.themes,
      editorialStatus: r.editorialStatus,
      version: r.version,
      versionCount: versions,
      license: r.license,
      rightsStatus: r.rightsStatus,
      date: r.dateExpression ? {
        display: this.formatDate(r.dateExpression),
        start: r.dateExpression.startYear ?? r.dateExpression.yearValue,
        end: r.dateExpression.endYear ?? r.dateExpression.yearValue,
        precision: r.dateExpression.precision,
        originalText: r.dateExpression.originalText,
      } : null,
      coords: r.geom ? {
        lon: r.geom.coordinates[0], lat: r.geom.coordinates[1],
      } : null,
      sources: citations.map(c => ({
        type: c.source.sourceType,
        title: c.source.title,
        author: c.source.author,
        institution: c.source.institution,
        year: c.source.publicationYear,
        url: c.source.url,
        license: c.source.license,
        rightsStatus: c.source.rightsStatus,
        claimText: c.claimText,
        locator: c.locator,
      })),
      media: media.map(m => ({
        mediaType: m.mediaType, url: m.url,
        license: m.license, rightsStatus: m.rightsStatus,
        isReconstruction: m.isReconstruction,
      })),
    };
  }

  formatDate(d: DateExpression): string {
    const y = d.startYear ?? d.yearValue;
    const e = d.endYear ?? d.yearValue;
    const f = (n: number) => n < 0 ? `${-n} AEC` : `${n} EC`;
    if (d.precision === 'range' && y !== e) return `${f(y)}–${f(e)}`;
    if (d.precision === 'circa' || d.precision === 'approximate') return `c. ${f(y)}`;
    if (d.precision === 'disputed') return `? ${f(y)} (contestada)`;
    return f(y);
  }

  async create(data: any, userId?: string) {
    const date = await this.dates.save(this.dates.create(data.date));
    const rec = await this.records.save(this.records.create({
      type: data.type || 'event',
      title: data.title,
      summary: data.summary,
      description: data.description,
      region: data.region,
      themes: data.themes || [],
      editorialStatus: data.status || 'imported',
      dateExpression: date,
      geom: data.coords ? {
        type: 'Point', coordinates: [data.coords.lon, data.coords.lat],
      } : undefined,
    }));
    if (data.sources) {
      for (const s of data.sources) {
        const src = await this.sources.save(this.sources.create({
          sourceType: s.type || 'secondary',
          title: s.title,
          author: s.author,
          institution: s.institution,
          publicationYear: s.year,
          url: s.url,
          license: s.license,
          rightsStatus: s.rightsStatus || 'known',
        }));
        await this.citations.save(this.citations.create({
          recordId: rec.id, sourceId: src.id, claimText: s.claimText,
        }));
      }
    }
    return this.findOne(rec.id);
  }

  async update(id: string, patch: any, userId: string, reason?: string) {
    const r = await this.records.findOne({ where: { id } });
    if (!r) throw new NotFoundException();

    // Snapshot before update
    await this.versions.save(this.versions.create({
      recordId: r.id,
      versionNumber: r.version,
      snapshot: await this.findOne(id),
      changeDescription: reason || 'update',
      changedBy: userId,
    }));

    Object.assign(r, {
      title: patch.title ?? r.title,
      summary: patch.summary ?? r.summary,
      description: patch.description ?? r.description,
      region: patch.region ?? r.region,
      themes: patch.themes ?? r.themes,
      editorialStatus: patch.editorialStatus ?? r.editorialStatus,
      version: r.version + 1,
    });
    await this.records.save(r);
    return this.findOne(id);
  }

  async versions(id: string) {
    const vs = await this.versions.find({
      where: { recordId: id }, order: { versionNumber: 'DESC' },
    });
    return vs.map(v => ({
      id: v.id, versionNumber: v.versionNumber,
      changeDescription: v.changeDescription,
      changedBy: v.changedBy, createdAt: v.createdAt,
      snapshot: v.snapshot,
    }));
  }
}