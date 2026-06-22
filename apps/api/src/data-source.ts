import "reflect-metadata";
import { DataSource } from "typeorm";
import { StoreCloneEntity } from "@api/store-clones/store-clone.entity";

export const AppDataSource = new DataSource({
  type: "postgres",
  url: process.env["DATABASE_URL"] ?? "postgresql://cloner:cloner@localhost:5434/cloner",
  entities: [StoreCloneEntity],
  migrations: [__dirname + "/migrations/*.js"],
});
