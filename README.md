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

Проект использует Vite-режимы **dev** и **prod** и файлы `.env.dev` / `.env.prod`.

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

Только при `npm run dev`, без Cloudflare:

```env
VITE_ONLINER_PROXY_URL=local
```

Запросы идут на `/onliner-proxy` (middleware Vite). Альтернатива без правки `.env`: открыть сайт с query `?proxy=local`.

## Cloudflare Worker

Код прокси: [`workers/onliner-proxy.js`](workers/onliner-proxy.js).

1. В [Cloudflare Workers](https://workers.cloudflare.com/) создайте worker и вставьте код из файла (или `npx wrangler deploy` с [`wrangler.toml`](wrangler.toml)).
2. Worker принимает только `GET ?url=<encodeURIComponent(страница Onlíner)>` с хостом `catalog.onliner.by`; иные URL → **403**. HTML отдаётся с CORS `*`.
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