# Telegram-бот

Бот на Node.js и Hono: приветствует пользователя, конвертирует валюты по курсу Frankfurter API и показывает текущую погоду в городе через WeatherAPI.com. Каждый сценарий выполняется одной командой, без кнопок и пошагового диалога.

Production развёрнут на Render.com как Web Service `bot-assistant`; инфраструктура описана в [render.yaml](render.yaml). Для локальной разработки используется Node.js с публичным туннелем Cloudflare Tunnel.

## Команды

| Команда | Действие |
| --- | --- |
| `/start` | Приветствие с именем пользователя или без него, форматы и примеры конвертации и погоды |
| `/convert <сумма> <из валюты> <в валюту>` | Пересчёт суммы с выводом результата, курса и даты курса |
| `/weather <город>` | Текущая погода в городе, название которого может состоять из нескольких слов |

Примеры:

```text
/start
/convert 100 USD EUR
/convert 12,5 EUR RUB
/weather Минск
/weather New York
```

Команды находятся в [commands.mjs](src/application/commands.mjs). Регистр команды и валют не важен; лишние пробелы не влияют на обработку. Форматы, описания и примеры для справки находятся в `commandHelp` в [command-help.mjs](src/presentation/utils/command-help.mjs). `/start` в справке повторно не перечисляется.

В личном чате обычный текст, неизвестная команда или сообщение без текста получают ответ «Рад буду помочь, выбери команду:» с форматами и примерами `/convert` и `/weather`.

В группах и супергруппах бот реагирует только на обращения с собственным `@username` (имя бота) в первом слове:

```text
/convert@MyBot 100 USD EUR
/start@MyBot
/weather@MyBot Нижний Новгород
```

`MyBot` нужно заменить на `username` (имя бота). Сообщения без адресата и обращения к другим ботам игнорируются. Неизвестная команда с нашим суффиксом получает справку.

## Локальный запуск

Нужны Node.js 24 с Corepack и отдельно установленный `cloudflared` для публичного туннеля. Версия pnpm закреплена в `package.json`.

1. Установить зависимости из папки `server`:

   ```sh
   corepack enable
   pnpm install --frozen-lockfile
   ```

2. Скопировать [.env.example](.env.example) в `.env` из папки `server`:

   ```sh
   cp .env.example .env
   ```

   Заполнить настройки:

   | Переменная | Значение |
   | --- | --- |
   | `APP_URL` | Публичный HTTPS-адрес туннеля |
   | `PORT` | Локальный порт сервера; при отсутствии или пустом значении используется `3005` |
   | `TELEGRAM_BOT_TOKEN` | Токен Telegram-бота |
   | `TELEGRAM_WEBHOOK_SECRET` | Секрет для регистрации и проверки webhook |
   | `WEATHER_API_KEY` | API-ключ WeatherAPI.com из [личного кабинета](https://www.weatherapi.com/my/) |

   `.env` исключён из Git; `.env.example` содержит только примеры и заглушки.

3. Запустить туннель:

   ```sh
   pnpm run tunnel
   ```

4. Записать полученный публичный HTTPS-адрес в `APP_URL`.
5. В другом терминале из папки `server` запустить сервер:

   ```sh
   pnpm start
   ```

`pnpm start` запускает `src/index.mjs`, загружает `.env` и `.env.local`, если они существуют, и включает `--watch`, `--inspect`, `--experimental-network-inspection`.

`pnpm run tunnel` также загружает `.env` и `.env.local` через Node.js, импортирует `config` и направляет `cloudflared` на `http://localhost:<config.PORT>`. Сервер и туннель используют общий порт; по умолчанию — `3005`.

[config.mjs](src/config.mjs) экспортирует объект `config` с ключами `APP_URL`, `PORT`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET` и `WEATHER_API_KEY`. Значения читаются из `process.env` при импорте модуля; файлы окружения загружает Node.js. `PORT` преобразуется в число. Для остальных настроек значения по умолчанию не заданы. Приложение обращается к настройкам через `config.<ключ>`.

При пустых обязательных настройках `config.mjs` останавливает запуск с сообщением «Не заданы параметры конфигурации» и списком ключей.

При запуске приложение вызывает `telegramAdapter.getBotInfo()` и сохраняет успешный результат `getMe` в `telegramAdapter.botInfo`. Затем запускает сервер, формирует URL `/telegram/webhook` относительно `APP_URL` и регистрирует его через Telegram Bot API с `TELEGRAM_WEBHOOK_SECRET`. Туннель обслуживает входящие webhook, исходящие запросы к API выполняет Node.js.

## Production на Render.com

[render.yaml](render.yaml) задаёт Render Blueprint с одним Web Service `bot-assistant`, средой выполнения Node.js 24 и тарифом `free`. Версия pnpm закреплена в `package.json`, версии зависимостей — в `pnpm-lock.yaml`.

Render выполняет команды из Blueprint:

```sh
# Установка зависимостей
pnpm install --frozen-lockfile

# Запуск приложения
pnpm exec node --env-file=/etc/secrets/.env src/index.mjs
```

В настройках сервиса **Environment → Secret Files** размещён файл с именем `.env`. Render предоставляет его по пути `/etc/secrets/.env`; Node.js явно загружает его при запуске. Сам файл и значения секретов хранятся на платформе, отдельно от Git. [Документация Secret Files](https://render.com/docs/configure-environment-variables#secret-files).

| Настройка | Источник в Production |
| --- | --- |
| `TELEGRAM_BOT_TOKEN` | `/etc/secrets/.env` |
| `TELEGRAM_WEBHOOK_SECRET` | `/etc/secrets/.env` |
| `WEATHER_API_KEY` | `/etc/secrets/.env` |
| `APP_URL` | Ссылка на `RENDER_EXTERNAL_URL` сервиса в `render.yaml` |
| `PORT` | Переменная окружения Render; [по умолчанию `10000`](https://render.com/docs/environment-variables#port) |

`sync: false` у секретов в Blueprint обозначает ручной ввод значений при создании сервиса и не подключает Secret Files. В текущем запуске секреты читаются из `.env`. Если одноимённая переменная уже задана в окружении сервиса, Node.js использует её значение вместо значения из файла. [Документация Blueprint](https://render.com/docs/blueprint-spec#prompting-for-secret-values), [загрузка `.env` в Node.js](https://nodejs.org/api/cli.html#--env-filefile).

В Production Telegram отправляет `POST /telegram/webhook` на публичный HTTPS-адрес Render, а платформа передаёт запрос серверу на `PORT`. Исходящие обращения к Telegram Bot API, Frankfurter и WeatherAPI.com выполняет приложение. Получение `botInfo` и регистрация webhook происходят при каждом запуске процесса, как и локально.

Путь деплоя показан стрелками 1–3 в [deployment.puml](docs/c4-architecture/deployment.puml):

1. Разработчик отправляет коммит в GitHub через `git push` в ветку, привязанную к сервису Render.
2. Render получает код этой ветки и выполняет `pnpm install --frozen-lockfile` по `buildCommand` из `render.yaml`.
3. После успешной установки Render запускает `pnpm exec node --env-file=/etc/secrets/.env src/index.mjs` по `startCommand`. Приложение получает информацию о боте, запускает сервер и регистрирует webhook на адресе Render.

При включённом автодеплое push в привязанную ветку запускает этот процесс автоматически. Ветку и режим автодеплоя задают в настройках Blueprint и сервиса Render; в `render.yaml` они явно не указаны. [Документация деплоя Render](https://render.com/docs/deploys).

## Структура проекта

Активные модули приложения:

```text
server/
  .env.example
  README.md
  AGENTS.md
  .agents/skills/use-case-diagrams/SKILL.md
  package.json
  pnpm-lock.yaml
  render.yaml
  docs/
    specs/
      01-currency-exchange.md
      02-weather.md
    use-cases/
      01-currency-exchange.puml
      02-weather.puml
    c4-architecture/
      deployment.puml
  src/
    index.mjs
    config.mjs
    presentation/
      telegram-controller.mjs
      use-case-dispatcher.mjs
      utils/
        bot-messages-presenter.mjs
        command-help.mjs
        convert-currency-presenter.mjs
        start-presenter.mjs
        weather-presenter.mjs
        weather-message-presenter.mjs
    application/
      commands.mjs
      use-cases/
        convert-currency-use-case.mjs
        start-use-case.mjs
        weather-use-case.mjs
    adapters/
      telegram-adapter.mjs
      frankfurter-api-client.mjs
      weather-api-client.mjs
```

## Архитектура

Приложение разделено на Presentation, Application и Adapters. Используются ES-модули `.mjs` и объекты use case с методами.

| Часть | Ответственность |
| --- | --- |
| Presentation | Приём Telegram Update, выбор обработчика, проверка адресата в группах, выделение параметров команд, формирование текстов |
| Application | Проверка и приведение параметров команд к нужному формату, запрос курса или погоды, расчёт конвертации и отправка ответа |
| Adapters | Исходящие HTTP-запросы и хранение информации о боте |
| `index.mjs` | Сборка приложения, получение информации о боте, запуск сервера и регистрация webhook |
| `config.mjs` | Экспорт объекта `config` со значениями из окружения и портом по умолчанию `3005` |

Application импортирует презентеры из Presentation и отправляет ответы через `telegramAdapter`. Диспетчер также использует Telegram-адаптер для чтения `botInfo` и отправки справки.

Согласованное разделение для `/convert` и `/weather`: Presentation выделяет параметры из текста команды и передаёт их объектом в `execute` соответствующего use case. В Application метод `execute` сначала вызывает `isValid` и при неуспешной проверке завершает выполнение. Проверка и приведение значений к нужному формату остаются внутри use case; конвертация использует подготовленный результат `isValid` без повторного преобразования.

## Presentation

### Telegram-контроллер

[telegram-controller.mjs](src/presentation/telegram-controller.mjs) экспортирует `telegramController` — экземпляр Hono с маршрутом `POST /webhook`.

`index.mjs` подключает его через `app.route('/telegram', telegramController)`. Итоговый адрес — `POST /telegram/webhook`. Общий обработчик `notFound` находится в основном приложении.

Контроллер сравнивает `X-Telegram-Bot-Api-Secret-Token` с `config.TELEGRAM_WEBHOOK_SECRET` через `timingSafeEqual`. Неверный секрет получает HTTP 403. После чтения JSON контроллер запускает `useCaseDispatcher(body)` без ожидания завершения и возвращает `{ ok: true }`. Отклонение Promise диспетчера перехватывается через `.catch` и выводится в консоль.

### Диспетчер

[use-case-dispatcher.mjs](src/presentation/use-case-dispatcher.mjs) использует одну `Map` — `useCaseSelector`. Она связывает `/start`, `/convert` и `/weather` с функциями вызова соответствующих use case.

Порядок обработки:

1. Если в обновлении нет `body.message`, завершить обработку. Редактирования, публикации каналов и callback-обновления игнорируются.
2. Из первого слова текста выделить команду и необязательный суффикс `@username` (имя бота), привести их к нижнему регистру.
3. Для `group` и `supergroup` проверить суффикс по `telegramAdapter.botInfo.username` (имя бота). Без совпадающего адресата завершить обработку.
4. Найти обработчик в `useCaseSelector`, дождаться его выполнения через `await handler(body)` и завершить обработку.
5. Если обработчика нет, отправить справку через `botMessagesPresenter.availableCommands`.

Обработчики в `useCaseSelector` возвращают Promise вызова `execute` без собственного `async` / `await`:

| Команда | Вызов use case |
| --- | --- |
| `/start` | `startUseCase.execute({ chatId, userFirstName })` |
| `/convert` | `convertCurrencyUseCase.execute({ chatId, amountText, sourceCurrencyText, targetCurrencyText })` |
| `/weather` | `weatherUseCase.execute({ chatId, city })` |

Для `/convert` обработчик выделяет три слова после команды: сумму, исходную и целевую валюты. Для `/weather` берёт весь текст после команды, объединяя слова названия города одиночными пробелами. Для `/start` выделяет `chatId` и имя пользователя и передаёт их в use case как `{ chatId, userFirstName }`.

### Презентеры

| Модуль | Назначение |
| --- | --- |
| `startPresenter` | Приветствие с именем или без него и справка по конвертации и погоде |
| `botMessagesPresenter` | Ответ по умолчанию со списком доступных действий |
| `commandHelp`, `formatCommandHelp` | Форматы, описания, примеры `/convert` и `/weather`, сборка текста справки |
| `convertCurrencyPresenter` | Ошибки ввода, неизвестная валюта, недоступность сервиса, результаты для одинаковых и разных валют |
| `weatherPresenter` | Текущая погода, подсказки для отсутствующего и ненайденного города, недоступность сервиса |
| `weatherMessagePresenter` | Соответствие кодов WeatherAPI погодным эмодзи |

Текущие сценарии не передают `keyboard` в `telegramAdapter.sendMessage`, поэтому адаптер удаляет прежнюю обычную клавиатуру.

## Application

### Приветствие

`startUseCase.execute({ chatId, userFirstName })` вызывает `startPresenter.start(userFirstName, Object.values(commands))` и отправляет результат через Telegram-адаптер. Параметры из Telegram Update выделяет диспетчер.

Пример:

```text
👋 Привет, Аня! Вот что я умею:

/convert <сумма> <из валюты> <в валюту> — конвертация валют.
Например: /convert 100 USD EUR

/weather <город> — погода сейчас.
Например: /weather Минск
```

Если имя отсутствует, сообщение начинается с «👋 Привет!».

### Конвертация валют

`convertCurrencyUseCase.execute({ chatId, amountText, sourceCurrencyText, targetCurrencyText })`:

1. Вызывает `isValid` с полученным объектом параметров и сохраняет результат в `validatedParams`.
2. Внутри `isValid` заменяет запятую в сумме на точку, преобразует её через `Number`. Обе валюты приводит к верхнему регистру.
3. Внутри `isValid` проверяет, что сумма — конечное число больше нуля, а валюты — строки из латинских букв. При ошибке отправляет `invalidRequest()` с форматом и примером и возвращает `null`; `execute` завершает выполнение. При успехе `isValid` возвращает `{ amount, sourceCurrency, targetCurrency }`, которые `execute` использует без повторного преобразования.
4. Запрашивает курс через `frankfurterApiClient.getRate(sourceCurrency, targetCurrency)`.
5. При `rateData.error` и наличии `currency` отправляет `invalidCurrency(currency)`. При ошибке без валюты отправляет `serviceUnavailable()`.
6. Для одинаковых валют отправляет `sameCurrencyResult` с исходной суммой, курсом 1 и датой из ответа сервиса.
7. Для разных валют вычисляет `amount * rateData.rate` и отправляет `differentCurrencyResult` с результатом, курсом и датой.

Список поддерживаемых валют определяет Frankfurter. Локальная проверка контролирует только формат буквенного кода; например, `XXX` проходит её, но может быть отклонён сервисом.

Результат форматируется через `toLocaleString('en-US', { maximumFractionDigits: 4 })`: разделитель тысяч — запятая, дробной части — точка, не больше четырёх дробных знаков. Для одинаковых валют форматируется сумма с обеих сторон равенства. Для разных валют исходная сумма выводится без такого форматирования. Сам курс выводится из ответа сервиса без такого округления.

Примеры успешных ответов:

```text
100 USD = 89.318 EUR
Курс на 2026-11-10: 1 USD = 0.89318 EUR
```

```text
1,000,000 USD = 1,000,000 USD
Курс на 2026-11-10: 1 USD = 1 USD
```

Ошибки:

| Ситуация | Ответ |
| --- | --- |
| Неверная сумма, отсутствующая валюта или небуквенный код | `🤔 Не понял запрос.` + формат и пример |
| Неизвестная сервису валюта | `❌ Не знаю такую валюту (XXX).` + формат и пример |
| Ошибка сервиса курсов | `⚠️ Сервис курсов валют временно недоступен. Попробуйте позже.` |

### Погода

`weatherUseCase.execute({ chatId, city })`:

1. Вызывает `isValid({ chatId, city })` и сохраняет результат в переменную `isValid`.
2. Если город не указан, метод `isValid` отправляет `cityRequired()` с форматом и примером команды и возвращает `false`; `execute` завершает выполнение без обращения к сервису. При наличии города `isValid` возвращает `true`.
3. Запрашивает текущую погоду через `weatherApiClient.getForecast(city)`.
4. При `forecast.error` и наличии `city` отправляет `cityNotFound(city)`. При ошибке без города отправляет `serviceUnavailable()`.
5. При успехе передаёт ответ сервиса в `weatherPresenter.weather(forecast)` и отправляет полученный текст.

Презентер показывает город и страну, описание погоды, температуру и ощущаемую температуру в °C, ветер в км/ч и влажность. Дата и местное время выводятся отдельными строками из `location.localtime`. При `current.precip_mm > 0` добавляется количество осадков в мм с эмодзи снега или дождя по коду состояния.

`weatherMessagePresenter` содержит эмодзи для 60 кодов WeatherAPI. Описание берётся из `current.condition.text`; для ясной ночи по `current.is_day` используется 🌙.

Пример:

```text
📍 Краснодар, Россия

🌙 Ясно

🌡️ Температура: -8.4 °C
🧣 Ощущается как: -13 °C
💨 Ветер: 9 км/ч
💧 Влажность: 89%

📅 Дата: 2026-12-02
🕒 Местное время: 23:35
```

Ошибки:

| Ситуация | Ответ |
| --- | --- |
| Город не указан | `🤔 Не указан город.` + формат и пример |
| Город не найден | `❌ Не нашёл город «Nowhereville».` + формат и пример |
| Ошибка сервиса погоды | `Погодный сервис временно недоступен. Попробуйте позже.` |

## Adapters

### Frankfurter

[frankfurter-api-client.mjs](src/adapters/frankfurter-api-client.mjs) выполняет `GET https://api.frankfurter.dev/v2/rate/{fromCurrency}/{toCurrency}` без авторизации.

Успех возвращает JSON сервиса с полями `date`, `base`, `quote`, `rate`.

При HTTP 422 и сообщении `invalid currency: XXX` возвращается:

```js
{ error: true, reason: 'invalidCurrency', currency: 'XXX' }
```

Остальные ошибочные HTTP-ответы выбрасываются через `throw response`. Ошибки запроса и чтения JSON также попадают в `catch`: ошибка выводится в консоль, возвращается `{ error: true, reason: 'serviceUnavailable' }`.

### WeatherAPI.com

[weather-api-client.mjs](src/adapters/weather-api-client.mjs) выполняет `GET https://api.weatherapi.com/v1/current.json` с параметрами:

- `key` — значение `config.WEATHER_API_KEY`;
- `q` — название города из `getForecast(city)`;
- `lang=ru` — русский язык описания погоды.

При успехе возвращается JSON сервиса с объектами `location` и `current`. При HTTP 400 и `error.code === 1006` возвращается:

```js
{ error: true, reason: 'cityNotFound', city }
```

Остальные ошибочные HTTP-ответы, ошибки запроса и чтения JSON попадают в `catch`: ошибка выводится в консоль, возвращается `{ error: true, reason: 'serviceUnavailable' }`.

### Telegram-адаптер

[telegram-adapter.mjs](src/adapters/telegram-adapter.mjs) формирует URL Telegram Bot API из `config.TELEGRAM_BOT_TOKEN`. В текущих сценариях используются:

| Метод или поле | Назначение |
| --- | --- |
| `botInfo` | Информация о боте в памяти текущего процесса |
| `getBotInfo()` | Вызывает `getMe`, при успешном HTTP-ответе и `body.ok` записывает `body.result` в `botInfo`; возвращает JSON ответа |
| `setWebhook(url)` | Регистрирует webhook с секретом из `config.TELEGRAM_WEBHOOK_SECRET` |
| `sendMessage(chatId, text, keyboard)` | В текущих сценариях вызывается без `keyboard`, отправляет текст и удаляет прежнюю обычную клавиатуру |

`getBotInfo()` вызывается один раз при запуске процесса до запуска сервера и регистрации webhook. Диспетчер использует сохранённый `username` (имя бота) для проверки адресата в группах.

## Документы и диаграммы

- [Спецификация конвертации](docs/specs/01-currency-exchange.md), включая комментарий о согласованном поведении в группах.
- [Диаграмма конвертации](docs/use-cases/01-currency-exchange.puml).
- [Спецификация погоды](docs/specs/02-weather.md).
- [Диаграмма погоды](docs/use-cases/02-weather.puml).
- [Контекст C4](docs/c4-architecture/context.puml).
- [Контейнеры C4](docs/c4-architecture/container.puml).
- [Компоненты C4](docs/c4-architecture/component.puml).
- [Развёртывание C4: Development и Production](docs/c4-architecture/deployment.puml).

C4-диаграммы показывают текущие три use case и используемые интеграции с Telegram, Frankfurter и WeatherAPI.com. Контекст, контейнеры и компоненты описывают логическую структуру системы; размещение на инфраструктуре показано в `deployment.puml`.

В `deployment.puml` находится один блок `@startuml deployment`: Development и Production видны вместе на одном изображении. Окружения выделены отдельными границами: локальный Node.js с Cloudflare Tunnel и Web Service на Render.com. Стрелки 1–3 показывают процесс деплоя из GitHub, остальные — HTTP-взаимодействия запущенного приложения. Это обзор двух окружений; стандартная [C4 Deployment diagram](https://c4model.com/diagrams/deployment) обычно описывает одно окружение. Имя `deployment.puml` отражает тип представления.
