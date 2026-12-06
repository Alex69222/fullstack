import { config } from '../config.mjs';

export const telegramAdapter = {
  baseUrl: `https://api.telegram.org/bot${config.TELEGRAM_BOT_TOKEN}`,
  botInfo: undefined,

  async getBotInfo() {
    const response = await fetch(`${this.baseUrl}/getMe`);
    const body = await response.json();

    if (response.ok && body.ok) {
      this.botInfo = body.result;
    }

    return body;
  },

  async setWebhook(url) {
    const response = await fetch(`${this.baseUrl}/setWebhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, secret_token: config.TELEGRAM_WEBHOOK_SECRET }),
    });

    return response.json();
  },

  async sendMessage(chatId, text, keyboard) {
    await fetch(`${this.baseUrl}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        reply_markup: keyboard
          ? { keyboard, resize_keyboard: true, one_time_keyboard: true }
          : { remove_keyboard: true },
      }),
    });
  },

  async sendPhoto(chatId, photoUrl) {
    try {
      const response = await fetch(`${this.baseUrl}/sendPhoto`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          photo: photoUrl,
        }),
      });
      const body = await response.json();

      if (!response.ok || body?.ok !== true) {
        throw body;
      }

      return body;
    } catch {
      return { error: true, reason: 'photoSendFailed' };
    }
  },

  async editMessagePhoto(chatId, messageId, photoUrl, keyboard) {
    await fetch(`${this.baseUrl}/editMessageMedia`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        message_id: messageId,
        media: { type: 'photo', media: photoUrl },
        reply_markup: { inline_keyboard: keyboard },
      }),
    });
  },

  async sendInlineMessage(chatId, text, keyboard) {
    await fetch(`${this.baseUrl}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        reply_markup: { inline_keyboard: keyboard },
      }),
    });
  },

  async editMessageText(chatId, messageId, text, keyboard) {
    await fetch(`${this.baseUrl}/editMessageText`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        message_id: messageId,
        text,
        reply_markup: { inline_keyboard: keyboard },
      }),
    });
  },

  async answerCallbackQuery(callbackQueryId) {
    await fetch(`${this.baseUrl}/answerCallbackQuery`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ callback_query_id: callbackQueryId }),
    });
  },
};
