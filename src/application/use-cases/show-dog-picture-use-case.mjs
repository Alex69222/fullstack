import { dogApiClient } from '../../adapters/dog-api-client.mjs';
import { telegramAdapter } from '../../adapters/telegram-adapter.mjs';
import { userScenarioRepository } from '../../adapters/database/user-scenario-repository.mjs';
import { dogPresenter } from '../../presentation/utils/dog-presenter.mjs';

export const showDogPictureUseCase = {
  async handle(chatId, messageId) {
    if (messageId === undefined) {
      await userScenarioRepository.setScenario(chatId, undefined);
    }

    const imageUrl = await dogApiClient.getRandomImage();

    if (imageUrl.error === true) {
      await telegramAdapter.sendMessage(chatId, dogPresenter.serviceUnavailable());
      return;
    }

    const keyboard = dogPresenter.pictureKeyboard();

    if (messageId !== undefined) {
      await telegramAdapter.editMessagePhoto(chatId, messageId, imageUrl, keyboard);
      return;
    }

    await telegramAdapter.sendPhoto(chatId, imageUrl, keyboard);
  },
};
