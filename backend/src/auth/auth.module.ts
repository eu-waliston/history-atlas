import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../entities';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtAuthGuard, LoginRateLimitGuard, RolesGuard } from './jwt.guard';

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret || jwtSecret.length < 32 || /replace-with|change-me/i.test(jwtSecret)) {
  throw new Error('JWT_SECRET must be a unique random secret with at least 32 characters');
}

@Module({
  imports: [
    TypeOrmModule.forFeature([User]),
    JwtModule.register({ secret: jwtSecret, signOptions: { expiresIn: '2h' } }),
  ],
  providers: [AuthService, JwtAuthGuard, RolesGuard, LoginRateLimitGuard],
  controllers: [AuthController],
  exports: [AuthService, JwtModule, JwtAuthGuard, RolesGuard],
})
export class AuthModule {}
