import { uselessFactsApiClient } from '../../adapters/useless-facts-api-client.mjs';
import { telegramAdapter } from '../../adapters/telegram-adapter.mjs';
import { userScenarioRepository } from '../../adapters/database/user-scenario-repository.mjs';
import { factPresenter } from '../../presentation/utils/fact-presenter.mjs';

export const factUseCase = {
  async handle(chatId, initialCall) {
    if (initialCall) {
      await userScenarioRepository.setScenario(chatId, undefined);

      await this.tellRandomFact(chatId);
    }
  },

  async tellRandomFact(chatId, messageId) {
    const fact = await uselessFactsApiClient.getRandomFact();

    if (fact.error === true) {
      await telegramAdapter.sendMessage(chatId, factPresenter.serviceUnavailable());
      return;
    }

    const { text, keyboard } = factPresenter.fact(fact);

    if (messageId !== undefined) {
      await telegramAdapter.editMessageText(chatId, messageId, text, keyboard);
      return;
    }

    await telegramAdapter.sendInlineMessage(chatId, text, keyboard);
  },
};
