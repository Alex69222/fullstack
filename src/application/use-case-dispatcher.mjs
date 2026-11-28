import { telegramAdapter } from '../adapters/telegram-adapter.mjs';
import { startUseCase } from './use-cases/start-use-case.mjs';
import { requestWeatherUseCase } from './use-cases/request-weather-use-case.mjs';
import { convertCurrencyUseCase } from './use-cases/convert-currency-use-case.mjs';

export const useCaseDispatcher = (body) => {
  const chatId = body?.message?.chat?.id;
  const text = body?.message?.text;
  const location = body?.message?.location;
  const username = body?.message?.from?.first_name;

  if (text === '/start') {
    startUseCase(chatId, username);
    return;
  }

  if (text === '/weather' || location) {
    requestWeatherUseCase(chatId, location);
    return;
  }

  if (text === '/convert') {
    convertCurrencyUseCase(chatId);
    return;
  }

  telegramAdapter.sendMessage(chatId, `echo ${text}`);
};
