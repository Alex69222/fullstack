import { telegramAdapter } from '../adapters/telegram-adapter.mjs';
import { commands } from '../application/commands.mjs';
import { convertCurrencyUseCase } from '../application/use-cases/convert-currency-use-case.mjs';
import { startUseCase } from '../application/use-cases/start-use-case.mjs';
import { botMessagesPresenter } from './utils/bot-messages-presenter.mjs';

const useCaseSelector = new Map([
  [commands.start, (body) => startUseCase.handle(body)],
  [
    commands.convert,
    (body) => convertCurrencyUseCase.handle(body?.message?.chat?.id, body?.message?.text),
  ],
]);

export const useCaseDispatcher = async (body) => {
  const chatId = body?.message?.chat?.id;
  const text = body?.message?.text;
  const command = text?.trim().split(/\s+/)[0];
  const handler = useCaseSelector.get(command);

  if (handler) {
    await handler(body);
    return;
  }

  const { text: helpText, keyboard } = botMessagesPresenter.availableCommands(
    Object.values(commands),
  );
  await telegramAdapter.sendMessage(chatId, helpText, keyboard);
};
