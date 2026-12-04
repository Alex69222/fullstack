import { timingSafeEqual } from 'node:crypto';
import { Hono } from 'hono';
import { useCaseDispatcher } from './use-case-dispatcher.mjs';
import { TELEGRAM_WEBHOOK_SECRET } from '../token.mjs';

export const telegramController = new Hono();

telegramController.post('/webhook', async (context) => {
  const secret = Buffer.from(context.req.header('X-Telegram-Bot-Api-Secret-Token') ?? '');
  const expectedSecret = Buffer.from(TELEGRAM_WEBHOOK_SECRET);
  if (secret.length !== expectedSecret.length || !timingSafeEqual(secret, expectedSecret)) {
    return context.json({ message: 'Forbidden' }, 403);
  }

  const body = await context.req.json();
  // console.log(JSON.stringify(body, null, 2));
  // console.log();

  useCaseDispatcher(body).catch((error) => {
    console.log(error);
  });

  return context.json({ ok: true }, 200);
});
