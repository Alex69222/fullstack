import { telegramAdapter } from '../adapters/telegram-adapter.mjs';
import { startUseCase } from '../application/use-cases/start-use-case.mjs';
import {
  requestWeatherUseCase,
  requestWeatherLocation,
} from '../application/use-cases/request-weather-use-case.mjs';
import { convertCurrencyUseCase } from '../application/use-cases/convert-currency-use-case.mjs';
import { jokeUseCase } from '../application/use-cases/joke-use-case.mjs';
import { scenarios } from '../application/scenarios.mjs';
import { userScenarioRepository } from '../adapters/database/user-scenario-repository.mjs';
import { getCurrencyCode } from './utils/currency-presenter.mjs';
import { botMessagesPresenter } from './utils/bot-messages-presenter.mjs';

const scenarioHandlers = new Map([
  [
    scenarios.start,
    ({ chatId, username }) => startUseCase(chatId, username),
  ],
  [
    scenarios.weather,
    ({ chatId, location }, initialCall) => requestWeatherUseCase(chatId, location, initialCall),
  ],
  [
    scenarios.convert,
    ({ chatId, text }, initialCall) =>
      convertCurrencyUseCase(chatId, getCurrencyCode(text) ?? text, initialCall),
  ],
  [
    scenarios.joke,
    ({ chatId, text }, initialCall) => jokeUseCase(chatId, text, initialCall),
  ],
]);

const commandHandlers = new Map(
  [...scenarioHandlers].map(([scenario, handler]) => [
    `/${scenario}`,
    (message) => handler(message, true),
  ]),
);

commandHandlers.set(
  botMessagesPresenter.changeLocationButton(),
  ({ chatId }) => requestWeatherLocation(chatId),
);

export const useCaseDispatcher = async (body) => {
  const chatId = body?.message?.chat?.id;
  const text = body?.message?.text;
  const location = body?.message?.location;
  const username = body?.message?.from?.first_name;
  const message = { chatId, text, location, username };

  const commandHandler = commandHandlers.get(text);

  if (commandHandler) {
    commandHandler(message);
    return;
  }

  const state = await userScenarioRepository.getScenario(chatId);
  const scenarioHandler = scenarioHandlers.get(state?.scenario);

  if (scenarioHandler) {
    scenarioHandler(message, false);
    return;
  }

  telegramAdapter.sendMessage(chatId, `echo: ${text}`);
};
