export const telegramAdapter = {
  baseUrl: `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}`,

  async setWebhook() {
    const url = new URL('/telegram/webhook', process.env.APP_URL).href;
    const response = await fetch(`${this.baseUrl}/setWebhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, secret_token: process.env.TELEGRAM_WEBHOOK_SECRET }),
    });

    return response.json();
  },

  async sendMessage(chatId, text) {
    await fetch(`${this.baseUrl}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text }),
    });
  },
};
