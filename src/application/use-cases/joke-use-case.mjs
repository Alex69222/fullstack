import { jokeApiAdapter } from '../../adapters/joke-api-adapter.mjs';
import { telegramAdapter } from '../../adapters/telegram-adapter.mjs';
import { botMessagesPresenter } from '../../presentation/utils/bot-messages-presenter.mjs';

export const jokeUseCase = {
  async tellJoke(chatId, text, initialCall) {
    const joke = await jokeApiAdapter.getJoke();
    const jokeText = botMessagesPresenter.joke(joke);
    await telegramAdapter.sendMessage(chatId, jokeText);
  },
};
