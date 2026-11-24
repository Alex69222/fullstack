import { application } from '../Application/application.mjs';
import { telegramAdapter } from '../Adapters/telegramAdapter.mjs';

export const presentation = {
  offset: 0,
  interval: 3_000,

  start() {
    setInterval(async () => {
      const updates = await telegramAdapter.getUpdates(this.offset);

      for (const update of updates) {
        console.log(JSON.stringify(update, null, 2));
        console.log();

        if (update.message?.text) {
          await application.echoMessage(
            update.message.chat.id,
            update.message.text,
          );
        }

        this.offset = update.update_id + 1;
      }
    }, this.interval);
  },
};
