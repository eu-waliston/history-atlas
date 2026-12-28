import { Body, Controller, Get, Post, UseGuards, Req, BadRequestException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard, LoginRateLimitGuard } from './jwt.guard';

@Controller('api/auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  @UseGuards(LoginRateLimitGuard)
  @Post('login')
  async login(@Body() body: { email: string; password: string }, @Req() req: any) {
    if (!body || typeof body.email !== 'string' || typeof body.password !== 'string') {
      throw new BadRequestException('email and password are required');
    }
    const result = await this.auth.login(body.email, body.password);
    LoginRateLimitGuard.reset(req.loginRateLimitKey);
    return result;
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  me(@Req() req: any) {
    return req.user;
  }
}
