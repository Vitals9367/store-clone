import { type MigrationInterface, type QueryRunner } from "typeorm";

export class CreateCaptures1750000000000 implements MigrationInterface {
  name = "CreateCaptures1750000000000";

  async up(qr: QueryRunner): Promise<void> {
    await qr.query(`
      CREATE TABLE IF NOT EXISTS captures (
        id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        source_url  text NOT NULL,
        slug        text NOT NULL,
        status      text NOT NULL DEFAULT 'queued',
        node_count  integer NOT NULL DEFAULT 0,
        captured_at timestamptz,
        store_extract jsonb,
        created_at  timestamptz NOT NULL DEFAULT now()
      )
    `);
  }

  async down(qr: QueryRunner): Promise<void> {
    await qr.query(`DROP TABLE IF EXISTS captures`);
  }
}
