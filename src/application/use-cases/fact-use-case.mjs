import { uselessFactsApiClient } from '../../adapters/useless-facts-api-client.mjs';
import { telegramAdapter } from '../../adapters/telegram-adapter.mjs';
import { factPresenter } from '../../presentation/utils/fact-presenter.mjs';

export const factUseCase = {
  async execute({ chatId }) {
    const fact = await uselessFactsApiClient.getRandomFact();

    if (fact.error) {
      await telegramAdapter.sendMessage(chatId, factPresenter.serviceUnavailable());
      return;
    }

    await telegramAdapter.sendMessage(chatId, factPresenter.fact(fact));
  },
};
