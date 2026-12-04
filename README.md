# Тетрадка — портал за домашни работи

Училищен портал за един клас. Учениците виждат домашните публично; един администратор влиза в защитен панел и управлява публикациите.

## Стек

- Next.js 15 + TypeScript + pnpm
- Custom CSS design system
- Framer Motion + Lucide
- PostgreSQL + Prisma (локална база или Neon / друг хост)
- Better Auth (email/password)
- Vercel deployment

## Локално стартиране

1. Инсталирайте Node.js 20.9 или по-нова версия и [pnpm](https://pnpm.io/installation) 9+. Препоръчва се Node.js 24 LTS.
2. Копирайте `.env.example` като `.env` и попълнете PostgreSQL connection string (локален или Neon), Better Auth secret и данните за администратора.
3. Инсталирайте зависимостите, генерирайте Prisma Client, създайте таблиците и seed-нете администратора:

   ```bash
   pnpm bootstrap
   ```

   Или ръчно: `pnpm install`, `pnpm exec prisma generate`, `pnpm db:migrate:deploy`, `pnpm db:seed`.

4. Стартирайте приложението:

   ```bash
   pnpm dev
   ```

Отворете http://localhost:3000.

### База данни и миграции

- Нови промени по schema: `pnpm db:migrate` (създава миграция локално)
- Прилагане на съществуващи миграции: `pnpm db:migrate:deploy`
- Ако базата вече е създадена по-рано с `db push`, маркирайте началната миграция като приложена веднъж:

  ```bash
  pnpm exec prisma migrate resolve --applied 20261204180000_init
  ```

### Почистване и пълен reset

- `pnpm clean` — маха `node_modules`, `.next`, генерирания Prisma client и локални build артефакти (запазва `.env` и `pnpm-lock.yaml`)
- `pnpm bootstrap` — пълна локална настройка: `.env` (ако липсва) → `pnpm install` → `prisma generate` → `migrate deploy` → seed
- `pnpm fresh` — `clean` + `bootstrap` (запазва `.env`)
- `pnpm audit:security` — статичен security audit (иска bash, напр. Git Bash)

## CI

GitHub Actions (`.github/workflows/ci.yml`) пуска `lint`, `test` и `build` при push/PR към `main`/`master`.

## Настройка на PostgreSQL

Приложението работи с всяка стандартна PostgreSQL база — локална инсталация, Docker, Neon или друг хост.

- Задайте `DATABASE_URL` (за приложението) и `DIRECT_URL` (за Prisma migrate).
- При локална PostgreSQL без pooler двете стойности могат да са еднакви, напр. `postgresql://postgres:password@localhost:5432/tetradka`.
- При Neon: създайте проект и копирайте pooled string в `DATABASE_URL`, а direct string в `DIRECT_URL`.
- Използвайте отделен `BETTER_AUTH_SECRET` за production.

## Vercel

1. Качете проекта в GitHub.
2. Импортирайте repository във Vercel.
3. Добавете всички променливи от `.env.example` в Project Settings → Environment Variables.
4. Преди първото production използване изпълнете `pnpm db:migrate:deploy` (и `pnpm db:seed` ако трябва) от доверена среда.
5. Deploy.

`BETTER_AUTH_URL` трябва да е production URL на приложението. След добавяне на собствен домейн актуализирайте и тази стойност.

## Админ панел

- Архив: активните домашни се показват публично; архивираните остават само в админ панела (раздел „Архив“) и могат да се възстановят.
- Смяна на парола: бутон „Парола“ в горната лента (текуща + нова, минимум 12 символа; новата трябва да е различна). Успешните смени се записват в `password_change_log` (кой / кога / IP) — **без** стойности на пароли.
- Списъкът с домашни е странициран по 10 записа.

## Сигурност

- Само имейлът, зададен в `ADMIN_EMAIL`, може да достъпва административния панел и API за промени.
- Seed скриптът създава един администратор; не публикувайте `.env` и не качвайте тайни в GitHub.
- Учениците имат само публичен read access.
- За production задайте силна парола (поне 12 символа) и дълъг случаен Better Auth secret.
- Шрифтовете се зареждат през `next/font` (без външен Google Fonts домейн в CSP).
- Production CSP е nonce-базирана за скриптове (`middleware.ts`); `style-src` все още допуска `'unsafe-inline'` заради CSS съвместимост. В development CSP е Report-Only.
- Смяната на парола е rate-limited (5 / 15 мин) и се логва в `password_change_log`.

## Бележки за първата версия

- Статусите „предстояща“, „наближава“ и „просрочена“ се изчисляват спрямо текущото време.
- Часовата зона за въвеждане/показване следва локалната часова зона на браузъра. За училищна употреба в България е добре production средата и екипът да потвърдят очакваното поведение при лятно/зимно часово време.
- Името на училището и класа се настройват чрез `NEXT_PUBLIC_SCHOOL_NAME` и `NEXT_PUBLIC_CLASS_NAME`.

