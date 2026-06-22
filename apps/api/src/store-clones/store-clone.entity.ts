import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from "typeorm";

export type StoreCloneStatus = "queued" | "processing" | "ready" | "failed";

@Entity("page_clones")
export class StoreCloneEntity {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "source_url" })
  sourceUrl!: string;

  @Column()
  slug!: string;

  @Column({ default: "queued" })
  status!: StoreCloneStatus;

  @Column({ name: "node_count", default: 0 })
  nodeCount!: number;

  @Column({ name: "cloned_at", type: "timestamptz", nullable: true })
  clonedAt!: Date | null;

  @Column({ name: "store_extract", type: "jsonb", nullable: true })
  storeExtract!: unknown | null;

  @Column({ name: "preview_html", type: "text", nullable: true })
  previewHtml!: string | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt!: Date;
}
