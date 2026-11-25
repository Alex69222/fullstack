import { telegramAdapter } from '../adapters/telegram-adapter.mjs';
import { UserLocation } from '../adapters/in-memory-database.mjs';
import { weatherApiClient } from '../adapters/weather-api-client.mjs';

export const application = {
  processMessage(update) {
    const chatId = update?.message?.chat?.id;
    const text = update?.message?.text;
    const userFirstName = update?.message?.from?.first_name;
    const location = update?.message?.location;

    if (chatId && location) {
      return this.setUserLocation(chatId, location);
    }

    if (!chatId || !text) {
      return;
    }

    const command = text.split(' ')[0].slice(1);
    const handler = this.commands[command];

    if (handler) {
      return handler(chatId, command === 'start' ? userFirstName : text);
    }

    telegramAdapter.sendMessage(
      chatId,
      `Ха-ха, я за тобой повторяю: ${text}`,
    );
  },

  setUserLocation(chatId, location) {
    const hasLocation = UserLocation.has(chatId);
    UserLocation.set(chatId, location);

    const message = hasLocation
      ? 'Обновили интересующую тебя геолокацию. Теперь сможешь узнавать, какая там погода.'
      : 'Добавили интересующую тебя геолокацию. Теперь можешь узнавать у меня погоду.';

    return telegramAdapter.sendMessage(chatId, message);
  },

  commands: {
    start(chatId, userFirstName) {
      const message = `Привет, ${userFirstName}!\nСейчас порешаем все твои вопросики! 💪`;

      return telegramAdapter.sendMessage(chatId, message);
    },

    async weather(chatId, text) {
      const location = UserLocation.get(chatId);

      if (!location) {
        return telegramAdapter.sendMessage(
          chatId,
          'Друг, поделись геолокацией, тогда я смогу сообщать тебе прогноз погоды.',
        );
      }

      const forecast = await weatherApiClient.getForecast(location.longitude, location.latitude);
      return telegramAdapter.sendMessage(chatId, JSON.stringify(forecast));
    },

    joke(chatId, text) {
      return telegramAdapter.sendMessage(chatId, 'Ты использовал команду /joke');
    },

    convert(chatId, text) {
      return telegramAdapter.sendMessage(chatId, 'Ты использовал команду /convert');
    },
  },
};
