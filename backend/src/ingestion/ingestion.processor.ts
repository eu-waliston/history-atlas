import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { IngestionService } from './ingestion.service';

@Processor('ingestion')
export class IngestionProcessor extends WorkerHost {
  constructor(private svc: IngestionService) { super(); }
  async process(job: Job) {
    if (job.name === 'fetch') {
      return this.svc.run(job.data.provider, job.data.q, job.data.limit);
    }
  }
}