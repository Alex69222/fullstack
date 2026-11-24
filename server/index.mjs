import { serve } from '@hono/node-server';
import { Hono } from 'hono';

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

app.notFound((context) => context.json({ message: 'There is nothing here. Really...' }, 404));

serve({ fetch: app.fetch, port }, () => {
  console.log(`Сервер работает на порту ${port}`);
});
