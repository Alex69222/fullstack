import { telegramAdapter } from '../Adapters/telegramAdapter.mjs';

export const application = {
  replyDelay: 3_000,

  echoMessage(chatId, text) {
    setTimeout(() => {
      telegramAdapter.sendMessage(
        chatId,
        `Ха-ха, я за тобой повторяю: ${text}`,
      );
    }, this.replyDelay);
  },
};
