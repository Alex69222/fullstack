import { telegramAdapter } from '../adapters/telegram-adapter.mjs';
import { commands } from '../application/commands.mjs';
import { convertCurrencyUseCase } from '../application/use-cases/convert-currency-use-case.mjs';
import { botMessagesPresenter } from './utils/bot-messages-presenter.mjs';

const useCaseSelector = new Map([
  [commands.convert, convertCurrencyUseCase],
]);

export const useCaseDispatcher = async (body) => {
  const chatId = body?.message?.chat?.id;
  const text = body?.message?.text;
  const userFirstName = body?.message?.from?.first_name;
  const command = text?.trim().split(/\s+/)[0];
  const useCase = useCaseSelector.get(command);

  if (useCase) {
    await useCase.handle(chatId, text);
    return;
  }

  const { text: helpText, keyboard } = botMessagesPresenter.availableCommands(
    Object.values(commands),
    userFirstName,
  );
  await telegramAdapter.sendMessage(chatId, helpText, keyboard);
};
