import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import {
  RawIngest, HistoricalRecord, DateExpression, Source, Citation,
} from '../entities';
import { IngestionService } from './ingestion.service';
import { IngestionProcessor } from './ingestion.processor';
import { IngestionController } from './ingestion.controller';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      RawIngest, HistoricalRecord, DateExpression, Source, Citation,
    ]),
    BullModule.registerQueue({ name: 'ingestion' }),
    AuthModule,
  ],
  providers: [IngestionService, IngestionProcessor],
  controllers: [IngestionController],
})
export class IngestionModule {}