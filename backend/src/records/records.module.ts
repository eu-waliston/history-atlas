import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RecordsService } from './records.service';
import { RecordsController } from './records.controller';
import {
  HistoricalRecord, DateExpression, Citation, Source, RecordVersion, MediaAsset,
} from '../entities';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      HistoricalRecord, DateExpression, Citation, Source, RecordVersion, MediaAsset,
    ]),
    AuthModule,
  ],
  providers: [RecordsService],
  controllers: [RecordsController],
  exports: [RecordsService],
})
export class RecordsModule {}