import {
  CanActivate, ExecutionContext, Injectable, UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Reflector } from '@nestjs/core';
import { SetMetadata } from '@nestjs/common';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private jwt: JwtService) {}

  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest();
    const auth = req.headers.authorization || '';
    const [scheme, token] = auth.split(' ');
    if (scheme !== 'Bearer' || !token) throw new UnauthorizedException();
    try {
      req.user = await this.jwt.verifyAsync(token);
      return true;
    } catch {
      throw new UnauthorizedException();
    }
  }
}

export const ROLES_KEY = 'roles';
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(ctx: ExecutionContext) {
    const required = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      ctx.getHandler(), ctx.getClass(),
    ]);
    if (!required) return true;
    const req = ctx.switchToHttp().getRequest();
    return required.includes(req.user?.role);
  }
}

@Injectable()
export class LoginRateLimitGuard implements CanActivate {
  private static attempts = new Map<string, { count: number; resetAt: number }>();

  static reset(key: string) {
    this.attempts.delete(key);
  }

  canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest();
    const key = String(req.ip || req.socket?.remoteAddress || 'unknown');
    const now = Date.now();
    for (const [ip, entry] of LoginRateLimitGuard.attempts) {
      if (entry.resetAt <= now) LoginRateLimitGuard.attempts.delete(ip);
    }
    const entry = LoginRateLimitGuard.attempts.get(key);
    if (entry && entry.count >= 10 && entry.resetAt > now) {
      throw new UnauthorizedException('Too many login attempts. Try again later.');
    }
    LoginRateLimitGuard.attempts.set(key, entry && entry.resetAt > now
      ? { ...entry, count: entry.count + 1 }
      : { count: 1, resetAt: now + 15 * 60 * 1000 });
    if (LoginRateLimitGuard.attempts.size > 10000) {
      LoginRateLimitGuard.attempts.clear();
    }
    req.loginRateLimitKey = key;
    return true;
  }
}
