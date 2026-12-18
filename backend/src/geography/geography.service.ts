import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Border } from '../entities';

@Injectable()
export class GeographyService {
  constructor(@InjectRepository(Border) private borders: Repository<Border>) {}

  async bordersByYear(year: number) {
    // Retorna o ano mais próximo ≤ year (fallback progressivo)
    const rows = await this.borders.createQueryBuilder('b')
      .where('b.year <= :y', { y: year })
      .orderBy('b.year', 'DESC')
      .limit(2000)
      .getMany();

    const targetYear = rows[0]?.year;
    if (targetYear == null) return { type: 'FeatureCollection', features: [], year: null };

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

  async insertBatch(year: number, features: any[], sourceUrl: string, sourceName: string, license: string) {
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
}
