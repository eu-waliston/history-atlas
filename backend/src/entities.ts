import {
  Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany,
  JoinColumn, CreateDateColumn, UpdateDateColumn, Index, Unique
} from 'typeorm';

export type EditorialStatus =
  | 'imported' | 'in_review' | 'verified' | 'published' | 'disputed' | 'retired';
export type Precision = 'exact' | 'circa' | 'approximate' | 'range' | 'disputed';
export type Era = 'BCE' | 'CE';
export type UserRole = 'admin' | 'editor' | 'reviewer' | 'contributor';
export type SourceType =
  | 'primary' | 'secondary' | 'database' | 'oral_tradition' | 'reconstruction';
export type RightsStatus = 'known' | 'unknown' | 'restricted' | 'public_domain';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ unique: true }) email: string;
  @Column() passwordHash: string;
  @Column({ type: 'varchar', default: 'contributor' }) role: UserRole;
  @CreateDateColumn() createdAt: Date;
}

@Entity('date_expression')
export class DateExpression {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'int', nullable: true }) yearValue?: number;
  @Column({ type: 'varchar', nullable: true }) era?: Era;
  @Column({ type: 'int', nullable: true }) startYear?: number;
  @Column({ type: 'int', nullable: true }) endYear?: number;
  @Column({ type: 'varchar', default: 'exact' }) precision: Precision;
  @Column({ type: 'varchar', default: 'gregorian' }) calendar: string;
  @Column({ type: 'text', nullable: true }) originalText?: string;
  @Column({ type: 'text', nullable: true }) notes?: string;
}

@Entity('historical_record')
@Unique('uq_record_external', ['externalProvider', 'externalId'])
export class HistoricalRecord {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'varchar' }) type: string;
  @Column() title: string;
  @Column({ type: 'text', nullable: true }) summary?: string;
  @Column({ type: 'text', nullable: true }) description?: string;
  @Column({ type: 'varchar', default: 'imported' }) editorialStatus: EditorialStatus;
  @ManyToOne(() => DateExpression, { eager: true, nullable: true })
  @JoinColumn({ name: 'date_expression_id' }) dateExpression?: DateExpression;
  @Column({ type: 'varchar', nullable: true }) region?: string;
  @Column({ type: 'text', array: true, default: () => "'{}'" }) themes: string[];
  @Column({ type: 'geometry', spatialFeatureType: 'Point', srid: 4326, nullable: true })
  @Index({ spatial: true }) geom?: { type: 'Point'; coordinates: [number, number] };
  @Column({ type: 'varchar', nullable: true }) externalProvider?: string;
  @Column({ type: 'varchar', nullable: true }) externalId?: string;
  @Column({ type: 'int', default: 1 }) version: number;
  @Column({ type: 'varchar', nullable: true }) license?: string;
  @Column({ type: 'varchar', default: 'unknown' }) rightsStatus: RightsStatus;
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
  @Column({ type: 'timestamptz', nullable: true }) publishedAt?: Date;
}

@Entity('source')
export class Source {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'varchar' }) sourceType: SourceType;
  @Column() title: string;
  @Column({ type: 'varchar', nullable: true }) author?: string;
  @Column({ type: 'varchar', nullable: true }) institution?: string;
  @Column({ type: 'int', nullable: true }) publicationYear?: number;
  @Column({ type: 'text', nullable: true }) url?: string;
  @Column({ type: 'varchar', nullable: true }) doi?: string;
  @Column({ type: 'date', nullable: true }) accessedAt?: string;
  @Column({ type: 'varchar', nullable: true }) license?: string;
  @Column({ type: 'varchar', default: 'unknown' }) rightsStatus: RightsStatus;
  @Column({ type: 'text', nullable: true }) notes?: string;
}

@Entity('citation')
export class Citation {
  @PrimaryGeneratedColumn('uuid') id: string;
  @ManyToOne(() => HistoricalRecord, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'record_id' }) record: HistoricalRecord;
  @Column({ type: 'uuid' }) recordId: string;
  @ManyToOne(() => Source, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'source_id' }) source: Source;
  @Column({ type: 'uuid' }) sourceId: string;
  @Column({ type: 'text', nullable: true }) claimText?: string;
  @Column({ type: 'text', nullable: true }) locator?: string;
  @CreateDateColumn() createdAt: Date;
}

@Entity('media_asset')
export class MediaAsset {
  @PrimaryGeneratedColumn('uuid') id: string;
  @ManyToOne(() => HistoricalRecord, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'record_id' }) record: HistoricalRecord;
  @Column({ type: 'uuid' }) recordId: string;
  @Column({ type: 'varchar' }) mediaType: string;
  @Column({ type: 'text' }) url: string;
  @Column({ type: 'text', nullable: true }) originalUrl?: string;
  @Column({ type: 'varchar', nullable: true }) author?: string;
  @Column({ type: 'varchar', nullable: true }) institution?: string;
  @Column({ type: 'varchar', nullable: true }) license?: string;
  @Column({ type: 'text', nullable: true }) attributionText?: string;
  @Column({ type: 'varchar', default: 'unknown' }) rightsStatus: RightsStatus;
  @Column({ type: 'boolean', default: false }) isReconstruction: boolean;
}

@Entity('record_version')
export class RecordVersion {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'uuid' }) recordId: string;
  @Column({ type: 'int' }) versionNumber: number;
  @Column({ type: 'jsonb' }) snapshot: any;
  @Column({ type: 'text', nullable: true }) changeDescription?: string;
  @Column({ type: 'uuid', nullable: true }) changedBy?: string;
  @CreateDateColumn() createdAt: Date;
}

@Entity('raw_ingest')
export class RawIngest {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'varchar' }) provider: string;
  @Column({ type: 'varchar' }) externalId: string;
  @Column({ type: 'jsonb' }) rawPayload: any;
  @Column({ type: 'varchar' }) adapterVersion: string;
  @Column({ type: 'timestamptz' }) fetchedAt: Date;
  @Column({ type: 'timestamptz', nullable: true }) processedAt?: Date;
}

@Entity('editorial_queue')
export class EditorialQueue {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'uuid', nullable: true }) recordId?: string;
  @Column({ type: 'varchar' }) action: string;
  @Column({ type: 'jsonb', nullable: true }) payload?: any;
  @Column({ type: 'varchar', default: 'pending' }) status: string;
  @Column({ type: 'uuid', nullable: true }) requestedBy?: string;
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
}

@Entity('borders')
export class Border {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'varchar' }) name: string;
  @Column({ type: 'int' }) year: number;
  @Column({ type: 'int', nullable: true }) validFrom?: number;
  @Column({ type: 'int', nullable: true }) validTo?: number;
  @Column({ type: 'geometry', spatialFeatureType: 'MultiPolygon', srid: 4326 })
  @Index({ spatial: true }) geom: any;
  @Column({ type: 'varchar', nullable: true }) license?: string;
  @Column({ type: 'text', nullable: true }) sourceUrl?: string;
  @Column({ type: 'varchar', nullable: true }) sourceName?: string;
}