import { application } from '../application/application.mjs';
import { botMessages } from './bot-messages.mjs';

const botCommands = {
  start({ userFirstName, reply }) {
    return reply(botMessages.start(userFirstName));
  },

  async weather({ chatId, reply }) {
    const weather = await application.getWeather(chatId);
    const message = weather
      ? botMessages.weather(weather)
      : botMessages.locationRequired();

    return reply(message);
  },

  joke({ reply }) {
    return reply(botMessages.commandUsed('/joke'));
  },

  convert({ reply }) {
    return reply(botMessages.commandUsed('/convert'));
  },
};

export async function handleBotUpdate(message) {
  const { chatId, location, reply } = message;
  const text = message.text?.trim();

  if (chatId && location) {
    const isUpdate = await application.setUserLocation(chatId, location);
    reply(botMessages.locationSaved(isUpdate));
    return;
  }

  if (!chatId || !text) {
    return;
  }

  const command = text.split(' ')[0].slice(1);
  const handler = botCommands[command];

  if (handler) {
    handler({ ...message, text });
    return;
  }

  reply(botMessages.echo(text));
}
