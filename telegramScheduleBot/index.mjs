import { TELEGRAM_BOT_TOKEN } from '../token.mjs';

setInterval(async () => {
  const response = await fetch(
    `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getUpdates`,
  );
  const data = await response.json();

  for (const update of data.result) {
    console.log(JSON.stringify(update, null, 2));
    console.log();
  }
}, 3_000);
