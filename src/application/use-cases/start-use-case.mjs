import { telegramAdapter } from '../../adapters/telegram-adapter.mjs';
import { botMessagesPresenter } from '../../presentation/bot-messages-presenter.mjs';

export const startUseCase = (chatId, username) => {
  telegramAdapter.sendMessage(chatId, botMessagesPresenter.start(username));
};
