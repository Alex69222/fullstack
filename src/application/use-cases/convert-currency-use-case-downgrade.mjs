import { telegramAdapter } from '../../adapters/telegram-adapter.mjs';

export const ConvertUseCurrencyDowngrade = {
  async handle(chatId, text) {
    await telegramAdapter.sendMessage(chatId, text);
  },
};
