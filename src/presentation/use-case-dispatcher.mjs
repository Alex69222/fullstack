import { telegramAdapter } from '../adapters/telegram-adapter.mjs';
import { startUseCase } from '../application/use-cases/start-use-case.mjs';
import { requestWeatherUseCase } from '../application/use-cases/request-weather-use-case.mjs';
import { convertCurrencyUseCase } from '../application/use-cases/convert-currency-use-case.mjs';
import { scenarios } from '../application/scenarios.mjs';
import { userScenarioRepository } from '../adapters/database/user-scenario-repository.mjs';
import { getCurrencyCode } from './currency-presenter.mjs';

export const useCaseDispatcher = async (body) => {
  const chatId = body?.message?.chat?.id;
  const text = body?.message?.text;
  const location = body?.message?.location;
  const username = body?.message?.from?.first_name;

  const requestedScenario = Object.values(scenarios).find(
    (scenario) => text === `/${scenario}`,
  );

  const scenario = requestedScenario ?? await userScenarioRepository.getScenario(chatId);
  const isStart = requestedScenario !== undefined;

  switch (scenario) {
    case scenarios.start:
      startUseCase(chatId, username);
      return;

    case scenarios.weather:
      requestWeatherUseCase(chatId, location);
      return;

    case scenarios.convert: {
      const currencyCode = getCurrencyCode(text);
      const amount = !isNaN(Number(text)) ? Number(text) : undefined;

      convertCurrencyUseCase(chatId, currencyCode || amount, isStart);
      return;
    }

    default:
      telegramAdapter.sendMessage(chatId, `echo: ${text}`);
  }
};
