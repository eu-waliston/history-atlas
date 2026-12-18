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
exports.GeographyService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../entities");
let GeographyService = class GeographyService {
    borders;
    constructor(borders) {
        this.borders = borders;
    }
    async bordersByYear(year) {
        // Retorna o ano mais próximo ≤ year (fallback progressivo)
        const rows = await this.borders.createQueryBuilder('b')
            .where('b.year <= :y', { y: year })
            .orderBy('b.year', 'DESC')
            .limit(2000)
            .getMany();
        const targetYear = rows[0]?.year;
        if (!targetYear)
            return { type: 'FeatureCollection', features: [], year: null };
        return {
            type: 'FeatureCollection',
            year: targetYear,
            features: rows
                .filter(r => r.year === targetYear)
                .map(r => ({
                type: 'Feature',
                properties: {
                    name: r.name,
                    year: r.year,
                    license: r.license,
                    source: r.sourceName,
                    sourceUrl: r.sourceUrl,
                },
                geometry: r.geom,
            })),
        };
    }
    async insertBatch(year, features, sourceUrl, sourceName, license) {
        const rows = features.map(f => this.borders.create({
            name: f.properties?.name || f.properties?.NAME || 'Desconhecido',
            year,
            geom: f.geometry,
            license,
            sourceUrl,
            sourceName,
        }));
        await this.borders.save(rows);
        return { inserted: rows.length, year };
    }
    async listYears() {
        const rows = await this.borders.createQueryBuilder('b')
            .select('DISTINCT b.year', 'year')
            .orderBy('b.year', 'ASC')
            .getRawMany();
        return rows.map(r => r.year);
    }
};
exports.GeographyService = GeographyService;
exports.GeographyService = GeographyService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.Border)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], GeographyService);
