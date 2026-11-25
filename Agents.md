# Архитектурный подход

Приложение строится по принципу Separation of Concerns: каждый слой отвечает за свою часть работы. Используем три слоя — Presentation, Application и Adapters. Реализация простая: отдельные ES-модули `.mjs`, обычные JavaScript-объекты в Application и Adapters, экземпляр Hono в Presentation.

## Работа с библиотеками

- Перед выбором или изменением способа интеграции с библиотекой сверяйся с её актуальной официальной документацией через Context7 или официальный сайт.
- Используй документированные способы подключения. Для маршрутов Hono экспортируй отдельный экземпляр `Hono` из Presentation и подключай его в `index.mjs` через `app.route()`. Не передавай основное приложение в функцию регистрации маршрутов.
- Общий обработчик `notFound` регистрируй в основном приложении: Hono вызывает его только на верхнем уровне.

## Структура проекта

```text
server/
  src/
    presentation/
      telegram-controller.mjs
    application/
      application.mjs
    adapters/
      telegram-adapter.mjs
    index.mjs
```

`src/index.mjs` — точка входа. Создаёт приложение Hono, подключает Telegram-контроллер через `app.route('/telegram', telegramController)`, регистрирует общий обработчик `notFound` и запускает сервер на `PORT` (по умолчанию `3005`). При запуске формирует URL webhook по пути `/telegram/webhook` относительно `APP_URL` и передаёт его в `telegramAdapter.setWebhook(url)`.

## Presentation

В `telegram-controller.mjs` экземпляр Hono `telegramController` содержит маршруты Telegram и обрабатывает входящие обновления. Контроллеры в Presentation разделяются по областям логики приложения:

- Регистрирует маршрут `POST /webhook` на собственном экземпляре Hono и экспортируется для подключения в основном приложении через `app.route('/telegram', telegramController)`.
- Принимает обновления по итоговому адресу `POST /telegram/webhook` и проверяет заголовок `X-Telegram-Bot-Api-Secret-Token`.
- Выводит каждый объект обновления через `JSON.stringify(update, null, 2)` с пустой строкой между объектами.
- Извлекает `chatId` и `text` из входящего текстового сообщения и вызывает `application.echoMessage(chatId, text)`.
- Возвращает `{ ok: true }` после обработки обновления.

В этом слое находятся регистрация маршрутов, проверка секрета webhook и работа со структурой входящих данных Telegram. Формирование текста ответа относится к Application, а исходящие HTTP-запросы — к Adapters.

## Application

Объект `application` содержит методы, названные по смыслу пользовательских сценариев — use cases.

Текущий сценарий — `echoMessage(chatId, text)`. Он формирует ответ `Ха-ха, я за тобой повторяю: ${text}` и отправляет его через `telegramAdapter.sendMessage(chatId, text)` с задержкой `replyDelay = 3_000` миллисекунд.

В Application сейчас только метод `echoMessage` и свойство `replyDelay`. Здесь нет HTTP-сервера, регистрации маршрутов, получения обновлений, вывода в консоль или непосредственных HTTP-запросов. Сценарий получает нужные значения аргументами, а не целый объект Telegram Update.

## Adapters

Объект `telegramAdapter` выполняет роль Data Access Layer и адаптирует приложение к Telegram API:

- `setWebhook(url)` регистрирует webhook по переданному URL с секретом из `TELEGRAM_WEBHOOK_SECRET` и возвращает ответ Telegram. URL формируется в `index.mjs`.
- `sendMessage(chatId, text)` отправляет сообщение через `sendMessage`.

Только этот слой знает URL Telegram API, токен, HTTP-методы, заголовки и формат тела исходящего запроса. Токен берётся из `process.env.TELEGRAM_BOT_TOKEN`. Локальные значения хранятся в `server/.env`; запуск из папки `server` — `npm start`. Адаптер не формирует текст ответа и не управляет HTTP-сервером.

## Связи между слоями

- `index.mjs` создаёт и запускает сервер, вызывает Presentation для подключения маршрутов и Adapters для регистрации webhook.
- Presentation вызывает Application для выполнения сценария.
- Application вызывает Adapters для отправки ответа.
- Adapters не зависит от Presentation и Application.

Сохраняй это разделение при изменениях. Используй осмысленные названия сценариев, например `echoMessage`, вместо общих названий вроде `processUpdates`. Не добавляй дополнительные слои, классы или фабрики без соответствующего требования.
