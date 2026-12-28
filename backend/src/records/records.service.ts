import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HistoricalRecord, DateExpression, Citation, Source, RecordVersion, MediaAsset } from '../entities';
import { formatHistoricalYear } from '../common/date-utils';

const PUBLIC_STATUSES = ['verified', 'published', 'disputed'];
const ALL_STATUSES = ['imported', 'in_review', ...PUBLIC_STATUSES, 'retired'];
const DATE_PRECISIONS = ['exact', 'circa', 'approximate', 'range', 'disputed'];

@Injectable()
export class RecordsService {
  constructor(
    @InjectRepository(HistoricalRecord) private records: Repository<HistoricalRecord>,
    @InjectRepository(DateExpression) private dates: Repository<DateExpression>,
    @InjectRepository(Citation) private citations: Repository<Citation>,
    @InjectRepository(Source) private sources: Repository<Source>,
    @InjectRepository(RecordVersion) private recordVersions: Repository<RecordVersion>,
    @InjectRepository(MediaAsset) private media: Repository<MediaAsset>,
  ) {}

  async list(q: { from?: number; to?: number; region?: string; theme?: string; status?: string; text?: string; limit?: number }) {
    if (q.status && !PUBLIC_STATUSES.includes(q.status)) throw new BadRequestException('Invalid public editorial status');
    const qb = this.records.createQueryBuilder('r')
      .leftJoinAndSelect('r.dateExpression', 'd')
      .where('r.editorialStatus IN (:...statuses)', { statuses: PUBLIC_STATUSES });
    if (q.region) qb.andWhere('r.region = :region', { region: q.region });
    if (q.theme) qb.andWhere(':theme = ANY(r.themes)', { theme: q.theme });
    if (q.status) qb.andWhere('r.editorialStatus = :status', { status: q.status });
    if (q.text?.trim()) qb.andWhere('(r.title ILIKE :text OR r.summary ILIKE :text)', { text: '%' + q.text.trim().slice(0, 120) + '%' });
    if (q.from !== undefined) qb.andWhere('COALESCE(d.endYear, d.yearValue, d.startYear) >= :from', { from: q.from });
    if (q.to !== undefined) qb.andWhere('COALESCE(d.startYear, d.yearValue, d.endYear) <= :to', { to: q.to });
    qb.orderBy('COALESCE(d.startYear, d.yearValue, d.endYear)', 'ASC')
      .addOrderBy('r.title', 'ASC').take(Math.max(1, Math.min(q.limit ?? 500, 2000)));
    const rows = await qb.getMany();
    return Promise.all(rows.map(record => this.decorate(record)));
  }

  async findOne(id: string, includeUnpublished = false) {
    const qb = this.records.createQueryBuilder('r').leftJoinAndSelect('r.dateExpression', 'd').where('r.id = :id', { id });
    if (!includeUnpublished) qb.andWhere('r.editorialStatus IN (:...statuses)', { statuses: PUBLIC_STATUSES });
    const record = await qb.getOne();
    if (!record) throw new NotFoundException();
    return this.decorate(record);
  }

  private async findEntity(id: string) {
    const record = await this.records.findOne({ where: { id } });
    if (!record) throw new NotFoundException();
    return record;
  }

  private async decorate(record: HistoricalRecord) {
    const [citations, media, versionCount] = await Promise.all([
      this.citations.find({ where: { recordId: record.id }, relations: ['source'] }),
      this.media.find({ where: { recordId: record.id } }),
      this.recordVersions.count({ where: { recordId: record.id } }),
    ]);
    const date = record.dateExpression;
    const start = date?.startYear ?? date?.yearValue ?? date?.endYear;
    const end = date?.endYear ?? date?.yearValue ?? date?.startYear;
    return {
      id: record.id, title: record.title, type: record.type, summary: record.summary,
      description: record.description, region: record.region, themes: record.themes,
      editorialStatus: record.editorialStatus, version: record.version, versionCount,
      license: record.license, rightsStatus: record.rightsStatus,
      date: date ? { display: this.formatDate(date), start, end, precision: date.precision, originalText: date.originalText } : null,
      coords: record.geom ? { lon: record.geom.coordinates[0], lat: record.geom.coordinates[1] } : null,
      sources: citations.map(citation => ({
        type: citation.source.sourceType, title: citation.source.title, author: citation.source.author,
        institution: citation.source.institution, year: citation.source.publicationYear, url: citation.source.url,
        license: citation.source.license, rightsStatus: citation.source.rightsStatus,
        claimText: citation.claimText, locator: citation.locator,
      })),
      media: media.map(item => ({ mediaType: item.mediaType, url: item.url, license: item.license, rightsStatus: item.rightsStatus, isReconstruction: item.isReconstruction })),
    };
  }

  formatDate(date: DateExpression): string {
    const start = date.startYear ?? date.yearValue ?? date.endYear;
    const end = date.endYear ?? date.yearValue ?? date.startYear;
    if (start === undefined || start === null) return 'Data desconhecida';
    if (date.precision === 'range' && end !== undefined && end !== null && start !== end) return formatHistoricalYear(start) + '–' + formatHistoricalYear(end);
    const prefix = date.precision === 'circa' || date.precision === 'approximate' ? 'c. ' : date.precision === 'disputed' ? '? ' : '';
    const suffix = date.precision === 'disputed' ? ' (contestada)' : '';
    return prefix + formatHistoricalYear(start) + suffix;
  }

  async create(data: any, _userId?: string) {
    if (!data || typeof data.title !== 'string' || !data.title.trim()) throw new BadRequestException('title is required');
    if (!data.date || typeof data.date !== 'object') throw new BadRequestException('date expression is required');
    if (!DATE_PRECISIONS.includes(data.date.precision || 'exact')) throw new BadRequestException('Invalid date precision');
    for (const key of ['yearValue', 'startYear', 'endYear']) {
      if (data.date[key] !== undefined && (!Number.isInteger(data.date[key]) || Math.abs(data.date[key]) > 100000)) throw new BadRequestException('Invalid date field: ' + key);
    }
    if (data.date.startYear != null && data.date.endYear != null && data.date.startYear > data.date.endYear) throw new BadRequestException('date startYear must be before endYear');
    const coords = data.coords;
    if (coords && (!Number.isFinite(coords.lon) || !Number.isFinite(coords.lat) || coords.lon < -180 || coords.lon > 180 || coords.lat < -90 || coords.lat > 90)) throw new BadRequestException('coordinates are invalid');
    const dateInput: Partial<DateExpression> = data.date as Partial<DateExpression>;
    const date = await this.dates.save(this.dates.create(dateInput));
    const record = await this.records.save(this.records.create({
      type: String(data.type || 'event').slice(0, 80), title: data.title.trim().slice(0, 255),
      summary: typeof data.summary === 'string' ? data.summary.slice(0, 5000) : undefined,
      description: typeof data.description === 'string' ? data.description.slice(0, 20000) : undefined,
      region: typeof data.region === 'string' ? data.region.slice(0, 120) : undefined,
      themes: Array.isArray(data.themes) ? data.themes.slice(0, 30).map(String) : [],
      editorialStatus: 'imported', dateExpression: date,
      geom: coords ? { type: 'Point', coordinates: [coords.lon, coords.lat] } : undefined,
    }));
    if (Array.isArray(data.sources)) {
      for (const source of data.sources.slice(0, 50)) {
        if (source.url) {
          let parsed: URL;
          try { parsed = new URL(source.url); } catch { throw new BadRequestException('source URL is invalid'); }
          if (!['http:', 'https:'].includes(parsed.protocol)) throw new BadRequestException('source URL must use HTTP or HTTPS');
        }
        const sourceRow = await this.sources.save(this.sources.create({
          sourceType: source.type || 'secondary', title: String(source.title || 'Untitled source').slice(0, 255),
          author: source.author, institution: source.institution, publicationYear: source.year,
          url: source.url, license: source.license, rightsStatus: source.rightsStatus || 'unknown',
        }));
        await this.citations.save(this.citations.create({ recordId: record.id, sourceId: sourceRow.id, claimText: source.claimText, locator: source.locator }));
      }
    }
    return this.decorate(record);
  }

  async update(id: string, patch: any, userId: string, reason?: string) {
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) throw new BadRequestException('A record update object is required');
    const record = await this.findEntity(id);
    if (patch.title !== undefined && (typeof patch.title !== 'string' || !patch.title.trim())) throw new BadRequestException('title cannot be empty');
    if (patch.themes !== undefined && (!Array.isArray(patch.themes) || patch.themes.length > 30)) throw new BadRequestException('themes must be an array with at most 30 items');
    const nextStatus = patch.editorialStatus ?? record.editorialStatus;
    if (!ALL_STATUSES.includes(nextStatus)) throw new BadRequestException('Invalid editorial status');
    const transitions: Record<string, string[]> = {
      imported: ['in_review', 'retired'], in_review: ['verified', 'disputed', 'retired'],
      verified: ['published', 'disputed', 'retired', 'in_review'], published: ['disputed', 'retired', 'in_review'],
      disputed: ['in_review', 'verified', 'retired'], retired: ['in_review'],
    };
    if (nextStatus !== record.editorialStatus && !transitions[record.editorialStatus]?.includes(nextStatus)) {
      throw new BadRequestException('Invalid status transition: ' + record.editorialStatus + ' → ' + nextStatus);
    }
    if (['verified', 'published'].includes(nextStatus) && nextStatus !== record.editorialStatus) {
      const citationCount = await this.citations.count({ where: { recordId: record.id } });
      if (!citationCount) throw new BadRequestException('At least one source citation is required before verification');
    }
    await this.recordVersions.save(this.recordVersions.create({
      recordId: record.id, versionNumber: record.version, snapshot: await this.decorate(record),
      changeDescription: String(reason || 'update').slice(0, 2000), changedBy: userId,
    }));
    Object.assign(record, {
      title: patch.title === undefined ? record.title : patch.title.trim().slice(0, 255),
      summary: patch.summary ?? record.summary, description: patch.description ?? record.description,
      region: patch.region ?? record.region, themes: patch.themes === undefined ? record.themes : patch.themes.map(String),
      editorialStatus: nextStatus, version: record.version + 1,
    });
    await this.records.save(record);
    return this.decorate(record);
  }

  async versions(id: string) {
    await this.findOne(id);
    const versions = await this.recordVersions.find({ where: { recordId: id }, order: { versionNumber: 'DESC' } });
    return versions.map(version => ({
      id: version.id, versionNumber: version.versionNumber, changeDescription: version.changeDescription,
      changedBy: version.changedBy, createdAt: version.createdAt, snapshot: version.snapshot,
    }));
  }
}
