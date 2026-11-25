import { timingSafeEqual } from 'node:crypto';
import { Hono } from 'hono';
import { telegramAdapter } from '../adapters/telegram-adapter.mjs';
import { handleBotUpdate } from './bot-update-handler.mjs';

export const telegramController = new Hono();

telegramController.post('/webhook', async (context) => {
  const secret = Buffer.from(context.req.header('X-Telegram-Bot-Api-Secret-Token') ?? '');
  const expectedSecret = Buffer.from(process.env.TELEGRAM_WEBHOOK_SECRET);
  if (secret.length !== expectedSecret.length || !timingSafeEqual(secret, expectedSecret)) {
    return context.json({ message: 'Forbidden' }, 403);
  }

  const update = await context.req.json();
  console.log(JSON.stringify(update, null, 2));
  console.log();

  const chatId = update?.message?.chat?.id;
  const location = update?.message?.location;

  await handleBotUpdate({
    chatId,
    text: update?.message?.text,
    userFirstName: update?.message?.from?.first_name,
    location: location
      ? { latitude: location.latitude, longitude: location.longitude }
      : undefined,
    reply: (text) => telegramAdapter.sendMessage(chatId, text),
  });

  return context.json({ ok: true }, 200);
});
