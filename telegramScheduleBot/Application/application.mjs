import { telegramAdapter } from '../Adapters/telegramAdapter.mjs';

export const application = {
  async echoMessage(chatId, text) {
    await telegramAdapter.sendMessage(
      chatId,
      `Ха-ха, я за тобой повторяю: ${text}`,
    );
  },
};
