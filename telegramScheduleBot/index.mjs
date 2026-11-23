import { TELEGRAM_BOT_TOKEN } from '../token.mjs';

let offset = 0;

setInterval(async () => {
  const response = await fetch(
    `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getUpdates?offset=${offset}`,
  );
  const data = await response.json();

  for (const update of data.result) {
    console.log(JSON.stringify(update, null, 2));
    console.log();

    if (update.message?.text) {
      await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: update.message.chat.id,
          text: `Ха-ха, я за тобой повторяю: ${update.message.text}`,
        }),
      });
    }

    offset = update.update_id + 1;
  }
}, 3_000);
