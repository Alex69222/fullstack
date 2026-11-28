import { telegramAdapter } from '../adapters/telegram-adapter.mjs';
import { startUseCase } from '../application/use-cases/start-use-case.mjs';
import { requestWeatherUseCase } from '../application/use-cases/request-weather-use-case.mjs';
import { convertCurrencyUseCase } from '../application/use-cases/convert-currency-use-case.mjs';
import { scenarios } from '../application/scenarios.mjs';
import { userScenarioRepository } from '../adapters/database/user-scenario-repository.mjs';
import { getCurrencyCode } from './currency-presenter.mjs';
import { parseScenarioRequest } from './scenario-request-parser.mjs';

export const useCaseDispatcher = async (body) => {
  const chatId = body?.message?.chat?.id;
  const text = body?.message?.text;
  const location = body?.message?.location;
  const username = body?.message?.from?.first_name;

  const scenarioRequest = parseScenarioRequest(text);
  const scenario = scenarioRequest?.scenario
    ?? await userScenarioRepository.getScenario(chatId);

  switch (scenario) {
    case scenarios.start:
      startUseCase(chatId, username);
      return;

    case scenarios.weather:
      requestWeatherUseCase(chatId, location, scenarioRequest?.useSavedLocation ?? false);
      return;

    case scenarios.convert:
      convertCurrencyUseCase(
        chatId,
        getCurrencyCode(text) ?? text,
        scenarioRequest?.isStart ?? false,
      );
      return;

    default:
      telegramAdapter.sendMessage(chatId, `echo: ${text}`);
  }
};
