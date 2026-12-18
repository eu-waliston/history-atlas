import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  User, HistoricalRecord, DateExpression, Source, Citation,
} from './entities';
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
    // Usuários
    if ((await this.users.count()) === 0) {
      await this.auth.createUser('admin@atlas.local', 'change-me', 'admin');
      await this.auth.createUser('editor@atlas.local', 'change-me', 'editor');
      await this.auth.createUser('reviewer@atlas.local', 'change-me', 'reviewer');
      console.log('Seeded users: admin@atlas.local / change-me');
    }

    // Registros de exemplo (se vazio)
    if ((await this.records.count()) > 0) return;

    const seed = [
      {
        title: 'Revolução Neolítica',
        type: 'process',
        summary: 'Transição para agricultura e pastoreio, em múltiplas regiões.',
        description: 'Processo de longa duração, não evento único. Datas aproximadas e regionais.',
        region: 'global', themes: ['economia', 'ambiente', 'tecnologia'],
        date: { yearValue: -10000, startYear: -10000, endYear: -10000, precision: 'circa', originalText: 'c. 10000 AEC' },
        coords: { lon: 35, lat: 33 },
        sources: [{
          type: 'secondary', title: 'Neolithic Revolution',
          author: 'Encyclopaedia Britannica', year: 2023,
          url: 'https://www.britannica.com/event/Neolithic-Revolution',
        }],
      },
      {
        title: 'Império Romano',
        type: 'civilization',
        summary: 'Formação política que integrou o Mediterrâneo.',
        description: 'A data de 476 EC é convenção para o Ocidente. O Oriente dura até 1453.',
        region: 'europe', themes: ['politica', 'cultura', 'guerra'],
        date: { startYear: -27, endYear: 476, precision: 'range' },
        coords: { lon: 12.5, lat: 41.9 },
        sources: [{
          type: 'secondary', title: 'Roman Empire',
          author: 'Encyclopaedia Britannica', year: 2023,
          url: 'https://www.britannica.com/place/Roman-Empire',
        }],
      },
      {
        title: 'Queda de Constantinopla',
        type: 'event',
        summary: 'Conquista otomana; fim convencional do Império Romano do Oriente.',
        description: 'Convenção historiográfica com data bem atestada.',
        region: 'europe', themes: ['guerra', 'politica'],
        date: { yearValue: 1453, startYear: 1453, endYear: 1453, precision: 'exact' },
        coords: { lon: 28.98, lat: 41.01 },
        sources: [{
          type: 'secondary', title: 'Fall of Constantinople',
          author: 'Encyclopaedia Britannica', year: 2023,
          url: 'https://www.britannica.com/event/Fall-of-Constantinople-1453',
        }],
      },
    ];

    for (const s of seed) {
      const date = await this.dates.save(this.dates.create(s.date));
      const rec = await this.records.save(this.records.create({
        type: s.type, title: s.title,
        summary: s.summary, description: s.description,
        region: s.region, themes: s.themes,
        editorialStatus: 'verified',
        dateExpression: date,
        geom: s.coords ? { type: 'Point', coordinates: [s.coords.lon, s.coords.lat] } : undefined,
        license: 'CC-BY-SA', rightsStatus: 'known',
      }));
      for (const src of s.sources) {
        const srcRow = await this.sources.save(this.sources.create({
          sourceType: src.type as any, title: src.title,
          author: src.author, publicationYear: src.year,
          url: src.url, rightsStatus: 'known',
        }));
        await this.citations.save(this.citations.create({
          recordId: rec.id, sourceId: srcRow.id,
        }));
      }
    }
    console.log('Seeded 3 sample records');
  }
}