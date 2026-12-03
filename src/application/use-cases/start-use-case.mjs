import { telegramAdapter } from '../../adapters/telegram-adapter.mjs';
import { startPresenter } from '../../presentation/utils/start-presenter.mjs';
import { commands } from '../commands.mjs';

export const startUseCase = {
  async execute(body) {
    const chatId = body?.message?.chat?.id;
    const userFirstName = body?.message?.from?.first_name;

    await telegramAdapter.sendMessage(
      chatId,
      startPresenter.start(userFirstName, Object.values(commands)),
    );
  },
};
