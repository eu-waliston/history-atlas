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
exports.RecordsController = void 0;
const common_1 = require("@nestjs/common");
const records_service_1 = require("./records.service");
const jwt_guard_1 = require("../auth/jwt.guard");
let RecordsController = class RecordsController {
    svc;
    constructor(svc) {
        this.svc = svc;
    }
    list(q) {
        return this.svc.list({
            from: q.from ? Number(q.from) : undefined,
            to: q.to ? Number(q.to) : undefined,
            region: q.region, theme: q.theme, status: q.status,
            text: q.q, limit: q.limit ? Number(q.limit) : 500,
        });
    }
    one(id) { return this.svc.findOne(id); }
    versions(id) { return this.svc.versions(id); }
    create(body, req) {
        return this.svc.create(body, req.user?.sub);
    }
    update(id, body, req) {
        return this.svc.update(id, body, req.user?.sub, body.reason);
    }
};
exports.RecordsController = RecordsController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], RecordsController.prototype, "list", null);
__decorate([
    (0, common_1.Get)(':id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], RecordsController.prototype, "one", null);
__decorate([
    (0, common_1.Get)(':id/versions'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], RecordsController.prototype, "versions", null);
__decorate([
    (0, common_1.UseGuards)(jwt_guard_1.JwtAuthGuard, jwt_guard_1.RolesGuard),
    (0, jwt_guard_1.Roles)('admin', 'editor', 'contributor'),
    (0, common_1.Post)(),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], RecordsController.prototype, "create", null);
__decorate([
    (0, common_1.UseGuards)(jwt_guard_1.JwtAuthGuard, jwt_guard_1.RolesGuard),
    (0, jwt_guard_1.Roles)('admin', 'editor', 'reviewer'),
    (0, common_1.Patch)(':id'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", void 0)
], RecordsController.prototype, "update", null);
exports.RecordsController = RecordsController = __decorate([
    (0, common_1.Controller)('api/records'),
    __metadata("design:paramtypes", [records_service_1.RecordsService])
], RecordsController);
