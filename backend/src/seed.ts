import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { User, HistoricalRecord, DateExpression, Source, Citation } from './entities';
import { AuthService } from './auth/auth.service';

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  constructor(
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(HistoricalRecord) private records: Repository<HistoricalRecord>,
    @InjectRepository(DateExpression) private dates: Repository<DateExpression>,
    @InjectRepository(Source) private sources: Repository<Source>,
    @InjectRepository(Citation) private citations: Repository<Citation>,
    private auth: AuthService,
  ) {}

  async onApplicationBootstrap() {
    await this.users.delete({ email: In(['admin@atlas.local', 'editor@atlas.local', 'reviewer@atlas.local']) });
    const adminEmail = process.env.BOOTSTRAP_ADMIN_EMAIL;
    const adminPassword = process.env.BOOTSTRAP_ADMIN_PASSWORD;
    if (!adminEmail || !adminPassword) {
      throw new Error('Set BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD before starting the application');
    }
    await this.auth.bootstrapAdmin(adminEmail, adminPassword);
    console.log('Bootstrap administrator configured from environment.');
    if ((await this.records.count()) > 0) return;

    const seed: Array<{
      title: string; type: string; summary: string; description: string; region: string;
      themes: string[]; date: Partial<DateExpression>; coords: { lon: number; lat: number };
      sources: Array<{ type: string; title: string; author: string; year: number; url: string }>;
    }> = [
      {
        title: 'Revolução Neolítica', type: 'process',
        summary: 'Transição para agricultura e pastoreio, em múltiplas regiões.',
        description: 'Processo de longa duração, não evento único. Datas aproximadas e regionais.',
        region: 'global', themes: ['economia', 'ambiente', 'tecnologia'],
        date: { yearValue: -10000, startYear: -10000, endYear: -10000, precision: 'circa', originalText: 'c. 10000 AEC' },
        coords: { lon: 35, lat: 33 },
        sources: [{ type: 'secondary', title: 'Neolithic Revolution', author: 'Encyclopaedia Britannica', year: 2023, url: 'https://www.britannica.com/event/Neolithic-Revolution' }],
      },
      {
        title: 'Império Romano', type: 'civilization',
        summary: 'Formação política que integrou o Mediterrâneo.',
        description: 'A data de 476 EC é convenção para o Ocidente. O Oriente dura até 1453.',
        region: 'europe', themes: ['politica', 'cultura', 'guerra'],
        date: { startYear: -27, endYear: 476, precision: 'range' },
        coords: { lon: 12.5, lat: 41.9 },
        sources: [{ type: 'secondary', title: 'Roman Empire', author: 'Encyclopaedia Britannica', year: 2023, url: 'https://www.britannica.com/place/Roman-Empire' }],
      },
      {
        title: 'Queda de Constantinopla', type: 'event',
        summary: 'Conquista otomana; fim convencional do Império Romano do Oriente.',
        description: 'Convenção historiográfica com data bem atestada.',
        region: 'europe', themes: ['guerra', 'politica'],
        date: { yearValue: 1453, startYear: 1453, endYear: 1453, precision: 'exact' },
        coords: { lon: 28.98, lat: 41.01 },
        sources: [{ type: 'secondary', title: 'Fall of Constantinople', author: 'Encyclopaedia Britannica', year: 2023, url: 'https://www.britannica.com/event/Fall-of-Constantinople-1453' }],
      },
    ];

    for (const item of seed) {
      const date = await this.dates.save(this.dates.create(item.date));
      const record = await this.records.save(this.records.create({
        type: item.type, title: item.title, summary: item.summary, description: item.description,
        region: item.region, themes: item.themes, editorialStatus: 'verified',
        dateExpression: date,
        geom: { type: 'Point', coordinates: [item.coords.lon, item.coords.lat] },
        rightsStatus: 'unknown',
      }));
      for (const source of item.sources) {
        const sourceRow = await this.sources.save(this.sources.create({
          sourceType: source.type as any, title: source.title, author: source.author,
          publicationYear: source.year, url: source.url, rightsStatus: 'unknown',
        }));
        await this.citations.save(this.citations.create({ recordId: record.id, sourceId: sourceRow.id }));
      }
    }
    console.log('Seeded 3 sample historical records.');
  }
}
