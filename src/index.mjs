import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { telegramAdapter } from './Adapters/telegramAdapter.mjs';
import { telegramController } from './Presentation/TelegramController.mjs';

const port = Number(process.env.PORT || 3000);
const app = new Hono();

app.route('/telegram', telegramController);
app.notFound((context) => context.json({ message: 'There is nothing here. Really...' }, 404));

serve({ fetch: app.fetch, port }, async () => {
  console.log(`Сервер работает на порту ${port}`);

  const url = new URL('/telegram/webhook', process.env.APP_URL).href;
  const result = await telegramAdapter.setWebhook(url);
  console.log('Регистрация webhook:', result);
});
