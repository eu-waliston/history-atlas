"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const bullmq_1 = require("@nestjs/bullmq");
const entities_1 = require("./entities");
const auth_module_1 = require("./auth/auth.module");
const records_module_1 = require("./records/records.module");
const ingestion_module_1 = require("./ingestion/ingestion.module");
const geography_module_1 = require("./geography/geography.module");
const editorial_module_1 = require("./editorial/editorial.module");
const seed_1 = require("./seed");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forRoot({
                type: 'postgres',
                url: process.env.DATABASE_URL,
                entities: [
                    entities_1.User, entities_1.DateExpression, entities_1.HistoricalRecord, entities_1.Source, entities_1.Citation, entities_1.MediaAsset,
                    entities_1.RecordVersion, entities_1.RawIngest, entities_1.EditorialQueue, entities_1.Border,
                ],
                synchronize: true, // MVP dev; trocar por migrations em produção
            }),
            bullmq_1.BullModule.forRoot({
                connection: { url: process.env.REDIS_URL },
            }),
            typeorm_1.TypeOrmModule.forFeature([
                entities_1.User, entities_1.DateExpression, entities_1.HistoricalRecord, entities_1.Source, entities_1.Citation,
            ]),
            auth_module_1.AuthModule, records_module_1.RecordsModule, ingestion_module_1.IngestionModule, geography_module_1.GeographyModule, editorial_module_1.EditorialModule,
        ],
        providers: [seed_1.SeedService],
    })
], AppModule);
