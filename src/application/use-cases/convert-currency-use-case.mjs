import { telegramAdapter } from '../../adapters/telegram-adapter.mjs';

export const convertCurrencyUseCase = {
  async handle(chatId, text) {
    await telegramAdapter.sendMessage(chatId, text);
  },
};
