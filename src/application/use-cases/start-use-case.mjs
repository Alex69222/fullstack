import { telegramAdapter } from '../../adapters/telegram-adapter.mjs';
import { userScenarioRepository } from '../../adapters/database/user-scenario-repository.mjs';
import { botMessagesPresenter } from '../../presentation/utils/bot-messages-presenter.mjs';

export const startUseCase = async (chatId, username) => {
  await userScenarioRepository.setScenario(chatId, undefined);
  telegramAdapter.sendMessage(chatId, botMessagesPresenter.start(username));
};
