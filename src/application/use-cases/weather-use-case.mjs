import { telegramAdapter } from '../../adapters/telegram-adapter.mjs';

export const weatherUseCase = {
  async handle(chatId, text) {
    await telegramAdapter.sendMessage(chatId, text);
  },
};
