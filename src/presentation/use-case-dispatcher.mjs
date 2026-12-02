import { telegramAdapter } from '../adapters/telegram-adapter.mjs';
import { commands } from '../application/commands.mjs';
import { convertCurrencyUseCase } from '../application/use-cases/convert-currency-use-case.mjs';
import { startUseCase } from '../application/use-cases/start-use-case.mjs';
import { weatherUseCase } from '../application/use-cases/weather-use-case.mjs';
import { botMessagesPresenter } from './utils/bot-messages-presenter.mjs';

const useCaseSelector = new Map([
  [commands.start, (body) => startUseCase.handle(body)],
  [
    commands.convert,
    (body) => convertCurrencyUseCase.handle(body?.message?.chat?.id, body?.message?.text),
  ],
  [
    commands.weather,
    (body) => weatherUseCase.handle(body?.message?.chat?.id, body?.message?.text),
  ],
]);

export const useCaseDispatcher = async (body) => {
  if (!body?.message) {
    return;
  }

  const chatId = body?.message?.chat?.id;
  const text = body?.message?.text;
  const chatType = body?.message?.chat?.type;
  const isGroup = chatType === 'group' || chatType === 'supergroup';
  const [command, targetBotUsername] = text?.trim().split(/\s+/)[0].toLowerCase().split('@') ?? [];

  if (
    isGroup &&
    (!targetBotUsername || targetBotUsername !== telegramAdapter.botInfo?.username?.toLowerCase())
  ) {
    return;
  }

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
