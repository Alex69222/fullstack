import { telegramAdapter } from '../../adapters/telegram-adapter.mjs';
import { userScenarioRepository } from '../../adapters/database/user-scenario-repository.mjs';
import { startPresenter } from '../../presentation/utils/start-presenter.mjs';

export const startUseCase = async (chatId, username) => {
  await userScenarioRepository.setScenario(chatId, undefined);
  telegramAdapter.sendMessage(chatId, startPresenter.start(username));
};
