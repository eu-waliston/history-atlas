"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const jwt_1 = require("@nestjs/jwt");
const crypto_1 = require("crypto");
const entities_1 = require("../entities");
// Hash simples (scrypt). Em produção trocar por argon2/bcrypt.
function hash(pw, salt) {
    const s = salt || (0, crypto_1.randomBytes)(16).toString('hex');
    const h = (0, crypto_1.createHash)('sha256').update(s + ':' + pw).digest('hex');
    return `${s}$${h}`;
}
function verify(pw, stored) {
    const [s] = stored.split('$');
    return hash(pw, s) === stored;
}
let AuthService = class AuthService {
    users;
    jwt;
    constructor(users, jwt) {
        this.users = users;
        this.jwt = jwt;
    }
    async login(email, password) {
        const user = await this.users.findOne({ where: { email } });
        if (!user || !verify(password, user.passwordHash))
            throw new common_1.UnauthorizedException('Invalid credentials');
        const token = await this.jwt.signAsync({
            sub: user.id, email: user.email, role: user.role,
        });
        return { token, user: { id: user.id, email: user.email, role: user.role } };
    }
    async createUser(email, password, role) {
        const existing = await this.users.findOne({ where: { email } });
        if (existing)
            return existing;
        return this.users.save(this.users.create({
            email, passwordHash: hash(password), role,
        }));
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.User)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        jwt_1.JwtService])
], AuthService);
