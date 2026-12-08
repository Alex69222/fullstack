# Telegram-бот

Бот в Telegram: [@bussines_assistent_bot](https://t.me/bussines_assistent_bot).

Бот на Node.js и Hono: приветствует пользователя, конвертирует валюты по курсу Frankfurter API, показывает текущую погоду через WeatherAPI.com, присылает случайные шутки через JokeAPI, фото собак через Dog CEO API и случайные факты через Useless Facts API. Каждый сценарий выполняется одной командой, без кнопок и пошагового диалога.

Production развёрнут на Render.com как Web Service `bot-assistant`; инфраструктура описана в [render.yaml](render.yaml). Для локальной разработки используется Node.js с публичным туннелем Cloudflare Tunnel.

## Команды

| Команда | Действие |
| --- | --- |
| `/start` | Приветствие с именем пользователя или без него и примеры конвертации, погоды, шуток, фото собак и фактов |
| `/convert <сумма> <из валюты> <в валюту>` | Пересчёт суммы с выводом результата, курса и даты курса |
| `/weather <город>` | Текущая погода в городе, название которого может состоять из нескольких слов |
| `/joke [категория]` | Случайная шутка на английском из любой или указанной категории в безопасном режиме сервиса |
| `/dog` | Одно случайное фото собаки без подписи; любой текст после команды игнорируется |
| `/fact` | Текст случайного факта; любой текст после команды игнорируется |

Примеры:

```text
/start
/convert 100 USD EUR
/convert 12,5 EUR RUB
/weather Минск
/weather New York
/joke
/joke programming
/dog
/fact
```

Команды находятся в [commands.mjs](src/application/commands.mjs). Регистр команды, валют и категории шутки не важен; лишние пробелы не влияют на обработку. Форматы, описания и примеры для справки находятся в `commandHelp` в [command-help.mjs](src/presentation/utils/command-help.mjs). `/start` в справке повторно не перечисляется.

В личном чате обычный текст, неизвестная команда или сообщение без текста получают ответ «Рад буду помочь, выбери команду:» с форматами и примерами `/convert`, `/weather`, `/joke`, `/dog` и `/fact`.

В группах и супергруппах бот реагирует только на обращения с собственным `@username` (имя бота) в первом слове:

```text
/convert@MyBot 100 USD EUR
/start@MyBot
/weather@MyBot Нижний Новгород
/joke@MyBot programming
/dog@MyBot
/fact@MyBot
```

`MyBot` нужно заменить на `username` (имя бота). Сообщения без адресата и обращения к другим ботам игнорируются. Неизвестная команда с нашим суффиксом получает справку.

## Локальный запуск

Нужны Node.js 24, pnpm и отдельно установленный `cloudflared` для публичного туннеля. Версия pnpm закреплена в `package.json`.

1. Установить зависимости из корня репозитория:

   ```sh
   pnpm install --frozen-lockfile
   ```

2. Скопировать [.env.example](.env.example) в `.env` из корня репозитория:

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
5. В другом терминале из корня репозитория запустить сервер:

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

В Production Telegram отправляет `POST /telegram/webhook` на публичный HTTPS-адрес Render, а платформа передаёт запрос серверу на `PORT`. Исходящие обращения к Telegram Bot API, Frankfurter, WeatherAPI.com, JokeAPI, Dog CEO API и Useless Facts API выполняет приложение. Получение `botInfo` и регистрация webhook происходят при каждом запуске процесса, как и локально.

Путь деплоя показан стрелками 1–3 в [deployment.puml](docs/c4-architecture/deployment.puml):

1. Разработчик отправляет коммит в GitHub через `git push` в ветку, привязанную к сервису Render.
2. Render получает код этой ветки и выполняет `pnpm install --frozen-lockfile` по `buildCommand` из `render.yaml`.
3. После успешной установки Render запускает `pnpm exec node --env-file=/etc/secrets/.env src/index.mjs` по `startCommand`. Приложение получает информацию о боте, запускает сервер и регистрирует webhook на адресе Render.

При включённом автодеплое push в привязанную ветку запускает этот процесс автоматически. Ветку и режим автодеплоя задают в настройках Blueprint и сервиса Render; в `render.yaml` они явно не указаны. [Документация деплоя Render](https://render.com/docs/deploys).

## Структура проекта

Активные модули приложения относительно корня репозитория:

```text
./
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
      03-joke.md
      04-dog.md
      05-fact.md
    use-cases/
      01-currency-exchange.puml
      02-weather.puml
      03-joke.puml
      04-dog.puml
      05-fact.puml
      start-use-case.puml
      default-use-case.puml
    c4-architecture/
      deployment.puml
  src/
    index.mjs
    config.mjs
    presentation/
      telegram-controller.mjs
      health-controller.mjs
      use-case-dispatcher.mjs
      utils/
        bot-messages-presenter.mjs
        command-help.mjs
        convert-currency-presenter.mjs
        start-presenter.mjs
        weather-presenter.mjs
        weather-message-presenter.mjs
        joke-presenter.mjs
        dog-presenter.mjs
        fact-presenter.mjs
    application/
      commands.mjs
      use-cases/
        convert-currency-use-case.mjs
        start-use-case.mjs
        weather-use-case.mjs
        joke-use-case.mjs
        dog-use-case.mjs
        fact-use-case.mjs
    adapters/
      telegram-adapter.mjs
      frankfurter-api-client.mjs
      weather-api-client.mjs
      joke-api-client.mjs
      dog-api-client.mjs
      useless-facts-api-client.mjs
```

## Архитектура

Приложение разделено на Presentation, Application и Adapters. Используются ES-модули `.mjs` и объекты use case с методами.

| Часть | Ответственность |
| --- | --- |
| Presentation | Приём Telegram Update, выбор обработчика, проверка адресата в группах, выделение параметров команд, формирование текстов, HTTP-маршрут проверки состояния |
| Application | Проверка и приведение параметров команд к нужному формату, запрос курса, погоды, шутки, фото или факта, получение категорий при необходимости, расчёт конвертации и отправка ответа |
| Adapters | Исходящие HTTP-запросы, хранение информации о боте и категорий шуток в памяти |
| `index.mjs` | Сборка приложения, получение информации о боте, запуск сервера и регистрация webhook |
| `config.mjs` | Экспорт объекта `config` со значениями из окружения и портом по умолчанию `3005` |

Application импортирует презентеры из Presentation и отправляет ответы через `telegramAdapter`. Диспетчер также использует Telegram-адаптер для чтения `botInfo` и отправки справки.

Согласованное разделение для `/convert`, `/weather` и `/joke`: Presentation выделяет параметры из текста команды и передаёт их объектом в `execute` соответствующего use case. В Application метод `execute` сначала вызывает `isValid` и при неуспешной проверке завершает выполнение. Проверка и приведение значений к нужному формату остаются внутри use case; конвертация использует подготовленный результат `isValid` без повторного преобразования.

## Presentation

### Telegram-контроллер

[telegram-controller.mjs](src/presentation/telegram-controller.mjs) экспортирует `telegramController` — экземпляр Hono с маршрутом `POST /webhook`.

`index.mjs` подключает его через `app.route('/telegram', telegramController)`. Итоговый адрес — `POST /telegram/webhook`. Общий обработчик `notFound` находится в основном приложении.

Контроллер сравнивает `X-Telegram-Bot-Api-Secret-Token` с `config.TELEGRAM_WEBHOOK_SECRET` через `timingSafeEqual`. Неверный секрет получает HTTP 403. После чтения JSON контроллер запускает `useCaseDispatcher(body)` без ожидания завершения и возвращает `{ ok: true }`. Отклонение Promise диспетчера перехватывается через `.catch` и выводится в консоль.

### Health-контроллер

[health-controller.mjs](src/presentation/health-controller.mjs) экспортирует `healthController` — экземпляр Hono с маршрутом `GET /`.

`index.mjs` подключает его через `app.route('/health', healthController)`. Итоговый адрес — `GET /health`; ответ — HTTP 200 и JSON `{ "status": "ok" }`.

### Диспетчер

[use-case-dispatcher.mjs](src/presentation/use-case-dispatcher.mjs) использует одну `Map` — `useCaseSelector`. Она связывает `/start`, `/convert`, `/weather`, `/joke`, `/dog` и `/fact` с функциями вызова соответствующих use case.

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
| `/joke` | `jokeUseCase.execute({ chatId, categoryText })` |
| `/dog` | `dogUseCase.execute({ chatId })` |
| `/fact` | `factUseCase.execute({ chatId })` |

Для `/convert` обработчик выделяет три слова после команды: сумму, исходную и целевую валюты. Для `/weather` берёт весь текст после команды, объединяя слова названия города одиночными пробелами. Для `/start` выделяет `chatId` и имя пользователя и передаёт их в use case как `{ chatId, userFirstName }`.

Для `/joke` весь текст после команды передаётся как `categoryText`, со словами, соединёнными одиночными пробелами. Это сохраняет лишние слова для проверки в use case.

Для `/dog` передаётся только `chatId`. Любой текст после команды игнорируется, например `/dog пришли мне фото пожалуйста` обрабатывается как `/dog`.

Для `/fact` также передаётся только `chatId`; любой текст после команды игнорируется.

### Презентеры

| Модуль | Назначение |
| --- | --- |
| `startPresenter` | Приветствие с именем или без него и примеры конвертации, погоды, шуток, фото собак и фактов |
| `botMessagesPresenter` | Ответ по умолчанию со списком доступных действий |
| `commandHelp`, `formatCommandHelp` | Форматы, описания, примеры `/convert`, `/weather`, `/joke`, `/dog` и `/fact`, сборка текста справки |
| `convertCurrencyPresenter` | Ошибки ввода, неизвестная валюта, недоступность сервиса, результаты для одинаковых и разных валют |
| `weatherPresenter` | Текущая погода, подсказки для отсутствующего и ненайденного города, недоступность сервиса |
| `weatherMessagePresenter` | Соответствие кодов WeatherAPI погодным эмодзи |
| `jokePresenter` | Текст шутки, ошибки ввода и сервиса, ответ об отсутствии шуток в категории с доступным списком категорий |
| `dogPresenter` | Отдельные сообщения об ошибке сервиса фото и ошибке отправки фото в Telegram |
| `factPresenter` | Текст случайного факта или сообщение об ошибке сервиса |

Текущие сценарии не передают `keyboard` в `telegramAdapter.sendMessage`, поэтому адаптер удаляет прежнюю обычную клавиатуру.

## Application

### Приветствие

`startUseCase.execute({ chatId, userFirstName })` вызывает `startPresenter.start(userFirstName, Object.values(commands))` и отправляет результат через Telegram-адаптер. Параметры из Telegram Update выделяет диспетчер.

Пример:

```text
👋 Привет, Аня! Я умею конвертировать валюты, показывать погоду, шутить, присылать фото собак и случайные факты.
Попробуй, например:
/convert 100 USD EUR
/weather Минск
/joke programming
/dog
/fact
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
| Ошибка сервиса погоды | `⚠️ Погодный сервис временно недоступен. Попробуйте позже.` |

### Шутки

`jokeUseCase.execute({ chatId, categoryText })`:

1. Вызывает `isValid`: пробельный символ в `categoryText` означает лишние слова. В этом случае отправляется `invalidRequest()` с форматом и примером; обращений к API нет.
2. Запрашивает шутку через `jokeApiClient.getJoke(categoryText || undefined)`. Без категории адаптер использует `Any`.
3. При `reason: 'categoryNotFound'` и указанной категории проверяет длину `jokeApiClient.categories`. Если список пуст, вызывает `getCategories()`. Передаёт непустой список в `jokePresenter.categoryNotFound`; при пустом списке отправляет ответ с подсказкой формата без категорий.
4. При остальных ошибках отправляет `serviceUnavailable()`.
5. При успехе передаёт ответ сервиса в `jokePresenter.joke` и отправляет полученный текст.

Шутки показываются на английском без перевода. Для `single` выводится текст `joke`, для `twopart` — `setup`, пустая строка и `delivery`. Презентер добавляет эмодзи перед шуткой.

Категории загружаются при отсутствии шуток в указанной категории. Полученный непустой список используется из памяти до перезапуска процесса. Если загрузка завершилась ошибкой или список пуст, ответ пользователю отправляется без списка; следующая такая ситуация вызывает новую попытку загрузки. В приветствии, справке и успешных ответах список категорий не показывается.

| Ситуация | Ответ |
| --- | --- |
| Лишние слова после категории | `🤔 Не понял запрос.` + формат и пример |
| Неизвестная категория или в ней нет подходящих шуток | `❌ Не нашёл шуток в категории «foo».` + формат и пример; при наличии списка добавляется `Доступные категории: …` |
| Ошибка сервиса шуток | `⚠️ Сервис шуток сейчас недоступен, попробуй позже.` |

### Фото собаки

`dogUseCase.execute({ chatId })`:

1. Получает URL случайного фото через `dogApiClient.getRandomImage()`.
2. При ошибке сервиса отправляет текст `dogPresenter.serviceUnavailable()` и завершает выполнение.
3. Отправляет фото в тот же чат через `telegramAdapter.sendPhoto(chatId, photoUrl)`, без подписи.
4. При ошибке отправки фото отправляет текст `dogPresenter.photoSendFailed()`.

Каждый вызов `/dog` заново запрашивает случайное фото. Повторы изображений возможны.

| Ситуация | Ответ |
| --- | --- |
| Ошибка сервиса фото | `⚠️ Сервис с фото собак сейчас недоступен, попробуй позже.` |
| Ошибка отправки фото в Telegram | `⚠️ Не получилось отправить фото, попробуй ещё раз.` |

### Случайный факт

`factUseCase.execute({ chatId })` получает текст через `uselessFactsApiClient.getRandomFact()`, передаёт его в `factPresenter.fact(text)` и отправляет результат в тот же чат через `telegramAdapter.sendMessage(chatId, text)`.

При ошибке получения факта отправляется сообщение `factPresenter.serviceUnavailable()`: «⚠️ Сервис фактов временно недоступен. Попробуйте позже.». Каждый вызов `/fact` заново запрашивает случайный факт.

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

### JokeAPI

[joke-api-client.mjs](src/adapters/joke-api-client.mjs) обращается к `https://v2.jokeapi.dev` без авторизации и новых переменных окружения.

- `getJoke(category = 'Any')` выполняет `GET /joke/<категория>?safe-mode`. Категория кодируется через `encodeURIComponent`. Перед возвратом JSON проверяется истинность используемых полей: для `single` — `joke`, для `twopart` — `setup` и `delivery`; остальные значения `type` отклоняются. Типы значений этих полей не проверяются. Формат полей описан в [документации JokeAPI](https://jokeapi.dev/#joke-type).
- При ошибочном HTTP-ответе, `body.error` или неожиданной структуре шутки выбрасывается `body`. В `catch` код `106` преобразуется в `{ error: true, reason: 'categoryNotFound' }`; остальные ошибки запроса, чтения JSON и структуры ответа — в `{ error: true, reason: 'serviceUnavailable' }`.
- `getCategories()` выполняет `GET /categories`, проверяет, что `body.categories` — массив, сохраняет его в `categories` и возвращает. Типы элементов массива не проверяются. Ошибки обрабатываются через `catch` и возвращаются с `reason: 'serviceUnavailable'`; сохранённый список при ошибке не меняется.
- `categories` изначально равен `[]`. Решение о загрузке и показе списка принимает use case по его длине. Тексты ответов находятся в `jokePresenter`.

### Dog CEO API

[dog-api-client.mjs](src/adapters/dog-api-client.mjs) выполняет `GET https://dog.ceo/api/breeds/image/random` без авторизации и новых переменных окружения.

`getRandomImage()` проверяет HTTP-статус и `status === 'success'`. При успехе возвращает URL из `message` по контракту Dog CEO. Ошибки сети, HTTP, API и чтения JSON преобразуются в `{ error: true, reason: 'serviceUnavailable' }`.

### Useless Facts API

[useless-facts-api-client.mjs](src/adapters/useless-facts-api-client.mjs) выполняет `GET https://uselessfacts.jsph.pl/api/v2/facts/random`.

`getRandomFact()` читает JSON в `body` и при успешном HTTP-статусе возвращает `body.text` по контракту API. При неуспешном HTTP-статусе выполняется `throw body`. Ошибки сети, HTTP и чтения JSON преобразуются в едином `catch` в `{ error: true, reason: 'serviceUnavailable' }`.

### Telegram-адаптер

[telegram-adapter.mjs](src/adapters/telegram-adapter.mjs) формирует URL Telegram Bot API из `config.TELEGRAM_BOT_TOKEN`. В текущих сценариях используются:

| Метод или поле | Назначение |
| --- | --- |
| `botInfo` | Информация о боте в памяти текущего процесса |
| `getBotInfo()` | Вызывает `getMe`, при успешном HTTP-ответе и `body.ok` записывает `body.result` в `botInfo`; возвращает JSON ответа |
| `setWebhook(url)` | Регистрирует webhook с секретом из `config.TELEGRAM_WEBHOOK_SECRET` |
| `sendMessage(chatId, text, keyboard)` | В текущих сценариях вызывается без `keyboard`, отправляет текст и удаляет прежнюю обычную клавиатуру |
| `sendPhoto(chatId, photoUrl)` | Передаёт только `chat_id` и URL фото, без подписи и клавиатуры; при успешных HTTP-статусе и `body.ok === true` возвращает JSON ответа, при ошибке — `{ error: true, reason: 'photoSendFailed' }` |

`getBotInfo()` вызывается один раз при запуске процесса до запуска сервера и регистрации webhook. Диспетчер использует сохранённый `username` (имя бота) для проверки адресата в группах.

## Документы и диаграммы

- [Спецификация конвертации](docs/specs/01-currency-exchange.md), включая комментарий о согласованном поведении в группах.
- [Диаграмма конвертации](docs/use-cases/01-currency-exchange.puml).
- [Спецификация погоды](docs/specs/02-weather.md).
- [Диаграмма погоды](docs/use-cases/02-weather.puml).
- [Спецификация шуток](docs/specs/03-joke.md).
- [Диаграмма шуток](docs/use-cases/03-joke.puml).
- [Спецификация фото собаки](docs/specs/04-dog.md).
- [Диаграмма фото собаки](docs/use-cases/04-dog.puml).
- [Спецификация случайного факта](docs/specs/05-fact.md).
- [Диаграмма случайного факта](docs/use-cases/05-fact.puml).
- [Диаграмма приветствия](docs/use-cases/start-use-case.puml).
- [Диаграмма ответа по умолчанию](docs/use-cases/default-use-case.puml).
- [Компоненты сценария шуток](docs/c4-architecture/use-cases/joke-use-case-component.puml).
- [Компоненты сценария фото собаки](docs/c4-architecture/use-cases/dog-use-case-component.puml).
- [Компоненты сценария случайного факта](docs/c4-architecture/use-cases/fact-use-case-component.puml).
- [Контекст C4](docs/c4-architecture/context.puml).
- [Контейнеры C4](docs/c4-architecture/container.puml).
- [Компоненты C4](docs/c4-architecture/component.puml).
- [Развёртывание C4: Development и Production](docs/c4-architecture/deployment.puml).

C4-диаграммы показывают текущие шесть use case и используемые интеграции с Telegram, Frankfurter, WeatherAPI.com, JokeAPI, Dog CEO API и Useless Facts API. Контекст, контейнеры и компоненты описывают логическую структуру системы; размещение на инфраструктуре показано в `deployment.puml`.

В `deployment.puml` находится один блок `@startuml deployment`: Development и Production видны вместе на одном изображении. Окружения выделены отдельными границами: локальный Node.js с Cloudflare Tunnel и Web Service на Render.com. Стрелки 1–3 показывают процесс деплоя из GitHub, остальные — HTTP-взаимодействия запущенного приложения. Это обзор двух окружений; стандартная [C4 Deployment diagram](https://c4model.com/diagrams/deployment) обычно описывает одно окружение. Имя `deployment.puml` отражает тип представления.

## Ручная проверка

Сценарии составлены по диаграммам в [docs/use-cases](docs/use-cases/). По умолчанию сообщения отправляются в личный чат. В групповых командах `<бот>` нужно заменить на `bussines_assistent_bot`; групповые сценарии проверяются в группе и супергруппе.

Справка — сообщение «Рад буду помочь, выбери команду:» с командами `/convert`, `/weather`, `/joke`, `/dog` и `/fact`, их форматами и описаниями. Для команд с примерами добавляется строка «Например».

Ручная проверка завершена: все 53 сценария пройдены. Пример выполнения команд показан на [скриншоте диалога](screenshots/joke-and-dog-demo.png). Курсы, даты, погода, шутки, факты и фотографии зависят от ответов сервисов.

| № | Сообщение | Условия | Ожидаемый ответ | Статус |
| --- | --- | --- | --- | --- |
| 1 | `/start` | В обновлении есть имя пользователя | «👋 Привет, &lt;имя&gt;!», описание возможностей и примеры `/convert`, `/weather`, `/joke`, `/dog`, `/fact` | Пройдено |
| 2 | `/start` | В обновлении нет имени пользователя | «👋 Привет!», описание возможностей и те же примеры команд | Пройдено |
| 3 | `/convert 100 USD EUR` | Сервис курсов доступен | Результат пересчёта, курс и дата курса | Пройдено |
| 4 | `/convert 12.5 EUR USD` | Дробная сумма с точкой | Пересчёт суммы 12.5, курс и дата курса | Пройдено |
| 5 | `/convert 12,5 EUR USD` | Дробная сумма с запятой | Пересчёт суммы 12.5, курс и дата курса | Пройдено |
| 6 | `/convert 100 USD USD` | Одинаковые валюты | `100 USD = 100 USD`, курс 1 и дата курса | Пройдено |
| 7 | `/convert 1000000 USD EUR` | Сервис курсов доступен | Результат с запятыми между разрядами и не более чем четырьмя дробными знаками, курс и дата | Пройдено |
| 8 | `/convert 1 BTC USD` | Валютная пара поддерживается сервисом | Результат пересчёта, курс и дата курса | Пройдено |
| 9 | `/convert` | Параметры отсутствуют | «🤔 Не понял запрос.» с форматом `/convert <сумма> <из валюты> <в валюту>` и примером | Пройдено |
| 10 | `/convert 100 USD` | Не указана целевая валюта | «🤔 Не понял запрос.» с форматом и примером | Пройдено |
| 11 | `/convert abc USD EUR` | Сумма не является числом | «🤔 Не понял запрос.» с форматом и примером | Пройдено |
| 12 | `/convert 0 USD EUR` | Нулевая сумма | «🤔 Не понял запрос.» с форматом и примером | Пройдено |
| 13 | `/convert -10 USD EUR` | Отрицательная сумма | «🤔 Не понял запрос.» с форматом и примером | Пройдено |
| 14 | `/convert 100 USD 123` | Код валюты содержит цифры | «🤔 Не понял запрос.» с форматом и примером | Пройдено |
| 15 | `/convert 100 XXX EUR` | Сервис не знает валюту XXX | «❌ Не знаю такую валюту (XXX).» с форматом и примером | Пройдено |
| 16 | `/convert 100 USD EUR` | Сервис курсов недоступен или ответил ошибкой | Сообщение о недоступности сервиса курсов | Пройдено |
| 17 | `/weather Минск` | Город найден | Город, страна, местные дата и время, описание погоды на русском, температура и ощущаемая температура в °C, ветер в км/ч и влажность | Пройдено |
| 18 | `/weather New York` | Название города на английском из нескольких слов | Погода для New York | Пройдено |
| 19 | `/weather Нижний Новгород` | Название города на русском из нескольких слов | Погода для Нижнего Новгорода | Пройдено |
| 20 | `/weather` | Город отсутствует | «🤔 Не указан город.» с форматом `/weather <город>` и примером | Пройдено |
| 21 | `/weather Nowhereville` | Город не найден сервисом | «❌ Не нашёл город «Nowhereville».» с форматом и примером | Пройдено |
| 22 | `/weather Минск` | Сервис погоды недоступен или ответил ошибкой | Сообщение о недоступности сервиса погоды | Пройдено |
| 23 | `/weather Минск`, затем `/start` | Запрос погоды завершился ошибкой сервиса | Сначала сообщение об ошибке погоды, затем обычное приветствие | Пройдено |
| 24 | `/joke` | Получена шутка из двух частей | Случайная шутка на английском: завязка, пустая строка и развязка | Пройдено |
| 25 | `/joke programming` | Сервис шуток доступен | Шутка категории Programming на английском | Пройдено |
| 26 | `/joke` | Получена шутка из одной части | Текст шутки на английском | Пройдено |
| 27 | `/joke programming please` | Лишние слова после категории | «🤔 Не понял запрос.» с форматом `/joke` или `/joke <категория>` и примером | Пройдено |
| 28 | `/joke foo` | Категория неизвестна или в ней нет безопасных шуток; список категорий доступен | «❌ Не нашёл шуток в категории «foo».», формат, пример и строка «Доступные категории: …» | Пройдено |
| 29 | `/joke foo` | Категория неизвестна или в ней нет безопасных шуток; получить список категорий не удалось | Сообщение об отсутствии шуток в категории, формат и пример | Пройдено |
| 30 | `/joke` | Сервис недоступен, ответил ошибкой или вернул неожиданный формат | «⚠️ Сервис шуток сейчас недоступен, попробуй позже.» | Пройдено |
| 31 | `/dog` | Сервисы доступны | Одно фото собаки в том же чате | Пройдено |
| 32 | `/dog пришли мне фото пожалуйста` | После команды произвольный текст | Одно фото собаки; текст после команды игнорируется | Пройдено |
| 33 | Отправить `/dog`, затем отдельным сообщением ещё один `/dog` | Сервисы доступны | На каждое сообщение приходит одно случайное фото собаки | Пройдено |
| 34 | `/dog` | Сервис фото недоступен или ответил ошибкой | «⚠️ Сервис с фото собак сейчас недоступен, попробуй позже.» | Пройдено |
| 35 | `/dog` | Фото получено, но Telegram не смог его отправить | «⚠️ Не получилось отправить фото, попробуй ещё раз.» | Пройдено |
| 36 | `/fact` | Сервис фактов доступен | Текст случайного факта в том же чате | Пройдено |
| 37 | `/fact пришли мне любой факт пожалуйста` | После команды произвольный текст | Текст случайного факта; текст после команды игнорируется | Пройдено |
| 38 | Отправить `/fact`, затем отдельным сообщением ещё один `/fact` | Сервис фактов доступен | На каждое сообщение приходит текст случайного факта | Пройдено |
| 39 | `/fact` | Сервис фактов недоступен или ответил ошибкой | «⚠️ Сервис фактов временно недоступен. Попробуйте позже.» | Пройдено |
| 40 | `привет` | Личный чат | Справка | Пройдено |
| 41 | `/foo` | Неизвестная команда в личном чате | Справка | Пройдено |
| 42 | Стикер или фото | Сообщение без текста в личном чате | Справка | Пройдено |
| 43 | Редактирование ранее отправленного сообщения | Обновление не содержит нового `message` | Ответ не отправляется | Пройдено |
| 44 | `/Start@<бот>` | Группа или супергруппа, собственный адресат | Приветствие | Пройдено |
| 45 | `/Convert@<бот> 12,5 eur usd` | Группа или супергруппа, собственный адресат | Пересчёт суммы 12.5 из EUR в USD, курс и дата | Пройдено |
| 46 | `/Weather@<бот> Нижний Новгород` | Группа или супергруппа, собственный адресат | Погода для Нижнего Новгорода | Пройдено |
| 47 | `/Joke@<бот> PROGRAMMING` | Группа или супергруппа, собственный адресат | Шутка категории Programming | Пройдено |
| 48 | `/Dog@<бот>` | Группа или супергруппа, собственный адресат | Фото собаки | Пройдено |
| 49 | `/Fact@<бот>` | Группа или супергруппа, собственный адресат | Текст случайного факта | Пройдено |
| 50 | Каждая из `/start`, `/convert 100 USD EUR`, `/weather Минск`, `/joke`, `/dog`, `/fact` | Группа или супергруппа, суффикс адресата отсутствует | Ответ не отправляется | Пройдено |
| 51 | Те же команды с `@OtherBot` | Группа или супергруппа, обращение к другому боту | Ответ не отправляется | Пройдено |
| 52 | `/foo@<бот>` | Группа или супергруппа, неизвестная команда с собственным адресатом | Справка | Пройдено |
| 53 | `/StArT`, `/Convert   100 usd eur`, `/Weather   Минск`, `/Joke   PROGRAMMING`, `/DoG   любой текст`, `/FaCt   любой текст` | Проверяется каждый вариант регистра команды и лишних пробелов | Соответствующее приветствие, пересчёт, погода, шутка, фото или факт | Пройдено |

## Пример работы

`/joke` присылает случайную шутку, `/joke programming` — шутку о программировании, `/dog` — фото собаки.

![Пример диалога с командами /joke, /joke programming и /dog](screenshots/joke-and-dog-demo.png)
