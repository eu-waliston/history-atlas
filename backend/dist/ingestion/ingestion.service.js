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
exports.IngestionService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const bullmq_1 = require("@nestjs/bullmq");
const bullmq_2 = require("bullmq");
const entities_1 = require("../entities");
const adapters_1 = require("./adapters");
let IngestionService = class IngestionService {
    raw;
    records;
    dates;
    sources;
    citations;
    queue;
    constructor(raw, records, dates, sources, citations, queue) {
        this.raw = raw;
        this.records = records;
        this.dates = dates;
        this.sources = sources;
        this.citations = citations;
        this.queue = queue;
    }
    async enqueue(provider, q, limit = 10) {
        await this.queue.add('fetch', { provider, q, limit });
        return { queued: true };
    }
    async run(provider, q, limit = 10) {
        const adapter = adapters_1.ADAPTERS.find(a => a.name === provider);
        if (!adapter)
            throw new Error(`Unknown provider ${provider}`);
        const normalized = await adapter.fetch({ q, limit });
        const created = [];
        const skipped = [];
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
            if (exists) {
                skipped.push(r.externalId);
                continue;
            }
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
                rightsStatus: r.rightsStatus || 'unknown',
            }));
            for (const s of r.sources || []) {
                const src = await this.sources.save(this.sources.create({
                    sourceType: s.type || 'database',
                    title: s.title,
                    author: s.author,
                    institution: s.institution,
                    publicationYear: s.year,
                    url: s.url,
                    license: s.license,
                    rightsStatus: s.rightsStatus || 'unknown',
                }));
                await this.citations.save(this.citations.create({
                    recordId: rec.id, sourceId: src.id,
                }));
            }
            created.push(rec.id);
        }
        return { provider, created, skipped, total: normalized.length };
    }
};
exports.IngestionService = IngestionService;
exports.IngestionService = IngestionService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.RawIngest)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.HistoricalRecord)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.DateExpression)),
    __param(3, (0, typeorm_1.InjectRepository)(entities_1.Source)),
    __param(4, (0, typeorm_1.InjectRepository)(entities_1.Citation)),
    __param(5, (0, bullmq_1.InjectQueue)('ingestion')),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        bullmq_2.Queue])
], IngestionService);
