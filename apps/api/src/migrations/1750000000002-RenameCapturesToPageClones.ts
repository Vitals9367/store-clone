import { type MigrationInterface, type QueryRunner } from "typeorm";

export class RenameCapturesToPageClones1750000000002 implements MigrationInterface {
  name = "RenameCapturesToPageClones1750000000002";

  async up(qr: QueryRunner): Promise<void> {
    await qr.query(`ALTER TABLE captures RENAME TO page_clones`);
    await qr.query(`ALTER TABLE page_clones RENAME COLUMN captured_at TO cloned_at`);
  }

  async down(qr: QueryRunner): Promise<void> {
    await qr.query(`ALTER TABLE page_clones RENAME COLUMN cloned_at TO captured_at`);
    await qr.query(`ALTER TABLE page_clones RENAME TO captures`);
  }
}
