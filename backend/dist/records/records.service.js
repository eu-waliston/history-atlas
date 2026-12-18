"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RecordsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../entities");
let RecordsService = class RecordsService {
    records;
    dates;
    citations;
    sources;
    versions;
    media;
    constructor(records, dates, citations, sources, versions, media) {
        this.records = records;
        this.dates = dates;
        this.citations = citations;
        this.sources = sources;
        this.versions = versions;
        this.media = media;
    }
    async list(q) {
        const qb = this.records.createQueryBuilder('r')
            .leftJoinAndSelect('r.dateExpression', 'd')
            .where('r.editorialStatus IN (:...ok)', { ok: ['verified', 'published', 'disputed'] });
        if (q.region)
            qb.andWhere('r.region = :region', { region: q.region });
        if (q.theme)
            qb.andWhere(':theme = ANY(r.themes)', { theme: q.theme });
        if (q.text)
            qb.andWhere('(r.title ILIKE :t OR r.summary ILIKE :t)', { t: `%${q.text}%` });
        if (q.from !== undefined)
            qb.andWhere('COALESCE(d.startYear, d.yearValue) >= :from', { from: q.from });
        if (q.to !== undefined)
            qb.andWhere('COALESCE(d.endYear, d.yearValue) <= :to', { to: q.to });
        qb.orderBy('COALESCE(d.startYear, d.yearValue)', 'ASC');
        qb.limit(Math.min(q.limit ?? 500, 2000));
        const rows = await qb.getMany();
        return Promise.all(rows.map(r => this.decorate(r)));
    }
    async findOne(id) {
        const r = await this.records.findOne({ where: { id } });
        if (!r)
            throw new common_1.NotFoundException();
        return this.decorate(r);
    }
    async decorate(r) {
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
    formatDate(d) {
        const y = d.startYear ?? d.yearValue;
        const e = d.endYear ?? d.yearValue;
        const f = (n) => n < 0 ? `${-n} AEC` : `${n} EC`;
        if (d.precision === 'range' && y !== e)
            return `${f(y)}–${f(e)}`;
        if (d.precision === 'circa' || d.precision === 'approximate')
            return `c. ${f(y)}`;
        if (d.precision === 'disputed')
            return `? ${f(y)} (contestada)`;
        return f(y);
    }
    async create(data, userId) {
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
    async update(id, patch, userId, reason) {
        const r = await this.records.findOne({ where: { id } });
        if (!r)
            throw new common_1.NotFoundException();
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
    async versions(id) {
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
};
exports.RecordsService = RecordsService;
exports.RecordsService = RecordsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.HistoricalRecord)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.DateExpression)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.Citation)),
    __param(3, (0, typeorm_1.InjectRepository)(entities_1.Source)),
    __param(4, (0, typeorm_1.InjectRepository)(entities_1.RecordVersion)),
    __param(5, (0, typeorm_1.InjectRepository)(entities_1.MediaAsset)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], RecordsService);
