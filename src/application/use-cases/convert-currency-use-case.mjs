import { telegramAdapter } from '../../adapters/telegram-adapter.mjs';
import { userScenarioRepository } from '../../adapters/database/user-scenario-repository.mjs';
import { frankfurterApiClient } from '../../adapters/frankfurter-api-client.mjs';
import { convertCurrencyPresenter } from '../../presentation/utils/convert-currency-presenter.mjs';
import { commands } from '../commands.mjs';

export const availableCurrencies = ['USD', 'EUR', 'RUB', 'GBP', 'CNY'];

export const convertCurrencyUseCase = {
  async handle(chatId, text, initialCall) {
    if (initialCall) {
      await userScenarioRepository.setScenario(chatId, {
        scenario: commands.convert,
        step: 'from',
        data: {},
      });

      this.askSourceCurrency(chatId);
      return;
    }

    const state = await userScenarioRepository.getScenario(chatId);

    if (state?.step === 'from') {
      if (!availableCurrencies.includes(text)) {
        this.askSourceCurrency(chatId);
        return;
      }

      await userScenarioRepository.setScenario(chatId, {
        ...state,
        step: 'to',
        data: { ...state.data, from: text },
      });

      this.askTargetCurrency(chatId, { fromCurrency: text });
    }

    if (state?.step === 'to') {
      if (!availableCurrencies.includes(text) || text === state.data.from) {
        this.askTargetCurrency(chatId, { fromCurrency: state.data.from });
        return;
      }

      await userScenarioRepository.setScenario(chatId, {
        ...state,
        step: 'amount',
        data: { ...state.data, to: text },
      });

      telegramAdapter.sendMessage(chatId, convertCurrencyPresenter.amountInput());
    }

    if (state?.step === 'amount') {
      const amount = Number(text);

      if (!Number.isFinite(amount) || amount < 0.1) {
        telegramAdapter.sendMessage(chatId, convertCurrencyPresenter.amountInput());
        return;
      }

      const rateData = await frankfurterApiClient.getRate(state.data.from, state.data.to);

      if (rateData.error === true) {
        await userScenarioRepository.setScenario(chatId, undefined);
        await telegramAdapter.sendMessage(chatId, convertCurrencyPresenter.serviceUnavailable());
        return;
      }

      const result = amount * rateData.rate;
      await userScenarioRepository.setScenario(chatId, undefined);
      telegramAdapter.sendMessage(
        chatId,
        convertCurrencyPresenter.conversionResult(amount, state.data.from, state.data.to, result),
      );
    }
  },

  askSourceCurrency(chatId) {
    const { text, keyboard } = convertCurrencyPresenter.sourceCurrencySelection(availableCurrencies);
    telegramAdapter.sendMessage(chatId, text, keyboard);
  },

  askTargetCurrency(chatId, { fromCurrency }) {
    const targetCurrencies = availableCurrencies.filter((currency) => currency !== fromCurrency);
    const { text, keyboard } = convertCurrencyPresenter.targetCurrencySelection(targetCurrencies);
    telegramAdapter.sendMessage(chatId, text, keyboard);
  },
};
