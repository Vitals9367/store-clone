import { type MigrationInterface, type QueryRunner } from "typeorm";

export class AddPreviewHtml1750000000001 implements MigrationInterface {
  name = "AddPreviewHtml1750000000001";

  async up(qr: QueryRunner): Promise<void> {
    await qr.query(`
      ALTER TABLE captures
      ADD COLUMN IF NOT EXISTS preview_html text
    `);
  }

  async down(qr: QueryRunner): Promise<void> {
    await qr.query(`
      ALTER TABLE captures
      DROP COLUMN IF EXISTS preview_html
    `);
  }
}
