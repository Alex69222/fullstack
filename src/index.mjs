import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { telegramAdapter } from './adapters/telegram-adapter.mjs';
import { telegramController } from './presentation/telegram-controller.mjs';

const port = Number(process.env.PORT || 3000);
const app = new Hono();

app.route('/telegram', telegramController);
app.notFound((context) => context.json({ message: 'There is nothing here. Really...' }, 404));

await telegramAdapter.getBotInfo();

serve({ fetch: app.fetch, port }, async () => {
  console.log(`Сервер работает на порту ${port}`);

  const url = new URL('/telegram/webhook', process.env.APP_URL).href;
  const result = await telegramAdapter.setWebhook(url);
  console.log('Регистрация webhook:', result);
});
