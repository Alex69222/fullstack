import { weatherMessagePresenter } from './weather-message-presenter.mjs';

export const botMessagesPresenter = {
  start(userFirstName) {
    return `Привет, ${userFirstName}!\nСейчас порешаем все твои вопросики! 💪`;
  },

  sourceCurrencySelection() {
    return {
      text: 'Выбери исходную валюту',
      keyboard: [['USD', 'EUR', 'RUB'], ['GBP', 'CNY']],
    };
  },

  locationSaved(isUpdate) {
    return isUpdate
      ? 'Обновили интересующую тебя геолокацию. Теперь сможешь узнавать, какая там погода.'
      : 'Добавили интересующую тебя геолокацию. Теперь можешь узнавать у меня погоду.';
  },

  locationRequired() {
    return 'Друг, поделись геолокацией, тогда я смогу сообщать тебе прогноз погоды.';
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

  echo(text) {
    return `Ха-ха, я за тобой повторяю: ${text}`;
  },

  commandUsed(command) {
    return `Ты использовал команду ${command}`;
  },
};
