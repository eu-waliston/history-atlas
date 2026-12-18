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

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DATABASE_URL,
      entities: [
        User, DateExpression, HistoricalRecord, Source, Citation, MediaAsset,
        RecordVersion, RawIngest, EditorialQueue, Border,
      ],
      // Schema synchronization is for local development only. Production must use migrations.
      synchronize: process.env.TYPEORM_SYNCHRONIZE === 'true',
    }),
    BullModule.forRoot({
      connection: { url: process.env.REDIS_URL },
    }),
    TypeOrmModule.forFeature([
      User, DateExpression, HistoricalRecord, Source, Citation,
    ]),
    AuthModule, RecordsModule, IngestionModule, GeographyModule, EditorialModule,
  ],
  providers: [SeedService],
})
export class AppModule {}
