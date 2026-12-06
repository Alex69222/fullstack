import { dogApiClient } from '../../adapters/dog-api-client.mjs';
import { telegramAdapter } from '../../adapters/telegram-adapter.mjs';
import { dogPresenter } from '../../presentation/utils/dog-presenter.mjs';

export const dogUseCase = {
  async execute({ chatId }) {
    const photoUrl = await dogApiClient.getRandomImage();

    if (photoUrl.error) {
      await telegramAdapter.sendMessage(chatId, dogPresenter.serviceUnavailable());
      return;
    }

    const photoResult = await telegramAdapter.sendPhoto(chatId, photoUrl);

    if (photoResult.error) {
      await telegramAdapter.sendMessage(chatId, dogPresenter.photoSendFailed());
    }
  },
};
