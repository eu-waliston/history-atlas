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
Object.defineProperty(exports, "__esModule", { value: true });
exports.Border = exports.EditorialQueue = exports.RawIngest = exports.RecordVersion = exports.MediaAsset = exports.Citation = exports.Source = exports.HistoricalRecord = exports.DateExpression = exports.User = void 0;
const typeorm_1 = require("typeorm");
let User = class User {
    id;
    email;
    passwordHash;
    role;
    createdAt;
};
exports.User = User;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], User.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ unique: true }),
    __metadata("design:type", String)
], User.prototype, "email", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", String)
], User.prototype, "passwordHash", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', default: 'contributor' }),
    __metadata("design:type", String)
], User.prototype, "role", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], User.prototype, "createdAt", void 0);
exports.User = User = __decorate([
    (0, typeorm_1.Entity)('users')
], User);
let DateExpression = class DateExpression {
    id;
    yearValue;
    era;
    startYear;
    endYear;
    precision;
    calendar;
    originalText;
    notes;
};
exports.DateExpression = DateExpression;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], DateExpression.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true }),
    __metadata("design:type", Number)
], DateExpression.prototype, "yearValue", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], DateExpression.prototype, "era", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true }),
    __metadata("design:type", Number)
], DateExpression.prototype, "startYear", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true }),
    __metadata("design:type", Number)
], DateExpression.prototype, "endYear", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', default: 'exact' }),
    __metadata("design:type", String)
], DateExpression.prototype, "precision", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', default: 'gregorian' }),
    __metadata("design:type", String)
], DateExpression.prototype, "calendar", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], DateExpression.prototype, "originalText", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], DateExpression.prototype, "notes", void 0);
exports.DateExpression = DateExpression = __decorate([
    (0, typeorm_1.Entity)('date_expression')
], DateExpression);
let HistoricalRecord = class HistoricalRecord {
    id;
    type;
    title;
    summary;
    description;
    editorialStatus;
    dateExpression;
    region;
    themes;
    geom;
    externalProvider;
    externalId;
    version;
    license;
    rightsStatus;
    createdAt;
    updatedAt;
    publishedAt;
};
exports.HistoricalRecord = HistoricalRecord;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], HistoricalRecord.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar' }),
    __metadata("design:type", String)
], HistoricalRecord.prototype, "type", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", String)
], HistoricalRecord.prototype, "title", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], HistoricalRecord.prototype, "summary", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], HistoricalRecord.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', default: 'imported' }),
    __metadata("design:type", String)
], HistoricalRecord.prototype, "editorialStatus", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => DateExpression, { eager: true, nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'date_expression_id' }),
    __metadata("design:type", DateExpression)
], HistoricalRecord.prototype, "dateExpression", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], HistoricalRecord.prototype, "region", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', array: true, default: () => "'{}'" }),
    __metadata("design:type", Array)
], HistoricalRecord.prototype, "themes", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'geometry', spatialFeatureType: 'Point', srid: 4326, nullable: true }),
    (0, typeorm_1.Index)({ spatial: true }),
    __metadata("design:type", Object)
], HistoricalRecord.prototype, "geom", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], HistoricalRecord.prototype, "externalProvider", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], HistoricalRecord.prototype, "externalId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 1 }),
    __metadata("design:type", Number)
], HistoricalRecord.prototype, "version", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], HistoricalRecord.prototype, "license", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', default: 'unknown' }),
    __metadata("design:type", String)
], HistoricalRecord.prototype, "rightsStatus", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], HistoricalRecord.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], HistoricalRecord.prototype, "updatedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true }),
    __metadata("design:type", Date)
], HistoricalRecord.prototype, "publishedAt", void 0);
exports.HistoricalRecord = HistoricalRecord = __decorate([
    (0, typeorm_1.Entity)('historical_record'),
    (0, typeorm_1.Unique)('uq_record_external', ['externalProvider', 'externalId'])
], HistoricalRecord);
let Source = class Source {
    id;
    sourceType;
    title;
    author;
    institution;
    publicationYear;
    url;
    doi;
    accessedAt;
    license;
    rightsStatus;
    notes;
};
exports.Source = Source;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], Source.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar' }),
    __metadata("design:type", String)
], Source.prototype, "sourceType", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", String)
], Source.prototype, "title", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], Source.prototype, "author", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], Source.prototype, "institution", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true }),
    __metadata("design:type", Number)
], Source.prototype, "publicationYear", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], Source.prototype, "url", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], Source.prototype, "doi", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date', nullable: true }),
    __metadata("design:type", String)
], Source.prototype, "accessedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], Source.prototype, "license", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', default: 'unknown' }),
    __metadata("design:type", String)
], Source.prototype, "rightsStatus", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], Source.prototype, "notes", void 0);
exports.Source = Source = __decorate([
    (0, typeorm_1.Entity)('source')
], Source);
let Citation = class Citation {
    id;
    record;
    recordId;
    source;
    sourceId;
    claimText;
    locator;
    createdAt;
};
exports.Citation = Citation;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], Citation.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => HistoricalRecord, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'record_id' }),
    __metadata("design:type", HistoricalRecord)
], Citation.prototype, "record", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], Citation.prototype, "recordId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Source, { eager: true, onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'source_id' }),
    __metadata("design:type", Source)
], Citation.prototype, "source", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], Citation.prototype, "sourceId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], Citation.prototype, "claimText", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], Citation.prototype, "locator", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], Citation.prototype, "createdAt", void 0);
exports.Citation = Citation = __decorate([
    (0, typeorm_1.Entity)('citation')
], Citation);
let MediaAsset = class MediaAsset {
    id;
    record;
    recordId;
    mediaType;
    url;
    originalUrl;
    author;
    institution;
    license;
    attributionText;
    rightsStatus;
    isReconstruction;
};
exports.MediaAsset = MediaAsset;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], MediaAsset.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => HistoricalRecord, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'record_id' }),
    __metadata("design:type", HistoricalRecord)
], MediaAsset.prototype, "record", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], MediaAsset.prototype, "recordId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar' }),
    __metadata("design:type", String)
], MediaAsset.prototype, "mediaType", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text' }),
    __metadata("design:type", String)
], MediaAsset.prototype, "url", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], MediaAsset.prototype, "originalUrl", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], MediaAsset.prototype, "author", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], MediaAsset.prototype, "institution", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], MediaAsset.prototype, "license", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], MediaAsset.prototype, "attributionText", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', default: 'unknown' }),
    __metadata("design:type", String)
], MediaAsset.prototype, "rightsStatus", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false }),
    __metadata("design:type", Boolean)
], MediaAsset.prototype, "isReconstruction", void 0);
exports.MediaAsset = MediaAsset = __decorate([
    (0, typeorm_1.Entity)('media_asset')
], MediaAsset);
let RecordVersion = class RecordVersion {
    id;
    recordId;
    versionNumber;
    snapshot;
    changeDescription;
    changedBy;
    createdAt;
};
exports.RecordVersion = RecordVersion;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], RecordVersion.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], RecordVersion.prototype, "recordId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int' }),
    __metadata("design:type", Number)
], RecordVersion.prototype, "versionNumber", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb' }),
    __metadata("design:type", Object)
], RecordVersion.prototype, "snapshot", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], RecordVersion.prototype, "changeDescription", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true }),
    __metadata("design:type", String)
], RecordVersion.prototype, "changedBy", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], RecordVersion.prototype, "createdAt", void 0);
exports.RecordVersion = RecordVersion = __decorate([
    (0, typeorm_1.Entity)('record_version')
], RecordVersion);
let RawIngest = class RawIngest {
    id;
    provider;
    externalId;
    rawPayload;
    adapterVersion;
    fetchedAt;
    processedAt;
};
exports.RawIngest = RawIngest;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], RawIngest.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar' }),
    __metadata("design:type", String)
], RawIngest.prototype, "provider", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar' }),
    __metadata("design:type", String)
], RawIngest.prototype, "externalId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb' }),
    __metadata("design:type", Object)
], RawIngest.prototype, "rawPayload", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar' }),
    __metadata("design:type", String)
], RawIngest.prototype, "adapterVersion", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz' }),
    __metadata("design:type", Date)
], RawIngest.prototype, "fetchedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true }),
    __metadata("design:type", Date)
], RawIngest.prototype, "processedAt", void 0);
exports.RawIngest = RawIngest = __decorate([
    (0, typeorm_1.Entity)('raw_ingest')
], RawIngest);
let EditorialQueue = class EditorialQueue {
    id;
    recordId;
    action;
    payload;
    status;
    requestedBy;
    createdAt;
    updatedAt;
};
exports.EditorialQueue = EditorialQueue;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], EditorialQueue.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true }),
    __metadata("design:type", String)
], EditorialQueue.prototype, "recordId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar' }),
    __metadata("design:type", String)
], EditorialQueue.prototype, "action", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true }),
    __metadata("design:type", Object)
], EditorialQueue.prototype, "payload", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', default: 'pending' }),
    __metadata("design:type", String)
], EditorialQueue.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true }),
    __metadata("design:type", String)
], EditorialQueue.prototype, "requestedBy", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], EditorialQueue.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], EditorialQueue.prototype, "updatedAt", void 0);
exports.EditorialQueue = EditorialQueue = __decorate([
    (0, typeorm_1.Entity)('editorial_queue')
], EditorialQueue);
let Border = class Border {
    id;
    name;
    year;
    validFrom;
    validTo;
    geom;
    license;
    sourceUrl;
    sourceName;
};
exports.Border = Border;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], Border.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar' }),
    __metadata("design:type", String)
], Border.prototype, "name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int' }),
    __metadata("design:type", Number)
], Border.prototype, "year", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true }),
    __metadata("design:type", Number)
], Border.prototype, "validFrom", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true }),
    __metadata("design:type", Number)
], Border.prototype, "validTo", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'geometry', spatialFeatureType: 'MultiPolygon', srid: 4326 }),
    (0, typeorm_1.Index)({ spatial: true }),
    __metadata("design:type", Object)
], Border.prototype, "geom", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], Border.prototype, "license", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], Border.prototype, "sourceUrl", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], Border.prototype, "sourceName", void 0);
exports.Border = Border = __decorate([
    (0, typeorm_1.Entity)('borders')
], Border);
