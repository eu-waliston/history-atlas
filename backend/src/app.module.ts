import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import {
  User, DateExpression, HistoricalRecord, Source, Citation, MediaAsset,
  RecordVersion, RawIngest, EditorialQueue, Border,
} from './entities';
import { AuthModule } from './auth/auth.module';
import { RecordsModule } from './records/records.module';
import { IngestionModule } from './ingestion/ingestion.module';
import { GeographyModule } from './geography/geography.module';
import { EditorialModule } from './editorial/editorial.module';
import { SeedService } from './seed';
import { HealthController } from './health.controller';
import { InitialSchema1700000000000 } from './migrations/1700000000000-InitialSchema';

const entities = [
  User, DateExpression, HistoricalRecord, Source, Citation, MediaAsset,
  RecordVersion, RawIngest, EditorialQueue, Border,
];

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DATABASE_URL,
      entities,
      migrations: [InitialSchema1700000000000],
      synchronize: process.env.TYPEORM_SYNCHRONIZE === 'true',
      migrationsRun: process.env.TYPEORM_SYNCHRONIZE !== 'true',
      retryAttempts: 10,
      retryDelay: 3000,
    }),
    BullModule.forRoot({
      connection: { url: process.env.REDIS_URL },
    }),
    TypeOrmModule.forFeature(entities),
    AuthModule,
    RecordsModule,
    IngestionModule,
    GeographyModule,
    EditorialModule,
  ],
  controllers: [HealthController],
  providers: [SeedService],
})
export class AppModule {}
