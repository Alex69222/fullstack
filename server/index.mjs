import { timingSafeEqual } from 'node:crypto';
import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET } from '../envVariables.mjs';

const port = Number(process.env.PORT || 3005);
const app = new Hono();

app.get('/echo', (context) => {
  const query = Object.fromEntries(
    Object.entries(context.req.queries()).map(([key, values]) => {
      return [key, values.length === 1 ? values[0] : values];
    }),
  );

  return context.json(query);
});

app.get('/technology', (context) => {
  const technology = { name: 'JavaScript' };

  return context.json(technology);
});

app.get('/schedule', (context) => {
  const schedule = [
    { date: '2026-11-24', topic: 'Основы JavaScript' },
    { date: '2026-11-25', topic: 'Массивы и объекты' },
    { date: '2026-11-26', topic: 'HTTP-сервер на Node.js' },
  ];
  const dateFrom = context.req.query('dateFrom');
  const dateTo = context.req.query('dateTo');
  const filteredSchedule = schedule.filter((lesson) => {
    return (!dateFrom || lesson.date >= dateFrom) && (!dateTo || lesson.date <= dateTo);
  });

  const response = context.json(filteredSchedule);

  return response;
});

app.post('/telegram/webhook', async (context) => {
  const secret = Buffer.from(context.req.header('X-Telegram-Bot-Api-Secret-Token') ?? '');
  const expectedSecret = Buffer.from(TELEGRAM_WEBHOOK_SECRET);
  if (secret.length !== expectedSecret.length || !timingSafeEqual(secret, expectedSecret)) {
    return context.json({ message: 'Forbidden' }, 403);
  }

  const body = await context.req.json();
  console.log(JSON.stringify(body, null, 2));

  return context.json({ ok: true }, 200);
});

app.notFound((context) => context.json({ message: 'There is nothing here. Really...' }, 404));

const url = "https://ohio-classes-write-girls.trycloudflare.com" + "/telegram/webhook"
serve({ fetch: app.fetch, port }, async () => {
  console.log(`Сервер работает на порту ${port}`);

  const response = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/setWebhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url, secret_token: TELEGRAM_WEBHOOK_SECRET }),
  });
  const result = await response.json();
  console.log('Регистрация webhook:', result);
});
