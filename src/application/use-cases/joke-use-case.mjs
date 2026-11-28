import { jokeApiClient } from '../../adapters/joke-api-client.mjs';
import { telegramAdapter } from '../../adapters/telegram-adapter.mjs';
import { userScenarioRepository } from '../../adapters/database/user-scenario-repository.mjs';
import { botMessagesPresenter } from '../../presentation/utils/bot-messages-presenter.mjs';
import { commands } from '../commands.mjs';

export const jokeUseCase = {
  async handle(chatId, text, initialCall) {
    if (initialCall) {
      await userScenarioRepository.setScenario(chatId, {
        scenario: commands.joke,
        step: 'menu',
        data: {},
      });

      const { text: menuText, keyboard } = botMessagesPresenter.jokeMenu();
      await telegramAdapter.sendMessage(chatId, menuText, keyboard);
      return;
    }

    const state = await userScenarioRepository.getScenario(chatId);

    if (state?.step === 'categorySelection') {
      const { categories } = state.data;

      if (!categories.includes(text)) {
        const { keyboard } = botMessagesPresenter.jokeCategorySelection(categories);
        await telegramAdapter.sendMessage(
          chatId,
          botMessagesPresenter.invalidJokeCategory(),
          keyboard,
        );
        return;
      }

      if (text === 'Any') {
        await this.tellRandomJoke(chatId);
        return;
      }

      await userScenarioRepository.setScenario(chatId, {
        scenario: commands.joke,
        step: 'category',
        data: { category: text },
      });

      await this.tellJokeByCategory(chatId, text);
    }
  },

  async getCategories(chatId) {
    const categories = await jokeApiClient.getCategories();

    await userScenarioRepository.setScenario(chatId, {
      scenario: commands.joke,
      step: 'categorySelection',
      data: { categories },
    });

    const { text, keyboard } = botMessagesPresenter.jokeCategorySelection(categories);
    await telegramAdapter.sendMessage(chatId, text, keyboard);
  },

  async tellRandomJoke(chatId) {
    await userScenarioRepository.setScenario(chatId, {
      scenario: commands.joke,
      step: 'menu',
      data: {},
    });

    const joke = await jokeApiClient.getJoke();
    const jokeText = botMessagesPresenter.joke(joke);
    const { keyboard } = botMessagesPresenter.jokeMenu();
    await telegramAdapter.sendMessage(chatId, jokeText, keyboard);
  },

  async tellJokeByCategory(chatId, category) {
    if (category === undefined) {
      const state = await userScenarioRepository.getScenario(chatId);
      category = state.data.category;
    }

    const joke = await jokeApiClient.getJoke(category);
    const jokeText = botMessagesPresenter.joke(joke);
    const keyboard = botMessagesPresenter.jokeCategoryKeyboard();
    await telegramAdapter.sendMessage(chatId, jokeText, keyboard);
  },
};
