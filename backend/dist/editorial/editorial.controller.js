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
exports.EditorialController = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../entities");
const jwt_guard_1 = require("../auth/jwt.guard");
const records_service_1 = require("../records/records.service");
let EditorialController = class EditorialController {
    records;
    queue;
    raw;
    recordsSvc;
    constructor(records, queue, raw, recordsSvc) {
        this.records = records;
        this.queue = queue;
        this.raw = raw;
        this.recordsSvc = recordsSvc;
    }
    async listQueue() {
        const pending = await this.records.find({
            where: { editorialStatus: 'imported' },
            order: { createdAt: 'DESC' }, take: 100,
        });
        return pending.map(r => ({
            id: r.id, title: r.title, type: r.type,
            provider: r.externalProvider, externalId: r.externalId,
            createdAt: r.createdAt, license: r.license,
            rightsStatus: r.rightsStatus,
        }));
    }
    async setStatus(req, body) {
        const record = await this.recordsSvc.update(req.params.id, { editorialStatus: body.status, reason: body.reason }, req.user?.sub, body.reason || `status → ${body.status}`);
        if (body.status === 'published') {
            await this.records.update(req.params.id, { publishedAt: new Date() });
        }
        await this.queue.save(this.queue.create({
            recordId: req.params.id,
            action: 'status_change',
            payload: { status: body.status },
            status: 'done',
            requestedBy: req.user?.sub,
        }));
        return record;
    }
    async rawPayload(req) {
        const rows = await this.raw.find({
            where: {
                provider: req.params.provider,
                externalId: req.params.externalId,
            },
            order: { fetchedAt: 'DESC' }, take: 1,
        });
        return rows[0] || null;
    }
};
exports.EditorialController = EditorialController;
__decorate([
    (0, common_1.Get)('queue'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], EditorialController.prototype, "listQueue", null);
__decorate([
    (0, common_1.Patch)('records/:id/status'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], EditorialController.prototype, "setStatus", null);
__decorate([
    (0, common_1.Get)('raw/:provider/:externalId'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], EditorialController.prototype, "rawPayload", null);
exports.EditorialController = EditorialController = __decorate([
    (0, common_1.UseGuards)(jwt_guard_1.JwtAuthGuard, jwt_guard_1.RolesGuard),
    (0, jwt_guard_1.Roles)('admin', 'editor', 'reviewer'),
    (0, common_1.Controller)('api/editorial'),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.HistoricalRecord)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.EditorialQueue)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.RawIngest)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        records_service_1.RecordsService])
], EditorialController);
