import { currencyPresenter } from './currency-presenter.mjs';

export const convertCurrencyPresenter = {
  serviceUnavailable() {
    return 'Сервис курсов валют временно недоступен. Попробуйте позже.';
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
};
