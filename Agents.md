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
      bot-update-handler.mjs
      bot-messages.mjs
      weather-descriptions.mjs
    application/
      application.mjs
    adapters/
      telegram-adapter.mjs
      weather-api-client.mjs
      reverse-geo-api.mjs
      database/
        user-location-repository.mjs
        user-currency-exchange-state-repository.mjs
    index.mjs
```

`src/index.mjs` — точка входа. Создаёт приложение Hono, подключает Telegram-контроллер через `app.route('/telegram', telegramController)`, регистрирует общий обработчик `notFound` и запускает сервер на `PORT` (по умолчанию `3000`). При запуске формирует URL webhook по пути `/telegram/webhook` относительно `APP_URL` и передаёт его в `telegramAdapter.setWebhook(url)`.

## Presentation

В `telegram-controller.mjs` экземпляр Hono `telegramController` содержит маршруты Telegram и обрабатывает входящие обновления. Контроллеры в Presentation разделяются по областям логики приложения:

- Регистрирует маршрут `POST /webhook` на собственном экземпляре Hono и экспортируется для подключения в основном приложении через `app.route('/telegram', telegramController)`.
- Принимает обновления по итоговому адресу `POST /telegram/webhook` и проверяет заголовок `X-Telegram-Bot-Api-Secret-Token`.
- Выводит каждый объект обновления через `JSON.stringify(update, null, 2)` с пустой строкой между объектами.
- Преобразует Telegram Update в обычный объект `{ chatId, text, userFirstName, location, reply }`. В `location` передаёт только `latitude` и `longitude`.
- Передаёт объект в `handleBotUpdate` из `bot-update-handler.mjs`. Функция `reply(text)` отправляет ответ через `telegramAdapter.sendMessage(chatId, text)`.
- Возвращает `{ ok: true }`, ожидая сохранение координат, но не исходящие запросы к мессенджеру, за погодой или геокодированием.

`bot-update-handler.mjs` экспортирует одну функцию `handleBotUpdate(message)`. Она обрабатывает координаты через `application.setUserLocation`, формирует подтверждение через `botMessages.locationSaved(isUpdate)` и вызывает `reply`. Для текста выбирает команду по первому слову без начального `/`. Внутренний объект `botCommands` содержит обработчики `start`, `weather`, `joke`, `convert`, принимающие тот же объект сообщения. Неизвестные команды и обычный текст получают эхо-ответ. Обработчик не знает формат Telegram Update и не импортирует адаптер конкретного мессенджера.

`bot-messages.mjs` формирует все тексты ответов. Справочник `weather-descriptions.mjs` сопоставляет коды погоды с описаниями и эмодзи. Погода отображается с необязательным названием места, температурой, ощущаемой температурой, ветром, влажностью, дождём при ненулевом количестве и местным временем.

В Presentation находятся регистрация маршрутов, проверка секрета webhook, разбор обновлений и команд и формирование текста. Контроллер конкретного мессенджера преобразует входящие данные и предоставляет функцию `reply`, а общий обработчик и тексты используют нейтральные имена `bot`. Другой контроллер может передать тот же формат сообщения со своей реализацией `reply`. Детали исходящих HTTP-запросов остаются в Adapters.

## Application

Объект `application` содержит методы, названные по смыслу пользовательских сценариев — use cases.

- `getWeather(chatId)` находит сохранённые координаты и запрашивает погоду через `weatherApiClient`. Возвращает `{ forecast, location }`, где `location` — название места, или `null`, если координаты отсутствуют.
- `setUserLocation(chatId, location)` сохраняет координаты через `locationRepository.setLocation`, запускает фоновую функцию `enrichUserLocation` и возвращает `isUpdate` — признак обновления существующей записи. Presentation ожидает сохранение координат, но не геокодирование.
- Внутренняя функция `enrichUserLocation` получает страну и город через `reverseGeoApi`, записывает их через запятую в свойство `location` через репозиторий с проверкой исходных координат. Ошибка геокодирования оставляет название пустым. Фоновый запрос не задерживает подтверждение пользователю.

Application получает нужные значения аргументами, а не целый Telegram Update. Здесь нет HTTP-сервера, разбора команд, текстов ответов, эмодзи, вызовов `telegramAdapter`, вывода в консоль или непосредственных HTTP-запросов. Сценарии возвращают данные для Presentation.

## Adapters

В Adapters находятся хранение данных и интеграции с внешними API:

- `telegramAdapter.setWebhook(url)` регистрирует webhook с секретом из `TELEGRAM_WEBHOOK_SECRET`. URL формируется в `index.mjs`.
- `telegramAdapter.sendMessage(chatId, text)` отправляет готовый текст в Telegram.
- `weatherApiClient.getForecast(longitude, latitude)` запрашивает текущую погоду в Open-Meteo с местным часовым поясом.
- `reverseGeoApi.reverseGeolocation(longitude, latitude)` запрашивает обратное геокодирование в Nominatim.
- `locationRepository` из `database/user-location-repository.mjs` скрывает внутренний `Map`. Асинхронный метод `getLocation(chatId)` получает `{ latitude, longitude, location }`, а `setLocation(chatId, location)` сохраняет его и возвращает `isUpdate`. Необязательный третий аргумент `expectedLocation` позволяет записать фоновое дополнение только при совпадении текущих и исходных координат. Код вне репозитория не обращается к `Map` и не изменяет полученные объекты для сохранения данных.

Только этот слой знает URL внешних API, токены, HTTP-методы, заголовки и формат исходящих запросов. Токен Telegram берётся из `process.env.TELEGRAM_BOT_TOKEN`. Локальные значения хранятся в `server/.env`; запуск из папки `server` — `npm start`. Адаптеры не формируют тексты ответов и не управляют HTTP-сервером.

## Связи между слоями

- `index.mjs` создаёт и запускает сервер, вызывает Presentation для подключения маршрутов и Adapters для регистрации webhook.
- Контроллер мессенджера вызывает общий обработчик в Presentation. Обработчик вызывает Application для выполнения сценариев, форматирует результат через `botMessages` и вызывает предоставленную контроллером функцию `reply`.
- Application вызывает Adapters для хранения координат, получения погоды и геокодирования.
- Application не зависит от Presentation и Telegram-интерфейса.
- Adapters не зависит от Presentation и Application.

Сохраняй это разделение при изменениях. Используй осмысленные названия сценариев, например `getWeather` и `setUserLocation`, вместо общих названий вроде `processUpdates`. Не добавляй дополнительные слои, классы или фабрики без соответствующего требования.
