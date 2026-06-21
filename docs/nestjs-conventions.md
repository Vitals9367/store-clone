# NestJS Conventions Reference

Concise, code-backed conventions for this NestJS backend, drawn from the official docs
(docs.nestjs.com). Each section cites its doc URL. Follow these when adding or refactoring
modules, providers, entities, and controllers.

> Sourcing note: docs.nestjs.com renders its body client-side, so these snippets are written
> from the stable official idioms and each section links the canonical doc URL for spot-checking.

---

## 1. Project Structure & File Naming

**Rule:** One concern per file, named `<name>.<role>.ts`. Each feature gets its own directory
and a single `*.module.ts` that wires its controllers and providers. The root `AppModule`
imports feature modules. Entry point is `main.ts`. Test files are `*.spec.ts` colocated.

Standard roles: `*.module.ts`, `*.controller.ts`, `*.service.ts`, `*.facade.ts`, `*.builder.ts`,
`*.entity.ts`, `*.repository.ts`, `*.dto.ts`, `*.spec.ts`.

```
src/
  main.ts
  app.module.ts
  cats/
    cats.module.ts
    cats.controller.ts
    cats.service.ts
    entities/cat.entity.ts
    dto/create-cat.dto.ts
```

```ts
// main.ts
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
```

A feature module groups related capability and is imported by `AppModule`. To reuse a provider
elsewhere, `exports` it and `imports` the module — providers are NOT global by default.

```ts
@Module({
  controllers: [CatsController],
  providers: [CatsService],
  exports: [CatsService], // only what other modules need
})
export class CatsModule {}
```

Docs: https://docs.nestjs.com/first-steps · https://docs.nestjs.com/modules

---

## 2. Providers & Dependency Injection

**Rule:** Mark injectables with `@Injectable()`, register in a module's `providers`, inject via
the constructor (`private readonly`). For configurable modules, expose `forRoot`/`forRootAsync`
(app-wide) and `forFeature`/`forFeatureAsync` (per-feature). Use custom providers when a class
token isn't enough.

```ts
@Injectable()
export class CatsService {
  findAll(): Cat[] { return []; }
}

@Controller('cats')
export class CatsController {
  constructor(private readonly catsService: CatsService) {}
}
```

**Custom providers** — `provide` (token) + a strategy (`useValue`/`useClass`/`useExisting`/`useFactory`):

```ts
{
  provide: 'CONNECTION',
  useFactory: (config: ConfigService) => createConnection(config.get('DB_URL')),
  inject: [ConfigService], // factory deps, in order
}
```

**forRootAsync / useFactory** — the idiom for async config of a dynamic module:

```ts
SomeModule.forRootAsync({
  imports: [ConfigModule],
  useFactory: (config: ConfigService) => ({ url: config.get('URL') }),
  inject: [ConfigService],
});
```

**Scopes:** providers are singletons (`Scope.DEFAULT`). Use `Scope.REQUEST`/`Scope.TRANSIENT`
only when genuinely needed — request scope bubbles up and costs performance.

Docs: https://docs.nestjs.com/providers · https://docs.nestjs.com/fundamentals/custom-providers
· https://docs.nestjs.com/fundamentals/injection-scopes

---

## 3. Configuration

**Rule:** Load env with `ConfigModule.forRoot({ isGlobal: true })`. Validate on boot with a
`validate` function. Read through a typed `ConfigService<Env, true>` with `{ infer: true }`.

```ts
ConfigModule.forRoot({ isGlobal: true, validate });
```

```ts
@Injectable()
export class AppService {
  constructor(private readonly config: ConfigService<EnvVars, true>) {}
  get port() { return this.config.get('PORT', { infer: true }); } // typed number
}
```

The second `true` generic marks the env fully validated, so `get` won't widen to `T | undefined`.

Docs: https://docs.nestjs.com/techniques/configuration#schema-validation

---

## 4. Database / TypeORM

**Rule:** Configure the connection once with `TypeOrmModule.forRootAsync`. Register entities per
feature with `TypeOrmModule.forFeature([Entity])`. Inject repositories with `@InjectRepository`.
Never run `synchronize: true` in prod — use migrations.

```ts
TypeOrmModule.forRootAsync({
  imports: [ConfigModule],
  inject: [ConfigService],
  useFactory: (config: ConfigService) => ({
    type: 'postgres',
    url: config.get('DATABASE_URL'),
    autoLoadEntities: true,
    synchronize: false,
  }),
});
```

```ts
@Entity()
export class Cat {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column() name: string;
}
```

```ts
@Module({ imports: [TypeOrmModule.forFeature([Cat])], providers: [CatsService] })
export class CatsModule {}

@Injectable()
export class CatsService {
  constructor(@InjectRepository(Cat) private readonly cats: Repository<Cat>) {}
  findAll() { return this.cats.find(); }
}
```

Wrap a custom data-access class around the repository when persistence logic is non-trivial
(the Repository pattern) — keep entities dumb, put save/load orchestration in a `*.repository.ts`
provider.

Docs: https://docs.nestjs.com/techniques/database

---

## 5. DTOs & Validation

**Rule:** Request shapes are classes (not interfaces) in `*.dto.ts` so decorators survive at
runtime. Annotate with `class-validator`. Enable a global `ValidationPipe` with `whitelist: true`
and `transform: true`.

```ts
export class CreateCatDto {
  @IsString() name: string;
  @IsInt() @Min(0) age: number;
}

// main.ts
app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
```

Docs: https://docs.nestjs.com/techniques/validation

---

## 6. Controllers

**Rule:** `@Controller('prefix')` + method decorators (`@Get`/`@Post`/`@Patch`/`@Delete`).
Extract inputs with `@Body()`, `@Param('id')`, `@Query()`. Return plain objects — Nest serializes
to JSON. For streams use `@Sse()` returning `Observable<MessageEvent>`.

```ts
@Controller('captures')
export class CapturesController {
  constructor(private readonly captures: CaptureRepository) {}

  @Get(':id')
  findOne(@Param('id') id: string) { return this.captures.toJson(id); }

  @Sse(':id/stream')
  stream(@Param('id') id: string): Observable<MessageEvent> { /* ... */ }
}
```

Throw built-in HTTP exceptions (`NotFoundException`, `BadRequestException`) instead of ad-hoc errors.

Docs: https://docs.nestjs.com/controllers · https://docs.nestjs.com/exception-filters

---

## 7. Queues (BullMQ)

**Rule:** `@nestjs/bullmq`. `BullModule.forRoot` (Redis) + `BullModule.registerQueue({ name })`.
Add jobs by injecting `Queue` with `@InjectQueue`. Process in a class decorated with
`@Processor('queue')` extending `WorkerHost`.

```ts
@Processor('capture', { concurrency: 2 })
export class CaptureProcessor extends WorkerHost {
  async process(job: Job): Promise<unknown> { /* handle job.data */ }
}
```

Docs: https://docs.nestjs.com/techniques/queues

---

## 8. Code Style

- **One provider/controller per file.** Matches `nest g` scaffolding + colocated `*.spec.ts`.
- **Constructor injection with `private readonly`.** Never `new` a service.
- **`async/await`** over raw promise chains.
- **Throw `HttpException` subclasses** (`NotFoundException`, etc.) for error paths; custom
  subclasses for domain errors; `@Catch()` exception filters for cross-cutting error shaping.
- **Barrel exports** (`index.ts`) optional; keep shallow to avoid circular deps.
- **ESLint + Prettier** ship in the CLI starter — run in CI, don't fight Prettier.

Docs: https://docs.nestjs.com/exception-filters · https://docs.nestjs.com/first-steps
