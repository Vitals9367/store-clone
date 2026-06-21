import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from "typeorm";

export type CaptureStatus = "queued" | "capturing" | "extracting" | "ready" | "failed";

@Entity("captures")
export class CaptureEntity {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "source_url" })
  sourceUrl!: string;

  @Column()
  slug!: string;

  @Column({ default: "queued" })
  status!: CaptureStatus;

  @Column({ name: "node_count", default: 0 })
  nodeCount!: number;

  @Column({ name: "captured_at", type: "timestamptz", nullable: true })
  capturedAt!: Date | null;

  @Column({ name: "store_extract", type: "jsonb", nullable: true })
  storeExtract!: unknown | null;

  @Column({ name: "preview_html", type: "text", nullable: true })
  previewHtml!: string | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt!: Date;
}
