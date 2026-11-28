import { telegramAdapter } from '../../adapters/telegram-adapter.mjs';
import { userScenarioRepository } from '../../adapters/database/user-scenario-repository.mjs';
import { startPresenter } from '../../presentation/utils/start-presenter.mjs';
import { botMessagesPresenter } from '../../presentation/utils/bot-messages-presenter.mjs';
import { commands } from '../commands.mjs';

export const startUseCase = {
  async start(chatId, username) {
    await userScenarioRepository.setScenario(chatId, undefined);

    const availableCommands = Object.values(commands);
    const { keyboard } = botMessagesPresenter.availableCommands(availableCommands);
    telegramAdapter.sendMessage(chatId, startPresenter.start(username), keyboard);
  },
};
