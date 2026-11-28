import { telegramAdapter } from '../adapters/telegram-adapter.mjs';
import { startUseCase } from '../application/use-cases/start-use-case.mjs';
import { requestWeatherUseCase } from '../application/use-cases/request-weather-use-case.mjs';
import { convertCurrencyUseCase } from '../application/use-cases/convert-currency-use-case.mjs';
import { getCurrencyCode } from './currency-presenter.mjs';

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

  const startConversion = text === '/convert';
  const currencyCode = getCurrencyCode(text);
  const amount = !isNaN(Number(text)) ? Number(text) : undefined;

  if (startConversion || currencyCode || amount !== undefined) {
    convertCurrencyUseCase(chatId, currencyCode || amount, startConversion);
    return;
  }

  telegramAdapter.sendMessage(chatId, `echo: ${text}`);
};
