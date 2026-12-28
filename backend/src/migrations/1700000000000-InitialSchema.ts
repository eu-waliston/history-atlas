import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1700000000000 implements MigrationInterface {
  name = 'InitialSchema1700000000000';
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
    await queryRunner.query('CREATE EXTENSION IF NOT EXISTS postgis');
    await queryRunner.query(`CREATE TABLE IF NOT EXISTS "users" (
      "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(), "email" varchar NOT NULL UNIQUE,
      "passwordHash" varchar NOT NULL, "role" varchar NOT NULL DEFAULT 'contributor',
      "createdAt" timestamptz NOT NULL DEFAULT now())`);
    await queryRunner.query(`CREATE TABLE IF NOT EXISTS "date_expression" (
      "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(), "yearValue" integer, "era" varchar,
      "startYear" integer, "endYear" integer, "precision" varchar NOT NULL DEFAULT 'exact',
      "calendar" varchar NOT NULL DEFAULT 'gregorian', "originalText" text, "notes" text)`);
    await queryRunner.query(`CREATE TABLE IF NOT EXISTS "historical_record" (
      "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(), "type" varchar NOT NULL, "title" varchar NOT NULL,
      "summary" text, "description" text, "editorialStatus" varchar NOT NULL DEFAULT 'imported',
      "date_expression_id" uuid REFERENCES "date_expression"("id") ON DELETE SET NULL,
      "region" varchar, "themes" text[] NOT NULL DEFAULT '{}', "geom" geometry(Point,4326),
      "externalProvider" varchar, "externalId" varchar, "version" integer NOT NULL DEFAULT 1,
      "license" varchar, "rightsStatus" varchar NOT NULL DEFAULT 'unknown',
      "createdAt" timestamptz NOT NULL DEFAULT now(), "updatedAt" timestamptz NOT NULL DEFAULT now(),
      "publishedAt" timestamptz, CONSTRAINT "uq_record_external" UNIQUE ("externalProvider", "externalId"))`);
    await queryRunner.query('CREATE INDEX IF NOT EXISTS "IDX_historical_record_geom" ON "historical_record" USING GIST ("geom")');
    await queryRunner.query('CREATE INDEX IF NOT EXISTS "IDX_historical_record_status" ON "historical_record" ("editorialStatus")');
    await queryRunner.query('CREATE INDEX IF NOT EXISTS "IDX_historical_record_region" ON "historical_record" ("region")');
    await queryRunner.query(`CREATE TABLE IF NOT EXISTS "source" (
      "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(), "sourceType" varchar NOT NULL,
      "title" varchar NOT NULL, "author" varchar, "institution" varchar,
      "publicationYear" integer, "url" text, "doi" varchar, "accessedAt" date,
      "license" varchar, "rightsStatus" varchar NOT NULL DEFAULT 'unknown', "notes" text)`);
    await queryRunner.query(`CREATE TABLE IF NOT EXISTS "citation" (
      "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
      "record_id" uuid NOT NULL REFERENCES "historical_record"("id") ON DELETE CASCADE,
      "source_id" uuid NOT NULL REFERENCES "source"("id") ON DELETE CASCADE,
      "claimText" text, "locator" text, "createdAt" timestamptz NOT NULL DEFAULT now())`);
    await queryRunner.query('CREATE INDEX IF NOT EXISTS "IDX_citation_record_id" ON "citation" ("record_id")');
    await queryRunner.query(`CREATE TABLE IF NOT EXISTS "media_asset" (
      "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
      "record_id" uuid NOT NULL REFERENCES "historical_record"("id") ON DELETE CASCADE,
      "mediaType" varchar NOT NULL, "url" text NOT NULL, "originalUrl" text,
      "author" varchar, "institution" varchar, "license" varchar, "attributionText" text,
      "rightsStatus" varchar NOT NULL DEFAULT 'unknown', "isReconstruction" boolean NOT NULL DEFAULT false)`);
    await queryRunner.query(`CREATE TABLE IF NOT EXISTS "record_version" (
      "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(), "recordId" uuid NOT NULL,
      "versionNumber" integer NOT NULL, "snapshot" jsonb NOT NULL, "changeDescription" text,
      "changedBy" uuid, "createdAt" timestamptz NOT NULL DEFAULT now())`);
    await queryRunner.query('CREATE INDEX IF NOT EXISTS "IDX_record_version_record_id" ON "record_version" ("recordId")');
    await queryRunner.query(`CREATE TABLE IF NOT EXISTS "raw_ingest" (
      "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(), "provider" varchar NOT NULL,
      "externalId" varchar NOT NULL, "rawPayload" jsonb NOT NULL, "adapterVersion" varchar NOT NULL,
      "fetchedAt" timestamptz NOT NULL, "processedAt" timestamptz)`);
    await queryRunner.query('CREATE INDEX IF NOT EXISTS "IDX_raw_ingest_lookup" ON "raw_ingest" ("provider", "externalId", "fetchedAt")');
    await queryRunner.query(`CREATE TABLE IF NOT EXISTS "editorial_queue" (
      "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(), "recordId" uuid, "action" varchar NOT NULL,
      "payload" jsonb, "status" varchar NOT NULL DEFAULT 'pending', "requestedBy" uuid,
      "createdAt" timestamptz NOT NULL DEFAULT now(), "updatedAt" timestamptz NOT NULL DEFAULT now())`);
    await queryRunner.query(`CREATE TABLE IF NOT EXISTS "borders" (
      "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(), "name" varchar NOT NULL, "year" integer NOT NULL,
      "validFrom" integer, "validTo" integer, "geom" geometry(MultiPolygon,4326) NOT NULL,
      "license" varchar, "sourceUrl" text, "sourceName" varchar)`);
    await queryRunner.query('CREATE INDEX IF NOT EXISTS "IDX_borders_geom" ON "borders" USING GIST ("geom")');
    await queryRunner.query('CREATE INDEX IF NOT EXISTS "IDX_borders_year" ON "borders" ("year")');
  }
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS "borders"');
    await queryRunner.query('DROP TABLE IF EXISTS "editorial_queue"');
    await queryRunner.query('DROP TABLE IF EXISTS "raw_ingest"');
    await queryRunner.query('DROP TABLE IF EXISTS "record_version"');
    await queryRunner.query('DROP TABLE IF EXISTS "media_asset"');
    await queryRunner.query('DROP TABLE IF EXISTS "citation"');
    await queryRunner.query('DROP TABLE IF EXISTS "source"');
    await queryRunner.query('DROP TABLE IF EXISTS "historical_record"');
    await queryRunner.query('DROP TABLE IF EXISTS "date_expression"');
    await queryRunner.query('DROP TABLE IF EXISTS "users"');
  }
}
