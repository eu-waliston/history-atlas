"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.IngestionModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const bullmq_1 = require("@nestjs/bullmq");
const entities_1 = require("../entities");
const ingestion_service_1 = require("./ingestion.service");
const ingestion_processor_1 = require("./ingestion.processor");
const ingestion_controller_1 = require("./ingestion.controller");
const auth_module_1 = require("../auth/auth.module");
let IngestionModule = class IngestionModule {
};
exports.IngestionModule = IngestionModule;
exports.IngestionModule = IngestionModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([
                entities_1.RawIngest, entities_1.HistoricalRecord, entities_1.DateExpression, entities_1.Source, entities_1.Citation,
            ]),
            bullmq_1.BullModule.registerQueue({ name: 'ingestion' }),
            auth_module_1.AuthModule,
        ],
        providers: [ingestion_service_1.IngestionService, ingestion_processor_1.IngestionProcessor],
        controllers: [ingestion_controller_1.IngestionController],
    })
], IngestionModule);
