import { telegramAdapter } from '../../adapters/telegram-adapter.mjs';
import { frankfurterApiClient } from '../../adapters/frankfurter-api-client.mjs';
import { convertCurrencyPresenter } from '../../presentation/utils/convert-currency-presenter.mjs';

export const convertCurrencyUseCase = {
  async isValid({ chatId, amountText, sourceCurrencyText, targetCurrencyText }) {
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
      return null;
    }

    return { amount, sourceCurrency, targetCurrency };
  },

  async execute({ chatId, amountText, sourceCurrencyText, targetCurrencyText }) {
    const validatedParams = await this.isValid({
      chatId,
      amountText,
      sourceCurrencyText,
      targetCurrencyText,
    });

    if (!validatedParams) {
      return;
    }

    const { amount, sourceCurrency, targetCurrency } = validatedParams;
    const rateData = await frankfurterApiClient.getRate(sourceCurrency, targetCurrency);

    if (rateData.error) {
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
