import { Injectable, UnauthorizedException, BadRequestException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'crypto';
import { User } from '../entities';

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LENGTH = 64;

function validEmail(email: string) {
  const parts = email.split('@');
  return parts.length === 2 && parts[0].length > 0 &&
    parts[1].includes('.') && !email.split('').some(char => char.charCodeAt(0) <= 32);
}

function derive(password: string, salt: string, length = KEY_LENGTH): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, length, {
      N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P, maxmem: 64 * 1024 * 1024,
    }, (error, key) => error ? reject(error) : resolve(key as Buffer));
  });
}

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const key = await derive(password, salt);
  return 'scrypt$' + SCRYPT_N + '$' + SCRYPT_R + '$' + SCRYPT_P + '$' + salt + '$' + key.toString('hex');
}

async function verifyPassword(password: string, stored: string): Promise<'valid' | 'invalid' | 'legacy'> {
  const parts = stored.split('$');
  if (parts.length === 6 && parts[0] === 'scrypt') {
    const expected = Buffer.from(parts[5], 'hex');
    if (!expected.length || expected.length !== KEY_LENGTH) return 'invalid';
    const actual = await derive(password, parts[4], expected.length);
    return timingSafeEqual(actual, expected) ? 'valid' : 'invalid';
  }
  // Upgrade prototype SHA-256 hashes once, after a successful legacy login.
  if (parts.length === 2) {
    const actual = createHash('sha256').update(parts[0] + ':' + password).digest();
    const expected = Buffer.from(parts[1], 'hex');
    if (expected.length === actual.length && timingSafeEqual(actual, expected)) return 'legacy';
  }
  return 'invalid';
}

@Injectable()
export class AuthService {
  constructor(@InjectRepository(User) private users: Repository<User>, private jwt: JwtService) {}

  async login(email: string, password: string) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!normalizedEmail || typeof password !== 'string' || !password) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const user = await this.users.findOne({ where: { email: normalizedEmail } });
    if (!user) throw new UnauthorizedException('Invalid credentials');
    const verification = await verifyPassword(password, user.passwordHash);
    if (verification === 'invalid') throw new UnauthorizedException('Invalid credentials');
    if (verification === 'legacy') {
      user.passwordHash = await hashPassword(password);
      await this.users.save(user);
    }
    const token = await this.jwt.signAsync({ sub: user.id, email: user.email, role: user.role });
    return { token, user: { id: user.id, email: user.email, role: user.role } };
  }

  async createUser(email: string, password: string, role: User['role']) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!validEmail(normalizedEmail)) throw new BadRequestException('A valid email is required');
    if (typeof password !== 'string' || password.length < 12) {
      throw new BadRequestException('Password must contain at least 12 characters');
    }
    const existing = await this.users.findOne({ where: { email: normalizedEmail } });
    if (existing) throw new ConflictException('User already exists');
    return this.users.save(this.users.create({
      email: normalizedEmail,
      passwordHash: await hashPassword(password),
      role,
    }));
  }

  async bootstrapAdmin(email: string, password: string) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!validEmail(normalizedEmail) || password.length < 16 || /replace-with|change-me/i.test(password)) {
      throw new Error('Set a valid BOOTSTRAP_ADMIN_EMAIL and a unique BOOTSTRAP_ADMIN_PASSWORD with at least 16 characters');
    }
    let user = await this.users.findOne({ where: { email: normalizedEmail } });
    const passwordHash = await hashPassword(password);
    if (!user) user = this.users.create({ email: normalizedEmail, passwordHash, role: 'admin' });
    else { user.passwordHash = passwordHash; user.role = 'admin'; }
    await this.users.save(user);
  }
}
