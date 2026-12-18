import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  HistoricalRecord, EditorialQueue, RawIngest,
} from '../entities';
import { EditorialController } from './editorial.controller';
import { RecordsModule } from '../records/records.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([HistoricalRecord, EditorialQueue, RawIngest]),
    RecordsModule, AuthModule,
  ],
  controllers: [EditorialController],
})
export class EditorialModule {}