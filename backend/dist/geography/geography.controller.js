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
exports.GeographyController = void 0;
const common_1 = require("@nestjs/common");
const geography_service_1 = require("./geography.service");
let GeographyController = class GeographyController {
    svc;
    constructor(svc) {
        this.svc = svc;
    }
    borders(year) {
        return this.svc.bordersByYear(Number(year) || 1200);
    }
    years() { return this.svc.listYears(); }
};
exports.GeographyController = GeographyController;
__decorate([
    (0, common_1.Get)('borders'),
    __param(0, (0, common_1.Query)('year')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], GeographyController.prototype, "borders", null);
__decorate([
    (0, common_1.Get)('years'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], GeographyController.prototype, "years", null);
exports.GeographyController = GeographyController = __decorate([
    (0, common_1.Controller)('api/geography'),
    __metadata("design:paramtypes", [geography_service_1.GeographyService])
], GeographyController);
importBorders(, body, {
    year: number, sourceUrl: string, sourceName: string,
    license: string, features: any[]
});
{
    return this.svc.insertBatch(body.year, body.features, body.sourceUrl, body.sourceName, body.license);
}
