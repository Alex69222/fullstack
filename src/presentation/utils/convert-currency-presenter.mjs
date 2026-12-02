import { commands } from '../../application/commands.mjs';
import { commandHelp } from './command-help.mjs';

export const convertCurrencyPresenter = {
  invalidRequest() {
    const { format, example } = commandHelp.get(commands.convert);
    return `🤔 Не понял запрос.\nФормат: ${format}\nНапример: ${example}`;
  },

  invalidCurrency(currency) {
    const { format, example } = commandHelp.get(commands.convert);
    return `❌ Не знаю такую валюту (${currency}).\nФормат: ${format}\nНапример: ${example}`;
  },

  serviceUnavailable() {
    return '⚠️ Сервис курсов валют временно недоступен. Попробуйте позже.';
  },

  sameCurrencyResult(amount, currency, date) {
    const formattedAmount = amount.toLocaleString('en-US', { maximumFractionDigits: 4 });
    return `💱 ${formattedAmount} ${currency} = ${formattedAmount} ${currency}\nКурс на ${date}: 1 ${currency} = 1 ${currency}`;
  },

  differentCurrencyResult(amount, sourceCurrency, targetCurrency, result, rate, date) {
    const formattedResult = result.toLocaleString('en-US', { maximumFractionDigits: 4 });
    return `💱 ${amount} ${sourceCurrency} = ${formattedResult} ${targetCurrency}\nКурс на ${date}: 1 ${sourceCurrency} = ${rate} ${targetCurrency}`;
  },
};
