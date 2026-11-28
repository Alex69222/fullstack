import { telegramAdapter } from '../../adapters/telegram-adapter.mjs';
import { botMessagesPresenter } from '../../presentation/bot-messages-presenter.mjs';

export const convertCurrencyUseCase = (chatId) => {
  const { text, keyboard } = botMessagesPresenter.sourceCurrencySelection();
  telegramAdapter.sendMessage(chatId, text, keyboard);
};
