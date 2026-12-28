import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Border } from '../entities';

@Injectable()
export class GeographyService {
  constructor(@InjectRepository(Border) private borders: Repository<Border>) {}

  async bordersByYear(year: number) {
    const target = await this.borders.createQueryBuilder('b')
      .select('b.year', 'year')
      .where('b.year <= :year', { year })
      .orderBy('b.year', 'DESC')
      .limit(1)
      .getRawOne<{ year: number }>();

    if (!target) {
      return { type: 'FeatureCollection', features: [], year: null };
    }

    const rows = await this.borders.find({
      where: { year: Number(target.year) },
      order: { name: 'ASC' },
    });

    return {
      type: 'FeatureCollection',
      year: Number(target.year),
      features: rows.map(row => ({
        type: 'Feature',
        properties: {
          name: row.name,
          year: row.year,
          license: row.license,
          source: row.sourceName,
          sourceUrl: row.sourceUrl,
        },
        geometry: row.geom,
      })),
    };
  }

  async insertBatch(
    year: number,
    features: any[],
    sourceUrl: string,
    sourceName: string,
    license: string,
  ) {
    if (!Number.isInteger(year) || year < -100000 || year > 10000) {
      throw new BadRequestException('Invalid historical year');
    }
    if (!Array.isArray(features) || features.length === 0 || features.length > 5000) {
      throw new BadRequestException('features must contain between 1 and 5000 items');
    }
    if (!sourceUrl || !/^https:\/\//i.test(sourceUrl) || !sourceName || !license) {
      throw new BadRequestException('A valid source URL, source name and license are required');
    }

    const rows = features.map((feature, index) => {
      const geometry = feature?.geometry;
      if (!geometry || !['Polygon', 'MultiPolygon'].includes(geometry.type) ||
          !Array.isArray(geometry.coordinates)) {
        throw new BadRequestException(`Invalid polygon geometry at feature ${index}`);
      }
      const geom = geometry.type === 'Polygon'
        ? { type: 'MultiPolygon', coordinates: [geometry.coordinates] }
        : geometry;
      return this.borders.create({
        name: String(feature.properties?.name || feature.properties?.NAME || 'Desconhecido').slice(0, 255),
        year,
        geom,
        license,
        sourceUrl,
        sourceName: String(sourceName).slice(0, 255),
      });
    });

    await this.borders.save(rows);
    return { inserted: rows.length, year };
  }

  async listYears() {
    const rows = await this.borders.createQueryBuilder('b')
      .select('DISTINCT b.year', 'year')
      .orderBy('b.year', 'ASC')
      .getRawMany<{ year: number }>();
    return rows.map(row => Number(row.year));
  }
}
