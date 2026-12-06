import { Hono } from 'hono';

export const healthController = new Hono();

healthController.get('/', (context) => {
  return context.json({ status: 'ok' }, 200);
});
