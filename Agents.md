# Архитектурный подход

Приложение разделено на три слоя: Presentation, Application и Adapters. Используем отдельные ES-модули `.mjs`, функции use case в Application, обычные объекты в Adapters и экземпляр Hono в Presentation. Состояние незавершённого диалога хранится отдельно от сохранённой геолокации пользователя.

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
      use-case-dispatcher.mjs
      utils/
        bot-messages-presenter.mjs
        currency-presenter.mjs
        weather-message-presenter.mjs
    application/
      scenarios.mjs
      use-cases/
        start-use-case.mjs
        request-weather-use-case.mjs
        convert-currency-use-case.mjs
        joke-use-case.mjs
    adapters/
      telegram-adapter.mjs
      weather-api-client.mjs
      reverse-geo-api.mjs
      convert-currency-adapter.mjs
      database/
        user-location-repository.mjs
        user-scenario-repository.mjs
    index.mjs
```

`joke-use-case.mjs` пока пустой и не зарегистрирован в диспетчере.

`src/index.mjs` создаёт Hono, подключает контроллер через `app.route('/telegram', telegramController)`, регистрирует общий `notFound` и запускает сервер на `PORT` (по умолчанию `3000`). При запуске формирует URL `/telegram/webhook` относительно `APP_URL` и вызывает `telegramAdapter.setWebhook(url)`.

## Presentation

### Telegram-контроллер

`telegram-controller.mjs` экспортирует `telegramController` — отдельный экземпляр Hono с маршрутом `POST /webhook`. Итоговый адрес — `POST /telegram/webhook`.

Контроллер проверяет `X-Telegram-Bot-Api-Secret-Token` относительно `TELEGRAM_WEBHOOK_SECRET` через `timingSafeEqual`, читает JSON обновления и передаёт его в `useCaseDispatcher(body)`. Вызов диспетчера не ожидается через `await`: контроллер возвращает `{ ok: true }`, не дожидаясь обработки сценария и внешних запросов. Логирование обновлений сейчас закомментировано.

### Диспетчер сценариев

`use-case-dispatcher.mjs` извлекает из Telegram Update объект `{ chatId, text, location, username }`. Здесь находятся две мапы, объявленные на уровне модуля:

- `scenarioHandlers` связывает идентификаторы из `scenarios` с обработчиками `(message, initialCall)`. Каждый обработчик выбирает нужные поля сообщения и передаёт аргументы соответствующему use case.
- `commandHandlers` автоматически создаётся из `scenarioHandlers`: точному тексту `/${scenario}` соответствует вызов того же обработчика с `initialCall = true`. Дополнительно в эту мапу регистрируется кнопка `botMessagesPresenter.changeLocationButton()`, вызывающая `requestWeatherLocation(chatId)`.

Порядок маршрутизации:

1. Найти обработчик полного текста сообщения в `commandHandlers`. Если найден — вызвать его и завершить обработку сообщения.
2. Иначе прочитать состояние через `userScenarioRepository.getScenario(chatId)` и найти обработчик по `state?.scenario` в `scenarioHandlers`. Вызвать его с `initialCall = false`.
3. Если обработчика нет — отправить `echo: ${text}` через Telegram-адаптер.

Явные команды и кнопки имеют приоритет над текущим диалогом. Диспетчер выбирает сценарий, но не проверяет его шаги и бизнес-условия. Для конвертации он передаёт `getCurrencyCode(text) ?? text`: оформление валюты разбирается в Presentation, а преобразование суммы в число и её валидация выполняются в Application.

### Презентеры

В `presentation/utils` находятся:

- `botMessagesPresenter` — тексты ответов и клавиатуры выбора валют. Методы `sourceCurrencySelection` и `targetCurrencySelection` принимают доступные валюты и возвращают `{ text, keyboard }`. `weather` формирует прогноз, `changeLocationButton` задаёт общий текст кнопки смены места, `amountInput` запрашивает сумму, `conversionResult` форматирует результат с двумя знаками после запятой.
- `currencyPresenter` — соответствие кода валюты подписи с эмодзи. `getCurrencyCode(text)` выполняет обратное сопоставление и возвращает код либо `undefined`. Список поддерживаемых валют находится в Application.
- `weatherMessagePresenter` — соответствие `weather_code` описанию погоды и эмодзи.

Используется обычная клавиатура Telegram: нажатие кнопки присылает её текст новым сообщением. Формат `reply_markup` формирует Telegram-адаптер.

## Application

`scenarios.mjs` содержит общий справочник идентификаторов `start`, `weather`, `convert`. Presentation использует их для маршрутизации, Application — для записи активного сценария.

Use case получают отдельные значения аргументами, а не Telegram Update. Они управляют состоянием диалога и вызывают адаптеры. В текущей реализации они также обращаются к `botMessagesPresenter` для формирования ответа и вызывают `telegramAdapter.sendMessage`. Тексты и оформление находятся в Presentation, детали исходящих HTTP-запросов — в Adapters.

### Приветствие

`startUseCase(chatId, username)` очищает активный сценарий и отправляет приветствие. Сохранённая геолокация остаётся доступной.

### Погода

`requestWeatherUseCase(chatId, location, initialCall)`:

- При `initialCall` заменяет предыдущий диалог состоянием `{ scenario: scenarios.weather }`.
- Читает общее состояние и определяет, ожидается ли `step: 'waitingForLocation'`.
- Если ожидаются координаты, но `location` не передана, повторяет запрос и возвращается, не меняя состояние.
- Если ожидаемые координаты переданы, выполняет `reverseGeoApi.reverseGeolocation`, формирует название из страны и города, затем сохраняет новые координаты и название через `locationRepository`.
- Если ожидания нет, использует сохранённую геолокацию без повторного геокодирования. При её отсутствии вызывает `requestWeatherLocation(chatId)` и возвращается.
- Получает прогноз, очищает активный сценарий и отправляет погоду с кнопкой смены места.

`requestWeatherLocation(chatId)` — отдельный вход для кнопки смены места и случая отсутствия координат. Записывает `{ scenario: scenarios.weather, step: 'waitingForLocation' }` и запрашивает геолокацию. Прежние координаты не удаляет; они перезаписываются только после получения новых. Геокодирование новых координат ожидается до сохранения места и получения прогноза.

### Конвертация валют

`convertCurrencyUseCase(chatId, text, initialCall)` использует `availableCurrencies = ['USD', 'EUR', 'RUB', 'GBP', 'CNY']`:

- При `initialCall` записывает `{ scenario: scenarios.convert, step: 'from', data: {} }` и предлагает исходную валюту.
- На шаге `from` проверяет доступность кода, сохраняет `data.from`, переключается на `to` и предлагает остальные четыре валюты.
- На шаге `to` проверяет доступность кода и отличие от `data.from`, сохраняет `data.to`, переключается на `amount` и запрашивает сумму.
- На шаге `amount` преобразует текст через `Number(text)`. Допускается конечное число не меньше `0.1`. Получает курс через `convertCurrencyAdapter.getRate(data.from, data.to)`, умножает его на сумму, очищает сценарий и отправляет результат.

Невалидный ответ повторяет вопрос текущего шага, сохраняя состояние и накопленные данные. `askSourceCurrency` и `askTargetCurrency` переиспользуют отправку соответствующих вопросов. Второй параметр `askTargetCurrency` — объект `{ fromCurrency }`.

## Adapters

### Репозитории в памяти

Каждый репозиторий скрывает собственный `Map`; методы асинхронные. Данные существуют только в памяти текущего процесса и теряются при его перезапуске. Код вне репозитория не обращается к `Map`; изменения сохраняются через методы репозитория.

`locationRepository` из `database/user-location-repository.mjs`:

- `getLocation(chatId)` возвращает `{ latitude, longitude, location }` либо `undefined`.
- `setLocation(chatId, location)` сохраняет место и возвращает `isUpdate` — признак существовавшей записи.

`userScenarioRepository` из `database/user-scenario-repository.mjs`:

- `getScenario(chatId)` возвращает объект состояния, а не строку идентификатора.
- `setScenario(chatId, state)` полностью заменяет состояние. Значение `undefined` означает отсутствие активного диалога.

Возможные состояния:

```js
{ scenario: 'weather' }
{ scenario: 'weather', step: 'waitingForLocation' }
{ scenario: 'convert', step: 'from', data: {} }
{ scenario: 'convert', step: 'to', data: { from: 'USD' } }
{ scenario: 'convert', step: 'amount', data: { from: 'USD', to: 'EUR' } }
```

У пользователя один активный диалог. Новая стартовая команда заменяет его состояние; повторная `/convert` начинает выбор валют заново. Очистка диалога не удаляет сохранённую геолокацию.

### Внешние API

- `telegramAdapter.setWebhook(url)` регистрирует webhook с секретом из `TELEGRAM_WEBHOOK_SECRET`.
- `telegramAdapter.sendMessage(chatId, text, keyboard)` отправляет готовый текст. При наличии клавиатуры задаёт `keyboard`, `resize_keyboard: true`, `one_time_keyboard: true`; иначе отправляет `remove_keyboard: true`.
- `weatherApiClient.getForecast(longitude, latitude)` запрашивает текущую погоду в Open-Meteo с `timezone=auto` и ветром в м/с.
- `reverseGeoApi.reverseGeolocation(longitude, latitude)` запрашивает обратное геокодирование в Nominatim на русском языке.
- `convertCurrencyAdapter.getRate(fromCurrency, toCurrency)` запрашивает курс пары в Frankfurter по `/v2/rate/{from}/{to}`. Сумма не передаётся в API: расчёт выполняется в Application.

URL внешних API, HTTP-методы, заголовки, токены и формат исходящих запросов находятся в Adapters. Токен Telegram берётся из `process.env.TELEGRAM_BOT_TOKEN`.

## Локальный запуск

Настройки хранятся в `server/.env`: `APP_URL`, `PORT`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`.

- `npm start` из папки `server` запускает `src/index.mjs` с загрузкой `.env`, `--watch`, `--inspect` и `--experimental-network-inspection`.
- `npm run tunnel` вызывает отдельно установленную утилиту `cloudflared` и направляет туннель на `localhost` с портом из `PORT`. Для этого скрипта `PORT` нужно задать явно.
- Публичный адрес туннеля задаётся в `APP_URL`. Туннель обслуживает входящие webhook; исходящие запросы выполняет сам сервер.

## Связи между слоями

- `index.mjs` подключает Presentation и регистрирует webhook через Adapters.
- Telegram-контроллер передаёт Update диспетчеру Presentation.
- Диспетчер распознаёт команды и кнопки, читает активный сценарий через репозиторий и передаёт нужные аргументы в Application.
- Application определяет шаги, валидирует ответы, изменяет состояние, получает внешние данные через Adapters и отправляет ответы через презентер и Telegram-адаптер.
- Презентеры формируют тексты и подписи, не управляя диалогом. Adapters хранят данные и выполняют HTTP-запросы, не разбирая команды и не формируя тексты ответов.

Сохраняй это разделение при изменениях. Новые сценарии добавляй в `scenarios`, реализуй в Application и регистрируй один раз в `scenarioHandlers`; стартовая команда создаётся автоматически. Дополнительные кнопки регистрируй явно в `commandHandlers`. Конкретные шаги и правила проверки остаются внутри use case. Не добавляй дополнительные слои, классы или фабрики без соответствующего требования.

## C4-диаграммы

Актуальные диаграммы находятся в `docs/c4-architecture`: [контекст](docs/c4-architecture/context.puml), [контейнеры](docs/c4-architecture/container.puml), [компоненты](docs/c4-architecture/component.puml), [окружение разработки](docs/c4-architecture/development.puml).
