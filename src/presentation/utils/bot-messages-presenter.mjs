import { weatherMessagePresenter } from './weather-message-presenter.mjs';
import { currencyPresenter } from './currency-presenter.mjs';

export const botMessagesPresenter = {
  start(userFirstName) {
    return `Привет, ${userFirstName}!\nСейчас порешаем все твои вопросики! 💪`;
  },

  availableCommands(commands) {
    return {
      text: 'Братишка, вот что я могу',
      keyboard: commands.map((command) => [`/${command}`]),
    };
  },

  sourceCurrencySelection(availableCurrencies) {
    const buttons = availableCurrencies.map((currency) => currencyPresenter[currency] ?? currency);

    return {
      text: 'Выбери исходную валюту',
      keyboard: [buttons.slice(0, 3), buttons.slice(3)],
    };
  },

  targetCurrencySelection(availableCurrencies) {
    const buttons = availableCurrencies.map((currency) => currencyPresenter[currency] ?? currency);

    return {
      text: 'Выбери целевую валюту',
      keyboard: [buttons.slice(0, 3), buttons.slice(3)],
    };
  },

  amountInput() {
    return 'Введи сумму больше нуля';
  },

  conversionResult(amount, from, to, result) {
    return `${amount} ${from} = ${result.toFixed(2)} ${to}`;
  },

  locationSaved(isUpdate) {
    return isUpdate
      ? 'Обновили интересующую тебя геолокацию. Теперь сможешь узнавать, какая там погода.'
      : 'Добавили интересующую тебя геолокацию. Теперь можешь узнавать у меня погоду.';
  },

  locationRequired() {
    return 'Друг, поделись геолокацией, тогда я смогу сообщать тебе прогноз погоды.';
  },

  changeLocationButton() {
    return '📍 Изменить место';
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

  joke({ type, joke, setup, delivery }) {
    return type === 'single'
      ? joke
      : `${setup}\n\n${delivery}`;
  },

  echo(text) {
    return `Ха-ха, я за тобой повторяю: ${text}`;
  },

  commandUsed(command) {
    return `Ты использовал команду ${command}`;
  },
};
