import { weatherMessagePresenter } from './weather-message-presenter.mjs';
import { commands } from '../../application/commands.mjs';
import { commandHelp } from './command-help.mjs';

export const weatherPresenter = {
  cityRequired() {
    const { format, example } = commandHelp.get(commands.weather);
    return `🤔 Не указан город.\nФормат: ${format}\nНапример: ${example}`;
  },

  cityNotFound(city) {
    const { format, example } = commandHelp.get(commands.weather);
    return `❌ Не нашёл город «${city}».\nФормат: ${format}\nНапример: ${example}`;
  },

  serviceUnavailable() {
    return 'Погодный сервис временно недоступен. Попробуйте позже.';
  },


  weather({ forecast, location }) {
    const { current } = forecast;
    const { emoji, description } = weatherMessagePresenter[current.weather_code];
    const time = current.time.split('T')[1];

    return [
      ...(location ? [`📍 ${location}`, ''] : []),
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
  },
};
