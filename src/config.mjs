export const config = {
  TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN,
  TELEGRAM_WEBHOOK_SECRET: process.env.TELEGRAM_WEBHOOK_SECRET,
  APP_URL: process.env.APP_URL,
  WEATHER_API_KEY: process.env.WEATHER_API_KEY,
  PORT: Number(process.env.PORT || 3005),
};

const missingKeys = Object.entries(config)
  .filter(([, value]) => !String(value ?? '').trim())
  .map(([key]) => key);

if (missingKeys.length > 0) {
  throw new Error(`Не заданы параметры конфигурации: ${missingKeys.join(', ')}`);
}
