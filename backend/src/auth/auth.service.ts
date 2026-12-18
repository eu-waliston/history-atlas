import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes } from 'crypto';
import { User } from '../entities';

// Hash simples (scrypt). Em produção trocar por argon2/bcrypt.
function hash(pw: string, salt?: string) {
  const s = salt || randomBytes(16).toString('hex');
  const h = createHash('sha256').update(s + ':' + pw).digest('hex');
  return `${s}$${h}`;
}
function verify(pw: string, stored: string) {
  const [s] = stored.split('$');
  return hash(pw, s) === stored;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private users: Repository<User>,
    private jwt: JwtService,
  ) {}

  async login(email: string, password: string) {
    const user = await this.users.findOne({ where: { email } });
    if (!user || !verify(password, user.passwordHash))
      throw new UnauthorizedException('Invalid credentials');
    const token = await this.jwt.signAsync({
      sub: user.id, email: user.email, role: user.role,
    });
    return { token, user: { id: user.id, email: user.email, role: user.role } };
  }

  async createUser(email: string, password: string, role: User['role']) {
    const existing = await this.users.findOne({ where: { email } });
    if (existing) return existing;
    return this.users.save(this.users.create({
      email, passwordHash: hash(password), role,
    }));
  }
}