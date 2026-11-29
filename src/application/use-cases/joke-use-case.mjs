import { jokeApiClient } from '../../adapters/joke-api-client.mjs';
import { telegramAdapter } from '../../adapters/telegram-adapter.mjs';
import { userScenarioRepository } from '../../adapters/database/user-scenario-repository.mjs';
import { jokePresenter } from '../../presentation/utils/joke-presenter.mjs';
import { commands } from '../commands.mjs';

export const jokeUseCase = {
  async handle(chatId, text, initialCall) {
    if (initialCall) {
      await userScenarioRepository.setScenario(chatId, {
        scenario: commands.joke,
        step: 'menu',
        data: {},
      });

      const { text: menuText, keyboard } = jokePresenter.jokeMenu();
      await telegramAdapter.sendMessage(chatId, menuText, keyboard);
      return;
    }

    const state = await userScenarioRepository.getScenario(chatId);

    if (state?.step === 'categorySelection') {
      const { categories } = state.data;

      if (!categories.includes(text)) {
        const { keyboard } = jokePresenter.jokeCategorySelection(categories);
        await telegramAdapter.sendMessage(
          chatId,
          jokePresenter.invalidJokeCategory(),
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

    if (categories.error === true) {
      return this.handleApiError(chatId);
    }

    await userScenarioRepository.setScenario(chatId, {
      scenario: commands.joke,
      step: 'categorySelection',
      data: { categories },
    });

    const { text, keyboard } = jokePresenter.jokeCategorySelection(categories);
    await telegramAdapter.sendMessage(chatId, text, keyboard);
  },

  async tellRandomJoke(chatId) {
    await userScenarioRepository.setScenario(chatId, {
      scenario: commands.joke,
      step: 'menu',
      data: {},
    });

    const joke = await jokeApiClient.getJoke();

    if (joke.error === true) {
      return this.handleApiError(chatId);
    }

    const jokeText = jokePresenter.joke(joke);
    const { keyboard } = jokePresenter.jokeMenu();
    await telegramAdapter.sendMessage(chatId, jokeText, keyboard);
  },

  async tellJokeByCategory(chatId, category) {
    if (category === undefined) {
      const state = await userScenarioRepository.getScenario(chatId);
      category = state.data.category;
    }

    const joke = await jokeApiClient.getJoke(category);

    if (joke.error === true) {
      return this.handleApiError(chatId);
    }

    const jokeText = jokePresenter.joke(joke);
    const keyboard = jokePresenter.jokeCategoryKeyboard();
    await telegramAdapter.sendMessage(chatId, jokeText, keyboard);
  },

  async handleApiError(chatId) {
    await userScenarioRepository.setScenario(chatId, undefined);
    await telegramAdapter.sendMessage(chatId, jokePresenter.serviceUnavailable());
  },
};
