import { telegramAdapter } from '../../adapters/telegram-adapter.mjs';
import { jokeApiClient } from '../../adapters/joke-api-client.mjs';
import { jokePresenter } from '../../presentation/utils/joke-presenter.mjs';

export const jokeUseCase = {
  async isValid({ chatId, categoryText }) {
    if (/\s/.test(categoryText)) {
      await telegramAdapter.sendMessage(chatId, jokePresenter.invalidRequest());
      return false;
    }

    return true;
  },

  async execute({ chatId, categoryText }) {
    const isValid = await this.isValid({ chatId, categoryText });

    if (!isValid) {
      return;
    }

    const joke = await jokeApiClient.getJoke(categoryText || undefined);

    if (joke.error) {
      if (joke.reason === 'categoryNotFound' && categoryText) {
        if (jokeApiClient.categories.length === 0) {
          await jokeApiClient.getCategories();
        }

        const categories = jokeApiClient.categories;

        await telegramAdapter.sendMessage(
          chatId,
          jokePresenter.categoryNotFound(categoryText, categories.length > 0 ? categories : undefined),
        );
        return;
      }

      await telegramAdapter.sendMessage(chatId, jokePresenter.serviceUnavailable());
      return;
    }

    await telegramAdapter.sendMessage(chatId, jokePresenter.joke(joke));
  },
};
