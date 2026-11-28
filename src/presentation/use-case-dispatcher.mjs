import { telegramAdapter } from '../adapters/telegram-adapter.mjs';
import { startUseCase } from '../application/use-cases/start-use-case.mjs';
import {
  requestWeatherUseCase,
  requestWeatherLocation,
} from '../application/use-cases/request-weather-use-case.mjs';
import { convertCurrencyUseCase } from '../application/use-cases/convert-currency-use-case.mjs';
import { jokeUseCase } from '../application/use-cases/joke-use-case.mjs';
import { commands } from '../application/commands.mjs';
import { userScenarioRepository } from '../adapters/database/user-scenario-repository.mjs';
import { getCurrencyCode } from './utils/currency-presenter.mjs';
import { botMessagesPresenter } from './utils/bot-messages-presenter.mjs';
import { weatherPresenter } from './utils/weather-presenter.mjs';
import { jokePresenter } from './utils/joke-presenter.mjs';

const useCaseHandlers = new Map([
  [
    commands.start,
    ({ chatId, username }) => startUseCase(chatId, username),
  ],
  [
    commands.weather,
    ({ chatId, location }, initialCall) => requestWeatherUseCase(chatId, location, initialCall),
  ],
  [
    commands.convert,
    ({ chatId, text }, initialCall) =>
      convertCurrencyUseCase(chatId, getCurrencyCode(text) ?? text, initialCall),
  ],
  [
    commands.joke,
    ({ chatId, text }, initialCall) => jokeUseCase.handle(chatId, text, initialCall),
  ],
]);

const messageHandlers = new Map(
  [...useCaseHandlers].map(([command, handler]) => [
    `/${command}`,
    { handler: (message) => handler(message, true) },
  ]),
);

messageHandlers.set(
  weatherPresenter.changeLocationButton(),
  { handler: ({ chatId }) => requestWeatherLocation(chatId) },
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

export const useCaseDispatcher = async (body) => {
  const chatId = body?.message?.chat?.id;
  const text = body?.message?.text;
  const location = body?.message?.location;
  const username = body?.message?.from?.first_name;
  const message = { chatId, text, location, username };

  const state = await userScenarioRepository.getScenario(chatId);
  const action = messageHandlers.get(text);

  if (
    action &&
    (action.requiredScenario === undefined || action.requiredScenario === state?.scenario)
  ) {
    await action.handler(message);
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
