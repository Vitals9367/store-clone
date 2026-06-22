import * as Joi from "joi";

export const validationSchema = Joi.object({
  PORT: Joi.number().default(3001),
  REDIS_HOST: Joi.string().default("localhost"),
  REDIS_PORT: Joi.number().default(6380),
  DATABASE_URL: Joi.string().default("postgresql://cloner:cloner@localhost:5434/cloner"),
  CLONER_DATA_DIR: Joi.string().optional(),
});
