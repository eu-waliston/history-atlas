import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { IngestionService } from './ingestion.service';
import { JwtAuthGuard, Roles, RolesGuard } from '../auth/jwt.guard';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'editor')
@Controller('api/ingestion')
export class IngestionController {
  constructor(private svc: IngestionService) {}

  @Post('enqueue')
  enqueue(@Body() body: { provider: string; q?: string; limit?: number }) {
    return this.svc.enqueue(body?.provider, body?.q, body?.limit ?? 10);
  }

  @Post('run-now')
  run(@Body() body: { provider: string; q?: string; limit?: number }) {
    return this.svc.run(body?.provider, body?.q, body?.limit ?? 10);
  }
}
