# Архитектурный подход

Приложение строится по принципу Separation of Concerns: каждый слой отвечает за свою часть работы. Используем три слоя — Presentation, Application и Adapters. Реализация простая: обычные JavaScript-объекты в отдельных ES-модулях `.mjs`.

## Структура проекта

```text
telegramScheduleBot/
  Presentation/
    presentation.mjs
  Application/
    application.mjs
  Adapters/
    telegramAdapter.mjs
  index.mjs
```

`index.mjs` — точка входа. Импортирует `presentation` и вызывает `presentation.start()`.

## Presentation

Объект `presentation` управляет поллингом и обработкой входящих обновлений:

- Запускает `setInterval`.
- Хранит `interval` и `offset` в свойствах объекта. Текущее значение `interval` — `3_000` миллисекунд.
- Получает обновления через `telegramAdapter.getUpdates(offset)`.
- Выводит каждый объект обновления через `JSON.stringify(update, null, 2)` с пустой строкой между объектами.
- Извлекает `chatId` и `text` из входящего текстового сообщения и вызывает `application.echoMessage(chatId, text)`.
- После обработки обновления устанавливает `offset = update.update_id + 1`, чтобы следующий запрос исключал уже прочитанные обновления.

В этом слое находятся таймер, обход обновлений и работа со структурой входящих данных Telegram. Формирование текста ответа относится к Application, а HTTP-запросы — к Adapters.

## Application

Объект `application` содержит методы, названные по смыслу пользовательских сценариев — use cases.

Текущий сценарий — `echoMessage(chatId, text)`. Он формирует ответ `Ха-ха, я за тобой повторяю: ${text}` и отправляет его через `telegramAdapter.sendMessage(chatId, text)`.

В Application сейчас только метод `echoMessage`. Здесь нет таймера, `offset`, получения и обхода обновлений, вывода в консоль или непосредственных HTTP-запросов. Сценарий получает нужные значения аргументами, а не целый объект Telegram Update.

## Adapters

Объект `telegramAdapter` выполняет роль Data Access Layer и адаптирует приложение к Telegram API:

- `getUpdates(offset)` выполняет запрос к `getUpdates` и возвращает массив `result`.
- `sendMessage(chatId, text)` отправляет сообщение через `sendMessage`.

Только этот слой знает URL Telegram API, токен, HTTP-методы, заголовки и формат тела запроса. Токен берётся из `process.env.TELEGRAM_BOT_TOKEN`. Локальные значения хранятся в корневом `.env`; запуск бота из корня проекта — `node --env-file-if-exists=.env telegramScheduleBot/index.mjs`. Адаптер не формирует текст ответа и не управляет поллингом.

## Связи между слоями

- `index.mjs` запускает Presentation.
- Presentation вызывает Application для выполнения сценария и Adapters для получения обновлений.
- Application вызывает Adapters для отправки ответа.
- Adapters не зависит от Presentation и Application.

Сохраняй это разделение при изменениях. Используй осмысленные названия сценариев, например `echoMessage`, вместо общих названий вроде `processUpdates`. Не добавляй дополнительные слои, классы или фабрики без соответствующего требования.
