import { telegramAdapter } from '../../adapters/telegram-adapter.mjs';
import { weatherApiClient } from '../../adapters/weather-api-client.mjs';
import { weatherPresenter } from '../../presentation/utils/weather-presenter.mjs';

export const weatherUseCase = {
  async handle(chatId, text) {
    const city = text.trim().split(/\s+/).slice(1).join(' ');

    if (!city) {
      await telegramAdapter.sendMessage(chatId, weatherPresenter.cityRequired());
      return;
    }

    const forecast = await weatherApiClient.getForecast(city);

    if (forecast.error) {
      if (forecast.city) {
        await telegramAdapter.sendMessage(chatId, weatherPresenter.cityNotFound(forecast.city));
        return;
      }

      await telegramAdapter.sendMessage(chatId, weatherPresenter.serviceUnavailable());
      return;
    }

    await telegramAdapter.sendMessage(chatId, weatherPresenter.weather(forecast));
  },
};
