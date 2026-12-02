import { telegramAdapter } from '../adapters/telegram-adapter.mjs';
import { startUseCase } from '../application/use-cases/start-use-case.mjs';
import { requestWeatherUseCase } from '../application/use-cases/request-weather-use-case.mjs';
// import { convertCurrencyUseCase } from '../application/use-cases/convert-currency-use-case.mjs';
import { ConvertUseCurrencyDowngrade } from '../application/use-cases/convert-currency-use-case-downgrade.mjs';
import { jokeUseCase } from '../application/use-cases/joke-use-case.mjs';
import { factUseCase } from '../application/use-cases/fact-use-case.mjs';
import { showDogPictureUseCase } from '../application/use-cases/show-dog-picture-use-case.mjs';
import { commands } from '../application/commands.mjs';
import { userScenarioRepository } from '../adapters/database/user-scenario-repository.mjs';
// import { getCurrencyCode } from './utils/currency-presenter.mjs';
import { botMessagesPresenter } from './utils/bot-messages-presenter.mjs';
import { weatherPresenter } from './utils/weather-presenter.mjs';
import { jokePresenter } from './utils/joke-presenter.mjs';
import { factPresenter } from './utils/fact-presenter.mjs';
import { dogPresenter } from './utils/dog-presenter.mjs';

const useCaseHandlers = new Map([
  [
    commands.start,
    ({ chatId, username }) => startUseCase.start(chatId, username),
  ],
  [
    commands.weather,
    ({ chatId, location }, initialCall) => requestWeatherUseCase.handle(chatId, location, initialCall),
  ],
  [
    commands.convert,
    // ({ chatId, text }, initialCall) =>
    //   convertCurrencyUseCase.handle(chatId, getCurrencyCode(text) ?? text, initialCall),
    ({ chatId, text }) => ConvertUseCurrencyDowngrade.handle(chatId, text),
  ],
  [
    commands.joke,
    ({ chatId, text }, initialCall) => jokeUseCase.handle(chatId, text, initialCall),
  ],
  [
    commands.fact,
    ({ chatId }, initialCall) => factUseCase.handle(chatId, initialCall),
  ],
  [
    commands.dog,
    ({ chatId }) => showDogPictureUseCase.handle(chatId),
  ],
]);

const messageHandlers = new Map(
  [...useCaseHandlers].map(([command, handler]) => [
    command,
    { handler: (message) => handler(message, true) },
  ]),
);

for (const [name, command] of Object.entries(commands)) {
  messageHandlers.set(`/${name}`, messageHandlers.get(command));
}

messageHandlers.set(
  weatherPresenter.changeLocationButton(),
  { handler: ({ chatId }) => requestWeatherUseCase.requestLocation(chatId) },
);

messageHandlers.set(
  jokePresenter.randomJokeButton(),
  {
    requiredScenario: commands.joke,
    handler: ({ chatId }) => jokeUseCase.tellRandomJoke(chatId),
  },
);

messageHandlers.set(
  jokePresenter.selectJokeCategoryButton(),
  {
    requiredScenario: commands.joke,
    handler: ({ chatId }) => jokeUseCase.getCategories(chatId),
  },
);

messageHandlers.set(
  jokePresenter.anotherJokeByCategoryButton(),
  {
    requiredScenario: commands.joke,
    handler: ({ chatId }) => jokeUseCase.tellJokeByCategory(chatId),
  },
);

const callbackHandlers = new Map([
  [
    factPresenter.nextFactButton().callback_data,
    {
      handler: ({ chatId, messageId }) => factUseCase.tellRandomFact(chatId, messageId),
    },
  ],
  [
    dogPresenter.nextDogButton().callback_data,
    {
      handler: ({ chatId, messageId }) => showDogPictureUseCase.handle(chatId, messageId),
    },
  ],
]);

export const useCaseDispatcher = async (body) => {
  const callbackQuery = body?.callback_query;
  const chatId = body?.message?.chat?.id ?? callbackQuery?.message?.chat?.id;
  const text = body?.message?.text;
  const location = body?.message?.location;
  const username = body?.message?.from?.first_name;
  const messageId = callbackQuery?.message?.message_id;
  const message = { chatId, text, location, username, messageId };

  const state = await userScenarioRepository.getScenario(chatId);

  if (callbackQuery) {
    await telegramAdapter.answerCallbackQuery(callbackQuery.id);

    if (chatId === undefined || messageId === undefined) {
      return;
    }
  }

  const action = callbackQuery
    ? callbackHandlers.get(callbackQuery.data)
    : messageHandlers.get(text);

  if (
    action &&
    (action.requiredScenario === undefined || action.requiredScenario === state?.scenario)
  ) {
    await action.handler(message);
    return;
  }

  if (callbackQuery) {
    return;
  }

  const useCaseHandler = useCaseHandlers.get(state?.scenario);

  if (useCaseHandler) {
    useCaseHandler(message, false);
    return;
  }

  const { text: helpText, keyboard } = botMessagesPresenter.availableCommands(Object.values(commands));
  telegramAdapter.sendMessage(chatId, helpText, keyboard);
};
