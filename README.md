# Telegram-бот

Бот на Node.js и Hono: приветствует пользователя и конвертирует валюты по курсу Frankfurter API. Конвертация выполняется одной командой, без пошагового диалога и состояния пользователя.

## Команды

| Команда | Действие |
| --- | --- |
| `/start` | Приветствие с именем пользователя или без него, формат и пример конвертации |
| `/convert <сумма> <из валюты> <в валюту>` | Пересчёт суммы с выводом результата, курса и даты курса |

Примеры:

```text
/start
/convert 100 USD EUR
/convert 12,5 EUR RUB
```

Команды находятся в [commands.mjs](src/application/commands.mjs). Регистр команды и валют не важен; лишние пробелы не влияют на обработку. Форматы, описания и примеры для справки находятся в `commandHelp` в [command-help.mjs](src/presentation/utils/command-help.mjs). `/start` в справке повторно не перечисляется.

В личном чате обычный текст, неизвестная команда или сообщение без текста получают ответ «Рад буду помочь, выбери команду:» с форматом и примером `/convert`.

В группах и супергруппах бот реагирует только на обращения с собственным `@username` в первом слове:

```text
/convert@MyBot 100 USD EUR
/start@MyBot
```

`MyBot` нужно заменить на username бота. Сообщения без адресата и обращения к другим ботам игнорируются. Неизвестная команда с нашим суффиксом получает справку.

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

При запуске приложение вызывает `telegramAdapter.getBotInfo()` и сохраняет успешный результат `getMe` в `telegramAdapter.botInfo`. Затем запускает сервер, формирует URL `/telegram/webhook` относительно `APP_URL` и регистрирует его через Telegram Bot API с `TELEGRAM_WEBHOOK_SECRET`. Туннель обслуживает входящие webhook, исходящие запросы к API выполняет Node.js.

## Структура проекта

Активные модули приложения:

```text
server/
  README.md
  AGENTS.md
  USE_CASE_DIAGRAM_RULES.md
  package.json
  docs/
    specs/
      01-currency-exchange.md
    use-cases/
      01-currency-exchange.puml
    c4-architecture/
  src/
    index.mjs
    presentation/
      telegram-controller.mjs
      use-case-dispatcher.mjs
      utils/
        bot-messages-presenter.mjs
        command-help.mjs
        convert-currency-presenter.mjs
        start-presenter.mjs
    application/
      commands.mjs
      use-cases/
        convert-currency-use-case.mjs
        start-use-case.mjs
    adapters/
      telegram-adapter.mjs
      frankfurter-api-client.mjs
```

В репозитории также остаются адаптеры, репозитории и презентеры погоды, шуток, фактов и фотографий собак. Их use case удалены, соответствующие команды и обработчики не подключены. Репозитории состояния диалога и геолокации текущими use case не используются.

## Архитектура

Приложение разделено на Presentation, Application и Adapters. Используются ES-модули `.mjs` и объекты use case с методами.

| Часть | Ответственность |
| --- | --- |
| Presentation | Приём Telegram Update, выбор обработчика, проверка адресата в группах, формирование текстов |
| Application | Проверка параметров конвертации, запрос курса, расчёт результата и отправка ответа |
| Adapters | Исходящие HTTP-запросы и хранение информации о боте |
| `index.mjs` | Сборка приложения, получение информации о боте, запуск сервера и регистрация webhook |

Application импортирует презентеры из Presentation и отправляет ответы через `telegramAdapter`. Диспетчер также использует Telegram-адаптер для чтения `botInfo` и отправки справки.

## Presentation

### Telegram-контроллер

[telegram-controller.mjs](src/presentation/telegram-controller.mjs) экспортирует `telegramController` — экземпляр Hono с маршрутом `POST /webhook`.

`index.mjs` подключает его через `app.route('/telegram', telegramController)`. Итоговый адрес — `POST /telegram/webhook`. Общий обработчик `notFound` находится в основном приложении.

Контроллер сравнивает `X-Telegram-Bot-Api-Secret-Token` с `TELEGRAM_WEBHOOK_SECRET` через `timingSafeEqual`. Неверный секрет получает HTTP 403. После чтения JSON контроллер запускает `useCaseDispatcher(body)` без ожидания завершения и возвращает `{ ok: true }`. Отклонение Promise диспетчера перехватывается через `.catch` и выводится в консоль.

### Диспетчер

[use-case-dispatcher.mjs](src/presentation/use-case-dispatcher.mjs) использует одну `Map` — `useCaseSelector`. Она связывает `/start` и `/convert` с функциями вызова соответствующих use case.

Порядок обработки:

1. Если в обновлении нет `body.message`, завершить обработку. Редактирования, публикации каналов и callback-обновления игнорируются.
2. Из первого слова текста выделить команду и необязательный суффикс `@username`, привести их к нижнему регистру.
3. Для `group` и `supergroup` проверить суффикс по `telegramAdapter.botInfo.username`. Без совпадающего адресата завершить обработку.
4. Найти обработчик в `useCaseSelector`, вызвать его и завершить обработку.
5. Если обработчика нет, отправить справку через `botMessagesPresenter.availableCommands`.

Диспетчер передаёт `body` в `startUseCase.handle`, а `chatId` и полный исходный текст — в `convertCurrencyUseCase.handle`.

### Презентеры

| Модуль | Назначение |
| --- | --- |
| `startPresenter` | Приветствие с именем или без него и справка по конвертации |
| `botMessagesPresenter` | Ответ по умолчанию со списком доступных действий |
| `commandHelp`, `formatCommandHelp` | Формат, описание, пример `/convert` и сборка текста справки |
| `convertCurrencyPresenter` | Ошибки ввода, неизвестная валюта, недоступность сервиса, результаты для одинаковых и разных валют |

Текущие ответы отправляются без клавиатуры. `telegramAdapter.sendMessage` при отсутствии `keyboard` удаляет прежнюю обычную клавиатуру.

## Application

### Приветствие

`startUseCase.handle(body)` извлекает `chatId` и `first_name`, вызывает `startPresenter.start(userFirstName, Object.values(commands))` и отправляет результат через Telegram-адаптер.

Пример:

```text
👋 Привет, Аня! Вот что я умею:

/convert <сумма> <из валюты> <в валюту> — конвертация валют.
Например: /convert 100 USD EUR
```

Если имя отсутствует, сообщение начинается с «👋 Привет!».

### Конвертация валют

`convertCurrencyUseCase.handle(chatId, text)`:

1. Выделяет сумму, исходную и целевую валюты после команды.
2. Заменяет запятую в сумме на точку, преобразует её через `Number`. Обе валюты приводит к верхнему регистру.
3. Проверяет, что сумма — конечное число больше нуля, а валюты — строки из латинских букв. При ошибке отправляет `invalidRequest()` с форматом и примером.
4. Запрашивает курс через `frankfurterApiClient.getRate(sourceCurrency, targetCurrency)`.
5. При `error === true` и наличии `currency` отправляет `invalidCurrency(currency)`. При ошибке без валюты отправляет `serviceUnavailable()`.
6. Для одинаковых валют отправляет `sameCurrencyResult` с исходной суммой, курсом 1 и датой из ответа сервиса.
7. Для разных валют вычисляет `amount * rateData.rate` и отправляет `differentCurrencyResult` с результатом, курсом и датой.

Список поддерживаемых валют определяет Frankfurter. Локальная проверка контролирует только формат буквенного кода; например, `XXX` проходит её, но может быть отклонён сервисом.

Результат форматируется через `toLocaleString('en-US', { maximumFractionDigits: 4 })`: разделитель тысяч — запятая, дробной части — точка, не больше четырёх дробных знаков. Для одинаковых валют форматируется сумма с обеих сторон равенства. Сам курс выводится из ответа сервиса без такого округления.

Примеры успешных ответов:

```text
💱 100 USD = 89.318 EUR
Курс на 2026-11-10: 1 USD = 0.89318 EUR
```

```text
💱 1,000,000 USD = 1,000,000 USD
Курс на 2026-11-10: 1 USD = 1 USD
```

Ошибки:

| Ситуация | Ответ |
| --- | --- |
| Неверная сумма, отсутствующая валюта или небуквенный код | `🤔 Не понял запрос.` + формат и пример |
| Неизвестная сервису валюта | `❌ Не знаю такую валюту (XXX).` + формат и пример |
| Ошибка сервиса курсов | `⚠️ Сервис курсов валют временно недоступен. Попробуйте позже.` |

## Adapters

### Frankfurter

[frankfurter-api-client.mjs](src/adapters/frankfurter-api-client.mjs) выполняет `GET https://api.frankfurter.dev/v2/rate/{fromCurrency}/{toCurrency}` без авторизации.

Успех возвращает JSON сервиса с полями `date`, `base`, `quote`, `rate`.

При HTTP 422 и сообщении `invalid currency: XXX` возвращается:

```js
{ error: true, reason: 'invalidCurrency', currency: 'XXX' }
```

Остальные ошибочные HTTP-ответы выбрасываются через `throw response`. Ошибки запроса и чтения JSON также попадают в `catch`: ошибка выводится в консоль, возвращается `{ error: true, reason: 'serviceUnavailable' }`.

### Telegram-адаптер

[telegram-adapter.mjs](src/adapters/telegram-adapter.mjs) формирует URL Telegram Bot API из `TELEGRAM_BOT_TOKEN`.

| Метод или поле | Назначение |
| --- | --- |
| `botInfo` | Информация о боте в памяти текущего процесса |
| `getBotInfo()` | Вызывает `getMe`, при успешном HTTP-ответе и `body.ok` записывает `body.result` в `botInfo`; возвращает JSON ответа |
| `setWebhook(url)` | Регистрирует webhook с секретом из `TELEGRAM_WEBHOOK_SECRET` |
| `sendMessage(chatId, text, keyboard)` | Отправляет текст с обычной клавиатурой или удаляет её при отсутствии `keyboard` |

`getBotInfo()` вызывается один раз при запуске процесса до запуска сервера и регистрации webhook. Диспетчер использует сохранённый `username` для проверки адресата в группах без дополнительных запросов к Telegram.

В адаптере сохранены методы отправки фото, inline-клавиатур, редактирования сообщений и подтверждения callback. Текущие use case их не вызывают.

## Документы и диаграммы

- [Спецификация конвертации](docs/specs/01-currency-exchange.md), включая комментарий о согласованном поведении в группах.
- [Диаграмма пользовательских сценариев](docs/use-cases/01-currency-exchange.puml).
- [Контекст C4](docs/c4-architecture/context.puml).
- [Контейнеры C4](docs/c4-architecture/container.puml).
- [Компоненты C4](docs/c4-architecture/component.puml).
- [Окружение разработки C4](docs/c4-architecture/development.puml).

C4-диаграммы описывают прежнюю версию с дополнительными командами и состоянием диалогов; текущая реализация описана в этом README.
