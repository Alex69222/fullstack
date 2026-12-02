import { telegramAdapter } from '../../adapters/telegram-adapter.mjs';
import { frankfurterApiClient } from '../../adapters/frankfurter-api-client.mjs';
import { convertCurrencyPresenter } from '../../presentation/utils/convert-currency-presenter.mjs';

export const convertCurrencyUseCase = {
  async handle(chatId, text) {
    const [, amountText, sourceCurrencyText, targetCurrencyText] = text.trim().split(/\s+/);
    const amount = Number(amountText?.replace(',', '.'));
    const sourceCurrency = sourceCurrencyText?.toUpperCase();
    const targetCurrency = targetCurrencyText?.toUpperCase();
    const currencyPattern = /^[a-z]+$/i;

    if (
      !Number.isFinite(amount) ||
      amount <= 0 ||
      typeof sourceCurrency !== 'string' ||
      typeof targetCurrency !== 'string' ||
      !currencyPattern.test(sourceCurrency) ||
      !currencyPattern.test(targetCurrency)
    ) {
      await telegramAdapter.sendMessage(chatId, convertCurrencyPresenter.invalidRequest());
      return;
    }

    const rateData = await frankfurterApiClient.getRate(sourceCurrency, targetCurrency);

    if (rateData.error === true) {
      if (rateData.currency) {
        await telegramAdapter.sendMessage(
          chatId,
          convertCurrencyPresenter.invalidCurrency(rateData.currency),
        );
        return;
      }

      await telegramAdapter.sendMessage(chatId, convertCurrencyPresenter.serviceUnavailable());
      return;
    }

    if (sourceCurrency === targetCurrency) {
      await telegramAdapter.sendMessage(
        chatId,
        convertCurrencyPresenter.sameCurrencyResult(amount, sourceCurrency, rateData.date),
      );
      return;
    }

    const result = amount * rateData.rate;
    await telegramAdapter.sendMessage(
      chatId,
      convertCurrencyPresenter.differentCurrencyResult(
        amount,
        sourceCurrency,
        targetCurrency,
        result,
        rateData.rate,
        rateData.date,
      ),
    );
  },
};
