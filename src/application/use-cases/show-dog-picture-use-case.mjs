import { dogApiClient } from '../../adapters/dog-api-client.mjs';
import { telegramAdapter } from '../../adapters/telegram-adapter.mjs';
import { userScenarioRepository } from '../../adapters/database/user-scenario-repository.mjs';

export const showDogPictureUseCase = {
  async handle(chatId, keyboard, messageId) {
    if (messageId === undefined) {
      await userScenarioRepository.setScenario(chatId, undefined);
    }

    const imageUrl = await dogApiClient.getRandomImage();

    if (messageId !== undefined) {
      await telegramAdapter.editMessagePhoto(chatId, messageId, imageUrl, keyboard);
      return;
    }

    await telegramAdapter.sendPhoto(chatId, imageUrl, keyboard);
  },
};
