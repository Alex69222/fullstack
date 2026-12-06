import { telegramAdapter } from '../adapters/telegram-adapter.mjs';
import { commands } from '../application/commands.mjs';
import { convertCurrencyUseCase } from '../application/use-cases/convert-currency-use-case.mjs';
import { startUseCase } from '../application/use-cases/start-use-case.mjs';
import { weatherUseCase } from '../application/use-cases/weather-use-case.mjs';
import { jokeUseCase } from '../application/use-cases/joke-use-case.mjs';
import { dogUseCase } from '../application/use-cases/dog-use-case.mjs';
import { factUseCase } from '../application/use-cases/fact-use-case.mjs';
import { botMessagesPresenter } from './utils/bot-messages-presenter.mjs';

const useCaseSelector = new Map([
  [
    commands.start,
    (body) => {
      const params = {
        chatId: body.message.chat?.id,
        userFirstName: body.message.from?.first_name,
      };

      return startUseCase.execute(params);
    },
  ],
  [
    commands.convert,
    (body) => {
      const [, amountText, sourceCurrencyText, targetCurrencyText] = body.message.text
        .trim()
        .split(/\s+/);
      const params = {
        chatId: body.message.chat?.id,
        amountText,
        sourceCurrencyText,
        targetCurrencyText,
      };

      return convertCurrencyUseCase.execute(params);
    },
  ],
  [
    commands.weather,
    (body) => {
      const params = {
        chatId: body.message.chat?.id,
        city: body.message.text.trim().split(/\s+/).slice(1).join(' '),
      };

      return weatherUseCase.execute(params);
    },
  ],
  [
    commands.joke,
    (body) => {
      const params = {
        chatId: body.message.chat?.id,
        categoryText: body.message.text.trim().split(/\s+/).slice(1).join(' '),
      };

      return jokeUseCase.execute(params);
    },
  ],
  [
    commands.dog,
    (body) => {
      const params = {
        chatId: body.message.chat?.id,
      };

      return dogUseCase.execute(params);
    },
  ],
  [
    commands.fact,
    (body) => {
      const params = {
        chatId: body.message.chat?.id,
      };

      return factUseCase.execute(params);
    },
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
