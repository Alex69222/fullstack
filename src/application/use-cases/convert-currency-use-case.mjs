import { telegramAdapter } from '../../adapters/telegram-adapter.mjs';
import { currencyExchangeRepository } from '../../adapters/database/user-currency-exchange-state-repository.mjs';
import { userScenarioRepository } from '../../adapters/database/user-scenario-repository.mjs';
import { convertCurrencyAdapter } from '../../adapters/convert-currency-adapter.mjs';
import { botMessagesPresenter } from '../../presentation/bot-messages-presenter.mjs';
import { scenarios } from '../scenarios.mjs';

export const availableCurrencies = ['USD', 'EUR', 'RUB', 'GBP', 'CNY'];

const askSourceCurrency = (chatId) => {
  const { text, keyboard } = botMessagesPresenter.sourceCurrencySelection(availableCurrencies);
  telegramAdapter.sendMessage(chatId, text, keyboard);
};

const askTargetCurrency = (chatId, fromCurrency) => {
  const targetCurrencies = availableCurrencies.filter((currency) => currency !== fromCurrency);
  const { text, keyboard } = botMessagesPresenter.targetCurrencySelection(targetCurrencies);
  telegramAdapter.sendMessage(chatId, text, keyboard);
};

export const convertCurrencyUseCase = async (chatId, text, isStart) => {
  if (isStart) {
    await userScenarioRepository.setScenario(chatId, scenarios.convert);
    await currencyExchangeRepository.setExchangeState(chatId, { step: 'from' });

    askSourceCurrency(chatId);
    return;
  }

  const state = await currencyExchangeRepository.getExchangeState(chatId);

  if (state?.step === 'from') {
    if (!availableCurrencies.includes(text)) {
      askSourceCurrency(chatId);
      return;
    }

    await currencyExchangeRepository.setExchangeState(chatId, {
      ...state,
      step: 'to',
      from: text,
    });

    askTargetCurrency(chatId, text);
  }

  if (state?.step === 'to') {
    if (!availableCurrencies.includes(text) || text === state.from) {
      askTargetCurrency(chatId, state.from);
      return;
    }

    await currencyExchangeRepository.setExchangeState(chatId, {
      ...state,
      step: 'amount',
      to: text,
    });

    telegramAdapter.sendMessage(chatId, botMessagesPresenter.amountInput());
  }

  if (state?.step === 'amount') {
    const amount = Number(text);

    if (!Number.isFinite(amount) || amount < 0.1) {
      telegramAdapter.sendMessage(chatId, botMessagesPresenter.amountInput());
      return;
    }

    const { rate } = await convertCurrencyAdapter.getRate(state.from, state.to);
    const result = amount * rate;
    await userScenarioRepository.setScenario(chatId, undefined);
    telegramAdapter.sendMessage(
      chatId,
      botMessagesPresenter.conversionResult(amount, state.from, state.to, result),
    );
  }
};
