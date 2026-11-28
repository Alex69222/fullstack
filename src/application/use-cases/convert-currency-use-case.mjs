import { telegramAdapter } from '../../adapters/telegram-adapter.mjs';
import { userScenarioRepository } from '../../adapters/database/user-scenario-repository.mjs';
import { convertCurrencyAdapter } from '../../adapters/convert-currency-adapter.mjs';
import { botMessagesPresenter } from '../../presentation/utils/bot-messages-presenter.mjs';
import { scenarios } from '../scenarios.mjs';

export const availableCurrencies = ['USD', 'EUR', 'RUB', 'GBP', 'CNY'];

const askSourceCurrency = (chatId) => {
  const { text, keyboard } = botMessagesPresenter.sourceCurrencySelection(availableCurrencies);
  telegramAdapter.sendMessage(chatId, text, keyboard);
};

const askTargetCurrency = (chatId, { fromCurrency }) => {
  const targetCurrencies = availableCurrencies.filter((currency) => currency !== fromCurrency);
  const { text, keyboard } = botMessagesPresenter.targetCurrencySelection(targetCurrencies);
  telegramAdapter.sendMessage(chatId, text, keyboard);
};

export const convertCurrencyUseCase = async (chatId, text, initialCall) => {
  if (initialCall) {
    await userScenarioRepository.setScenario(chatId, {
      scenario: scenarios.convert,
      step: 'from',
      data: {},
    });

    askSourceCurrency(chatId);
    return;
  }

  const state = await userScenarioRepository.getScenario(chatId);

  if (state?.step === 'from') {
    if (!availableCurrencies.includes(text)) {
      askSourceCurrency(chatId);
      return;
    }

    await userScenarioRepository.setScenario(chatId, {
      ...state,
      step: 'to',
      data: { ...state.data, from: text },
    });

    askTargetCurrency(chatId, { fromCurrency: text });
  }

  if (state?.step === 'to') {
    if (!availableCurrencies.includes(text) || text === state.data.from) {
      askTargetCurrency(chatId, { fromCurrency: state.data.from });
      return;
    }

    await userScenarioRepository.setScenario(chatId, {
      ...state,
      step: 'amount',
      data: { ...state.data, to: text },
    });

    telegramAdapter.sendMessage(chatId, botMessagesPresenter.amountInput());
  }

  if (state?.step === 'amount') {
    const amount = Number(text);

    if (!Number.isFinite(amount) || amount < 0.1) {
      telegramAdapter.sendMessage(chatId, botMessagesPresenter.amountInput());
      return;
    }

    const { rate } = await convertCurrencyAdapter.getRate(state.data.from, state.data.to);
    const result = amount * rate;
    await userScenarioRepository.setScenario(chatId, undefined);
    telegramAdapter.sendMessage(
      chatId,
      botMessagesPresenter.conversionResult(amount, state.data.from, state.data.to, result),
    );
  }
};
