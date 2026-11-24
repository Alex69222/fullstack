import { TELEGRAM_BOT_TOKEN } from '../../envVariables.mjs';

export const telegramAdapter = {
  async getUpdates(offset) {
    const response = await fetch(
      `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getUpdates?offset=${offset}`,
    );
    const data = await response.json();

    return data.result;
  },

  async sendMessage(chatId, text) {
    await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text }),
    });
  },
};
