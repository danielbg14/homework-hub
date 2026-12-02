# Тетрадка — портал за домашни работи

Училищен портал за един клас. Учениците виждат домашните публично; един администратор влиза в защитен панел и управлява публикациите.

## Стек

- Next.js 15 + TypeScript
- Tailwind-ready architecture (custom CSS is used for the initial visual implementation)
- Framer Motion + Lucide
- Neon PostgreSQL + Prisma
- Better Auth (email/password)
- Vercel deployment

## Локално стартиране

1. Инсталирайте Node.js 20.9 или по-нова версия. Препоръчва се Node.js 24 LTS.
2. Копирайте `.env.example` като `.env` и попълнете Neon connection string, Better Auth secret и данните за администратора.
3. Инсталирайте зависимостите:

   ```bash
   npm install
   ```

4. Генерирайте Prisma Client и създайте таблиците:

   ```bash
   npx prisma generate
   npx prisma db push
   ```

5. Създайте единствения администратор и началните предмети:

   ```bash
   npm run db:seed
   ```

6. Стартирайте приложението:

   ```bash
   npm run dev
   ```

Отворете http://localhost:3000.

## Настройка на Neon

- Създайте PostgreSQL проект в Neon.
- Копирайте pooled connection string в `DATABASE_URL`.
- Използвайте отделен `BETTER_AUTH_SECRET` за production.

## Vercel

1. Качете проекта в GitHub.
2. Импортирайте repository във Vercel.
3. Добавете всички променливи от `.env.example` в Project Settings → Environment Variables.
4. За production изпълнете миграцията/`prisma db push` от доверена среда преди първото използване.
5. Deploy.

`BETTER_AUTH_URL` трябва да е production URL на приложението. След добавяне на собствен домейн актуализирайте и тази стойност.

## Сигурност

- Само имейлът, зададен в `ADMIN_EMAIL`, може да достъпва административния панел и API за промени.
- Seed скриптът създава един администратор; не публикувайте `.env` и не качвайте тайни в GitHub.
- Учениците имат само публичен read access.
- За production задайте силна парола (поне 12 символа) и дълъг случаен Better Auth secret.
- Production изпраща действаща Content Security Policy; в development политиката е само отчетна заради Next.js dev tooling. Production все още допуска inline scripts/styles за съвместимост; nonce-базирана политика е следваща стъпка за по-строга защита.

## Бележки за първата версия

- Статусите „предстояща“, „наближава“ и „просрочена“ се изчисляват спрямо текущото време.
- Часовата зона за въвеждане/показване следва локалната часова зона на браузъра. За училищна употреба в България е добре production средата и екипът да потвърдят очакваното поведение при лятно/зимно часово време.
- Името на училището и класа се настройват чрез `NEXT_PUBLIC_SCHOOL_NAME` и `NEXT_PUBLIC_CLASS_NAME`.
