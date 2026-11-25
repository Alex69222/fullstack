import { timingSafeEqual } from 'node:crypto';
import { Hono } from 'hono';
import { application } from '../application/application.mjs';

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

  application.processMessage(update);

  return context.json({ ok: true }, 200);
});
