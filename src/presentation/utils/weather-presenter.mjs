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
    return '⚠️ Погодный сервис временно недоступен. Попробуйте позже.';
  },

  weather({ current, location }) {
    const [date, time] = location.localtime.split(' ');
    const emoji = current.condition.code === 1000 && !current.is_day
      ? '🌙'
      : weatherMessagePresenter[current.condition.code];
    const snowCodes = [
      1066, 1069, 1114, 1117, 1204, 1207, 1210, 1213, 1216, 1219, 1222,
      1225, 1237, 1249, 1252, 1255, 1258, 1261, 1264, 1279, 1282,
    ];
    const precipitationEmoji = snowCodes.includes(current.condition.code) ? '🌨️' : '🌧️';

    return [
      `📍 ${location.name}, ${location.country}`,
      '',
      `${emoji} ${current.condition.text}`,
      '',
      `🌡️ Температура: ${current.temp_c} °C`,
      `🧣 Ощущается как: ${current.feelslike_c} °C`,
      `💨 Ветер: ${current.wind_kph} км/ч`,
      `💧 Влажность: ${current.humidity}%`,
      ...(current.precip_mm > 0
        ? [`${precipitationEmoji} Осадки: ${current.precip_mm} мм`]
        : []),
      '',
      `📅 Дата: ${date}`,
      `🕒 Местное время: ${time}`,
    ].join('\n');
  },
};
