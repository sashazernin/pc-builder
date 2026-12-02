# Сборка ПК

React-приложение для конфигурации ПК со ссылками на товары [Onlíner](https://catalog.onliner.by).

## Требования

- Node.js 20+
- npm

## Установка

```bash
npm install
```

## Переменные окружения

Проект использует Vite-режимы **dev** и **prod** и файлы **`.env.dev`** / **`.env.prod`**.

1. Скопируйте шаблон:

   ```bash
   cp .env.example .env.dev
   cp .env.example .env.prod
   ```

2. В обоих файлах укажите URL вашего Cloudflare Worker (без `/` в конце):

   ```env
   VITE_ONLINER_PROXY_URL=https://your-worker.workers.dev
   ```

Файлы `.env.dev` и `.env.prod` в git не коммитятся — у каждого разработчика и в CI свой worker или тот же URL.

### Локальный прокси (опционально)

Только при **`npm run dev`**, без Cloudflare:

```env
VITE_ONLINER_PROXY_URL=local
```

Запросы идут на `/onliner-proxy` (middleware Vite). Альтернатива без правки `.env`: открыть сайт с query **`?proxy=local`**.

### GitHub Pages / CI

Workflow [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) собирает `dist` и публикует на **GitHub Pages** при push в `main` (или вручную через *Actions → Deploy to GitHub Pages*).

1. **Settings → Pages → Build and deployment:** источник **GitHub Actions**.
2. **Settings → Environments → github-pages → Environment variables** (или **Actions → Variables** репозитория): **`VITE_ONLINER_PROXY_URL`** = URL Cloudflare Worker (как в `.env.prod`, без `/` в конце). Секрет не обязателен — значение всё равно окажется в собранном JS.
3. После успешного деплоя сайт: `https://<user>.github.io/<имя-репозитория>/`.

`base` для Vite подставляется в CI как `/<имя-репозитория>/` (`VITE_BASE_PATH`).

## Cloudflare Worker

Код прокси: [`workers/onliner-proxy.js`](workers/onliner-proxy.js).

1. В [Cloudflare Workers](https://workers.cloudflare.com/) создайте worker и вставьте код из файла (или `npx wrangler deploy` с [`wrangler.toml`](wrangler.toml)).
2. Worker принимает только `GET ?url=<encodeURIComponent(страница Onlíner)>` с хостом **`catalog.onliner.by`**; иные URL → **403**. HTML отдаётся с CORS `*`.
3. Полученный URL worker пропишите в `.env.dev` / `.env.prod`.

Проверка в браузере:

```text
https://your-worker.workers.dev/?url=https%3A%2F%2Fcatalog.onliner.by%2F...
```

## Скрипты

| Команда        | Описание                          |
|----------------|-----------------------------------|
| `npm run dev`  | Dev-сервер (читает `.env.dev`)    |
| `npm run build`| Сборка в `dist` (читает `.env.prod`) |
| `npm run preview` | Просмотр сборки                |

## Ссылки на сборку в URL

Состояние формы сохраняется в query-параметре **`b`** (JSON, без лишнего экранирования React Router):

```json
{"onl":{"vd":"https://catalog.onliner.by/videocard/...","cpu":"https://catalog.onliner.by/..."}}
```

- **`onl`** — сокращение для `catalog.onliner.by`; другие сайты пока не записываются.
- Ключи: `vd` (видеокарта), `cpu`, `ram`, `psu`, `mb` (матплата), `case`, `opt`, `cool`, `ssd`, `hdd`.
- Несколько ссылок (GPU/SSD/HDD): массив строк.

Пример: `/?b=%7B%22onl%22%3A%7B%22vd%22%3A%22https%3A%2F%2F...%22%7D%7D`

## Загрузка страницы Onlíner

В **`npm run dev`** доступна страница **`/test`**: поле URL, кнопка «Запросить», превью и лог в консоль. В production-сборке `/test` перенаправляет на главную.