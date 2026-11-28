import { dogApiClient } from '../../adapters/dog-api-client.mjs';
import { telegramAdapter } from '../../adapters/telegram-adapter.mjs';
import { userScenarioRepository } from '../../adapters/database/user-scenario-repository.mjs';

export const showDogPictureUseCase = {
  async handle(chatId) {
    await userScenarioRepository.setScenario(chatId, undefined);

    const imageUrl = await dogApiClient.getRandomImage();
    await telegramAdapter.sendPhoto(chatId, imageUrl);
  },
};
