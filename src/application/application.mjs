import { telegramAdapter } from '../adapters/telegram-adapter.mjs';
import { UserLocation } from '../adapters/in-memory-database.mjs';
import { weatherApiClient } from '../adapters/weather-api-client.mjs';
import { reverseGeoApi } from '../adapters/reverse-geo-api.mjs';
import { weatherDescriptions } from './weather-descriptions.mjs';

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
    const userLocation = { ...location, location: '' };
    UserLocation.set(chatId, userLocation);

    reverseGeoApi.reverseGeolocation(location.longitude, location.latitude)
      .then((result) => {
        userLocation.location = [result.address?.country, result.address?.city]
          .filter(Boolean)
          .join(', ');
      })
      .catch(() => {
        // При ошибке геокодирования продолжаем использовать только координаты.
      });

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
      const { current } = forecast;
      const { emoji, description } = weatherDescriptions[current.weather_code];
      const time = current.time.split('T')[1];
      const message = [
        ...(location.location ? [`📍 ${location.location}`, ''] : []),
        `${emoji} ${description}`,
        '',
        `🌡️ Температура: ${current.temperature_2m} °C`,
        `🧣 Ощущается как: ${current.apparent_temperature} °C`,
        `💨 Ветер: ${current.wind_speed_10m} м/с`,
        `💧 Влажность: ${current.relative_humidity_2m}%`,
        ...(current.rain > 0
          ? [`🌧️ Дождь за последние ${current.interval / 60} мин: ${current.rain} мм`]
          : []),
        '',
        `🕒 Данные на ${time} по местному времени (${forecast.timezone_abbreviation})`,
      ].join('\n');

      return telegramAdapter.sendMessage(chatId, message);
    },

    joke(chatId, text) {
      return telegramAdapter.sendMessage(chatId, 'Ты использовал команду /joke');
    },

    convert(chatId, text) {
      return telegramAdapter.sendMessage(chatId, 'Ты использовал команду /convert');
    },
  },
};
