# Telegram-бот

Бот на Node.js и Hono: показывает погоду, конвертирует валюты, рассказывает шутки и факты, отправляет фотографии собак.

## Команды

Каждый use case запускается как slash-командой, так и точным текстом соответствующей кнопки. Оба варианта вызывают один обработчик.

| Команда | Кнопка | Действие |
| --- | --- | --- |
| `/start` | 👋 Приветствие | Приветствие и клавиатура всех команд |
| `/weather` | 🌤 Погода | Погода для сохранённого или нового места |
| `/convert` | 💸 Обмен валют | Выбор валют и конвертация суммы |
| `/joke` | 😂 Пошути | Случайная шутка или выбор категории |
| `/fact` | 💡 Факт | Случайный факт с inline-кнопкой «Ещё факт» |
| `/dog` | 🐶 Пёсик | Случайное фото с inline-кнопкой «Ещё пёсик» |

Ключи и подписи находятся в [commands.mjs](src/application/commands.mjs). Подписи используются для обычной клавиатуры и как значения поля `scenario`. Латинские ключи используются для регистрации slash-команд.

## Локальный запуск

Нужны Node.js с поддержкой флагов из `package.json` и отдельно установленный `cloudflared` для публичного туннеля.

1. Установить зависимости из папки `server`:

   ```sh
   npm install
   ```

2. Создать `server/.env`:

   ```dotenv
   APP_URL=https://example.trycloudflare.com
   PORT=3000
   TELEGRAM_BOT_TOKEN=токен_бота
   TELEGRAM_WEBHOOK_SECRET=секрет_webhook
   ```

3. Запустить туннель:

   ```sh
   npm run tunnel
   ```

4. Записать полученный публичный HTTPS-адрес в `APP_URL`.
5. В другом терминале из папки `server` запустить сервер:

   ```sh
   npm start
   ```

`npm start` запускает `src/index.mjs`, загружает `.env` и включает `--watch`, `--inspect`, `--experimental-network-inspection`.

`npm run tunnel` загружает `.env` через Node.js и направляет `cloudflared` на `http://localhost:<PORT>`. Для туннеля `PORT` нужно задать явно; сервер при отсутствии `PORT` использует `3000`.

При запуске сервер формирует URL `/telegram/webhook` относительно `APP_URL` и регистрирует его через Telegram Bot API с `TELEGRAM_WEBHOOK_SECRET`. Туннель обслуживает входящие webhook, исходящие запросы к API выполняет Node.js. Фотографии по переданным URL загружает Telegram.

## Структура проекта

```text
server/
  README.md
  package.json
  docs/
    c4-architecture/
      context.puml
      container.puml
      component.puml
      development.puml
  src/
    index.mjs
    presentation/
      telegram-controller.mjs
      use-case-dispatcher.mjs
      utils/
        bot-messages-presenter.mjs
        start-presenter.mjs
        weather-presenter.mjs
        weather-message-presenter.mjs
        convert-currency-presenter.mjs
        currency-presenter.mjs
        joke-presenter.mjs
        fact-presenter.mjs
        dog-presenter.mjs
    application/
      commands.mjs
      use-cases/
        start-use-case.mjs
        request-weather-use-case.mjs
        convert-currency-use-case.mjs
        joke-use-case.mjs
        fact-use-case.mjs
        show-dog-picture-use-case.mjs
    adapters/
      telegram-adapter.mjs
      weather-api-client.mjs
      reverse-geo-api-client.mjs
      frankfurter-api-client.mjs
      joke-api-client.mjs
      useless-facts-api-client.mjs
      dog-api-client.mjs
      database/
        user-location-repository.mjs
        user-scenario-repository.mjs
```

## Архитектура

Приложение разделено на Presentation, Application и Adapters. Используются ES-модули `.mjs`, объекты use case с методами, объекты адаптеров и экземпляр Hono в Presentation.

| Часть | Ответственность |
| --- | --- |
| Presentation | Приём Telegram Update, маршрутизация, тексты, подписи кнопок и клавиатуры |
| Application | Шаги диалогов, проверка ввода, изменение состояния, запросы к адаптерам |
| Adapters | Хранение в памяти и исходящие HTTP-запросы |
| `index.mjs` | Сборка приложения, запуск сервера, регистрация webhook |

В текущей реализации Application импортирует презентеры из Presentation и отправляет ответы через `telegramAdapter`. Диспетчер напрямую использует Telegram-адаптер и репозиторий сценариев. Поэтому зависимости пока не ограничены строгой цепочкой `Presentation → Application → Adapters`.

Геолокация пользователя и состояние незавершённого диалога хранятся раздельно. Очистка диалога не удаляет сохранённое место.

## Presentation

### Telegram-контроллер

[telegram-controller.mjs](src/presentation/telegram-controller.mjs) экспортирует `telegramController` — экземпляр Hono с маршрутом `POST /webhook`.

`index.mjs` подключает его через `app.route('/telegram', telegramController)`. Итоговый адрес — `POST /telegram/webhook`.

Контроллер сравнивает `X-Telegram-Bot-Api-Secret-Token` с `TELEGRAM_WEBHOOK_SECRET` через `timingSafeEqual`, читает JSON и вызывает `useCaseDispatcher(body)` без `await`. Ответ `{ ok: true }` возвращается без ожидания завершения сценария и внешних запросов. Логирование Update закомментировано.

Общий обработчик `notFound` зарегистрирован в основном приложении.

### Диспетчер

[use-case-dispatcher.mjs](src/presentation/use-case-dispatcher.mjs) использует три мапы уровня модуля:

- `useCaseHandlers` связывает значения `commands.*` с обработчиками `(message, initialCall)`. Обработчики выбирают нужные поля и передают отдельные аргументы в use case.
- `messageHandlers` автоматически регистрирует русскую подпись и `/<латинский ключ>` для запуска одного обработчика с `initialCall = true`. Отдельно добавлены кнопка смены места и кнопки шуток. У кнопок шуток задан `requiredScenario: commands.joke`.
- `callbackHandlers` содержит `fact:next` и `dog:next`. Эти действия не требуют активного сценария.

Для обычного сообщения порядок такой:

1. Прочитать состояние пользователя и найти действие по полному тексту в `messageHandlers`.
2. Если действие найдено и его `requiredScenario` отсутствует или совпадает с состоянием — выполнить его и завершить обработку.
3. Иначе найти обработчик в `useCaseHandlers` по `state?.scenario` и вызвать его с `initialCall = false`.
4. Если обработчика нет — отправить «Братишка, вот что я могу» с обычной клавиатурой всех команд.

Для callback диспетчер извлекает `chatId` и `messageId` из `callback_query.message`, вызывает `answerCallbackQuery` и ищет действие по `callback_query.data`. Callback без нужных идентификаторов или без подходящего обработчика игнорируется; в обработку обычного текста он не попадает.

Диспетчер не проверяет шаги диалога. Для конвертации он передаёт `getCurrencyCode(text) ?? text`: подпись валюты разбирается в Presentation, преобразование суммы и её проверка выполняются в Application.

### Презентеры и клавиатуры

| Презентер | Что формирует |
| --- | --- |
| `botMessagesPresenter` | Общее меню команд и общие тексты |
| `startPresenter` | Приветствие |
| `weatherPresenter` | Прогноз, запрос места, кнопку смены места, текст ошибки сервиса |
| `convertCurrencyPresenter` | Выбор валют, запрос суммы, результат конвертации, текст ошибки сервиса |
| `jokePresenter` | Меню шуток, категории, шутку, текст неверного выбора и ошибки сервиса |
| `factPresenter` | Факт, inline-кнопку `fact:next`, текст ошибки сервиса |
| `dogPresenter` | Inline-кнопку `dog:next` и текст ошибки сервиса |

`currencyPresenter` сопоставляет коды валют и подписи с эмодзи. `getCurrencyCode(text)` возвращает код либо `undefined`. `weatherMessagePresenter` сопоставляет `weather_code` с описанием и эмодзи.

Основное меню, погода, конвертация и шутки используют обычную клавиатуру: нажатие отправляет её текст новым сообщением. Категории шуток выводятся по две в ряду. Факты и фотографии используют inline-кнопки: нажатие присылает `callback_query`.

Формат `reply_markup` собирает Telegram-адаптер. Обычная клавиатура использует `resize_keyboard: true` и `one_time_keyboard: true`. Отправка текста без обычной клавиатуры через `sendMessage` удаляет прежнюю клавиатуру.

Отправка inline-клавиатуры сама по себе не удаляет прежнюю обычную клавиатуру. Очистка сценария также не меняет клавиатуру в Telegram.

## Application

Все use case экспортируются объектами. Метод `handle`, где он есть, расположен первым. Use case получают отдельные аргументы, а не Telegram Update.

### Приветствие

`startUseCase.start(chatId, username)` очищает активный диалог и отправляет приветствие с обычной клавиатурой всех команд. Геолокация остаётся сохранённой.

<details>
<summary>Скриншот приветствия и меню команд</summary>

![Приветствие после /start и клавиатура команд](docs/screenshots/image1.png)

</details>

### Погода

`requestWeatherUseCase.handle(chatId, location, initialCall)`:

- При первом вызове заменяет состояние на `{ scenario: commands.weather }`.
- Проверяет, ожидается ли `step: 'waitingForLocation'`. Если координат нет, повторяет запрос места.
- При получении ожидаемых координат вызывает `reverseGeoApiClient.getCountryAndCity`, формирует название из страны и города и сохраняет место.
- Если координаты сейчас не ожидаются, использует сохранённое место без повторного геокодирования.
- Если сохранённого места нет, вызывает `this.requestLocation(chatId)`.
- Получает прогноз, очищает диалог и отправляет погоду с кнопкой смены места. При `{ error: true }` отправляет текст о недоступности погодного сервиса.

`requestWeatherUseCase.requestLocation(chatId)` задаёт `{ scenario: commands.weather, step: 'waitingForLocation' }` и просит координаты. Прежнее место сохраняется до получения нового.

Если геокодирование не удалось, `country` и `city` будут пустыми. Координаты сохраняются, и запрос прогноза продолжается без названия места.

### Конвертация валют

`convertCurrencyUseCase.handle(chatId, text, initialCall)` поддерживает `USD`, `EUR`, `RUB`, `GBP`, `CNY`:

1. При первом вызове задаёт шаг `from` и предлагает исходную валюту.
2. Сохраняет `data.from`, переходит к `to` и предлагает остальные четыре валюты.
3. Проверяет целевую валюту, сохраняет `data.to`, переходит к `amount` и запрашивает сумму.
4. Преобразует текст через `Number(text)`. Допускается конечное число не меньше `0.1`.
5. Получает курс через `frankfurterApiClient.getRate`, умножает на сумму, очищает диалог и отправляет результат.

Невалидный ответ повторяет вопрос текущего шага, сохраняя данные. `askSourceCurrency(chatId)` и `askTargetCurrency(chatId, { fromCurrency })` — методы этого же объекта. При ошибке API сценарий очищается и отправляется сообщение о недоступности сервиса.

<details>
<summary>Скриншоты конвертации валют</summary>

1. Запуск `/convert` и выбор исходной валюты.

   ![Выбор исходной валюты](docs/screenshots/convert1.png)

2. Выбор целевой валюты после выбора USD.

   ![Выбор целевой валюты](docs/screenshots/conver2.png)

3. Запрос суммы после выбора RUB.

   ![Запрос суммы для конвертации](docs/screenshots/conver3.png)

4. Результат конвертации введённой суммы.

   ![Результат конвертации 1000 USD в RUB](docs/screenshots/conver4.png)

</details>

### Шутки

`jokeUseCase.handle(chatId, text, initialCall)` при первом вызове задаёт шаг `menu` и показывает «Случайная шутка» и «Выбрать категорию».

| Метод | Поведение |
| --- | --- |
| `tellRandomJoke(chatId)` | Устанавливает `menu`, запрашивает шутку без категории и отправляет те же две кнопки |
| `getCategories(chatId)` | Получает категории, сохраняет `categorySelection` и `data.categories`, отправляет клавиатуру по две категории в ряду |
| `tellJokeByCategory(chatId, category)` | Использует переданную или сохранённую категорию; отправляет шутку с кнопками «Ещё по теме» и «Выбрать категорию» |
| `handleApiError(chatId)` | Очищает сценарий и отправляет сообщение о недоступности сервиса |

На шаге `categorySelection` метод `handle` проверяет текст по сохранённому списку:

- Неизвестная категория — «Выбери одну из существующих категорий» и прежняя клавиатура, без изменения состояния и повторного запроса категорий.
- `Any` — вызов `tellRandomJoke`, возврат к состоянию `menu`.
- Другая существующая категория — шаг `category`, `data: { category: text }` и вызов `tellJokeByCategory`.

Успешная отправка шутки сохраняет сценарий для продолжения. Ошибки получения категорий, случайной шутки и шутки по категории обрабатываются через общий `handleApiError`. Произвольный текст на шагах `menu` и `category` сейчас не обрабатывается.

`jokePresenter.joke` для `single` берёт поле `joke`, для `twopart` объединяет `setup` и `delivery` пустой строкой. Обе части отправляются одним сообщением.

<details>
<summary>Скриншоты сценария шуток</summary>

1. Запуск `/joke` и выбор между случайной шуткой и категорией.

   ![Начальное меню шуток](docs/screenshots/image2.png)

2. Случайная шутка с сохранением кнопок начального меню.

   ![Случайная шутка из двух частей](docs/screenshots/image3.png)

3. Выбор категории шутки.

   ![Клавиатура категорий шуток](docs/screenshots/image4.png)

4. Шутка из категории Misc и кнопки продолжения.

   ![Шутка по категории и кнопки «Ещё по теме» и «Выбрать категорию»](docs/screenshots/image5.png)

</details>

### Факты

`factUseCase.handle(chatId, initialCall)` при первом вызове очищает предыдущий диалог и вызывает `tellRandomFact(chatId)`.

`factUseCase.tellRandomFact(chatId, messageId)` получает факт и отправляет его с inline-кнопкой «Ещё факт». Если передан `messageId`, обновляет текст и кнопки существующего сообщения. Предыдущий факт в этом сообщении заменяется.

Собственный активный сценарий фактов не сохраняется. Callback работает независимо от текущего диалога. При ошибке отправляется отдельное сообщение о недоступности сервиса; повторного сброса сценария нет.

### Фотографии собак

`showDogPictureUseCase.handle(chatId, messageId)` получает URL случайного фото через `dogApiClient.getRandomImage()`.

При первом запросе, когда `messageId` отсутствует, очищает прежний диалог и отправляет фото с inline-кнопкой «Ещё пёсик». При callback заменяет фото в существующем сообщении через `editMessagePhoto`, сохраняя кнопку.

Собственный активный сценарий не создаётся. Callback не сбрасывает другой диалог. При ошибке API отправляется текст о недоступности сервиса.

## Adapters

### Репозитории в памяти

Каждый репозиторий скрывает собственный `Map`. Методы асинхронные, данные существуют только в текущем процессе. Перезапуск сервера, в том числе из-за `--watch`, теряет оба хранилища.

`locationRepository`:

- `getLocation(chatId)` возвращает `{ latitude, longitude, location }` либо `undefined`.
- `setLocation(chatId, location)` сохраняет место и возвращает `isUpdate` — признак существовавшей записи.

`userScenarioRepository`:

- `getScenario(chatId)` возвращает объект состояния либо `undefined`.
- `setScenario(chatId, state)` полностью заменяет состояние; `undefined` означает отсутствие активного диалога.

Примеры состояний:

```js
{ scenario: commands.weather }
{ scenario: commands.weather, step: 'waitingForLocation' }
{ scenario: commands.convert, step: 'from', data: {} }
{ scenario: commands.convert, step: 'to', data: { from: 'USD' } }
{ scenario: commands.convert, step: 'amount', data: { from: 'USD', to: 'EUR' } }
{ scenario: commands.joke, step: 'menu', data: {} }
{ scenario: commands.joke, step: 'categorySelection', data: { categories: ['Any', 'Programming'] } }
{ scenario: commands.joke, step: 'category', data: { category: 'Programming' } }
```

У пользователя один активный диалог. Стартовая команда заменяет или очищает предыдущий. Повторные `/joke` и `/convert` начинают соответствующий диалог заново.

### Внешние API

| Клиент | Метод | Запрос и результат |
| --- | --- | --- |
| `weatherApiClient` | `getForecast(longitude, latitude)` | Open-Meteo `/v1/forecast`: текущая погода, `timezone=auto`, ветер в м/с; возвращает JSON |
| `reverseGeoApiClient` | `getCountryAndCity(longitude, latitude)` | Nominatim `/reverse`, русский язык; возвращает `{ country, city }` |
| `frankfurterApiClient` | `getRate(fromCurrency, toCurrency)` | Frankfurter `/v2/rate/{from}/{to}`; возвращает данные с курсом, сумма рассчитывается в Application |
| `jokeApiClient` | `getJoke(category = 'Any')` | JokeAPI `/joke/{category}?safe-mode`; возвращает JSON шутки |
| `jokeApiClient` | `getCategories()` | JokeAPI `/categories`; возвращает массив категорий |
| `uselessFactsApiClient` | `getRandomFact()` | Useless Facts `/api/v2/facts/random`; возвращает строку `text` |
| `dogApiClient` | `getRandomImage()` | Dog CEO `/api/breeds/image/random`; возвращает URL из поля `message` |

Клиенты погоды, валют, шуток, фактов и фотографий проверяют `response.ok`. HTTP-, сетевые ошибки и ошибки чтения JSON возвращаются как `{ error: true }`. JokeAPI дополнительно проверяет `body.error` до возврата данных.

`reverseGeoApiClient.reverseGeolocation` проверяет HTTP-статус и возвращает исходный JSON. Обёртка `getCountryAndCity` перехватывает ошибки и возвращает `{ country: '', city: '' }`.

Тексты о недоступности сервисов находятся в презентерах соответствующих use case.

### Telegram-адаптер

| Метод | Назначение |
| --- | --- |
| `setWebhook(url)` | Регистрирует webhook с секретом из `TELEGRAM_WEBHOOK_SECRET` |
| `sendMessage(chatId, text, keyboard)` | Отправляет текст с обычной клавиатурой или удаляет её при отсутствии `keyboard` |
| `sendInlineMessage(chatId, text, keyboard)` | Отправляет текст с inline-клавиатурой |
| `sendPhoto(chatId, photoUrl, keyboard)` | Передаёт Telegram URL фото и inline-клавиатуру; без неё удаляет обычную клавиатуру |
| `editMessageText(chatId, messageId, text, keyboard)` | Обновляет текст и inline-клавиатуру |
| `editMessagePhoto(chatId, messageId, photoUrl, keyboard)` | Вызывает `editMessageMedia` с `type: 'photo'` |
| `answerCallbackQuery(callbackQueryId)` | Подтверждает нажатие inline-кнопки, убирая индикатор ожидания |

URL Telegram Bot API формируется из `TELEGRAM_BOT_TOKEN`. Адаптер передаёт готовые тексты и клавиатуры, не разбирает команды и не управляет диалогом. Проверка `response.ok` и возврат `{ error: true }`, добавленные во внешние API-клиенты, на Telegram-адаптер пока не распространены.

## Соглашения реализации

- Перед изменением интеграции с библиотекой сверять способ подключения с актуальной официальной документацией через Context7 или официальный сайт.
- Маршруты Hono экспортировать отдельным экземпляром и подключать через `app.route()`. Общий `notFound` оставлять в основном приложении.
- Новый use case добавлять объектом с методами; `handle`, если он есть, располагать первым.
- Команду добавлять в `commands` и регистрировать обработчик один раз в `useCaseHandlers`. Русская подпись и slash-команда регистрируются автоматически.
- Дополнительные текстовые кнопки регистрировать в `messageHandlers`, inline-действия — в `callbackHandlers`.
- Шаги и проверку данных оставлять внутри use case. Подписи, тексты и клавиатуры — в презентерах; HTTP и хранение — в адаптерах.
- Не добавлять дополнительные слои, классы или фабрики без соответствующего требования.

## C4-диаграммы

Диаграммы отражают текущую реализацию и находятся в [docs/c4-architecture](docs/c4-architecture):

- [Контекст](docs/c4-architecture/context.puml).
- [Контейнеры](docs/c4-architecture/container.puml).
- [Компоненты](docs/c4-architecture/component.puml).
- [Окружение разработки](docs/c4-architecture/development.puml).
