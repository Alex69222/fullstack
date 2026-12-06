import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { telegramAdapter } from './adapters/telegram-adapter.mjs';
import { telegramController } from './presentation/telegram-controller.mjs';
import { healthController } from './presentation/health-controller.mjs';
import { config } from './config.mjs';

const app = new Hono();

app.route('/telegram', telegramController);
app.route('/health', healthController);
app.notFound((context) => context.json({ message: 'There is nothing here. Really...' }, 404));

await telegramAdapter.getBotInfo();

serve({ fetch: app.fetch, port: config.PORT }, async () => {
  console.log(`Сервер работает на порту ${config.PORT}`);

  const url = new URL('/telegram/webhook', config.APP_URL).href;
  const result = await telegramAdapter.setWebhook(url);
  console.log('Регистрация webhook:', result);
});
