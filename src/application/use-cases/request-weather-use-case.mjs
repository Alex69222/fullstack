import { locationRepository } from '../../adapters/database/user-location-repository.mjs';
import { telegramAdapter } from '../../adapters/telegram-adapter.mjs';
import { weatherApiClient } from '../../adapters/weather-api-client.mjs';
import { reverseGeoApi } from '../../adapters/reverse-geo-api.mjs';
import { botMessagesPresenter } from '../../presentation/bot-messages-presenter.mjs';

export const requestWeatherUseCase = async (chatId, location) => {
  if (location) {
    const reversedGeoLocation = await reverseGeoApi.reverseGeolocation(
      location.longitude,
      location.latitude,
    );

    location = {
      ...location,
      location: [reversedGeoLocation.address?.country, reversedGeoLocation.address?.city]
        .filter(Boolean)
        .join(', '),
    };

    await locationRepository.setLocation(chatId, location);
  }

  const userLocation = location || await locationRepository.getLocation(chatId);

  if (!userLocation) {
    telegramAdapter.sendMessage(chatId, botMessagesPresenter.locationRequired());
    return;
  }

  const forecast = await weatherApiClient.getForecast(
    userLocation.longitude,
    userLocation.latitude,
  );

  telegramAdapter.sendMessage(
    chatId,
    botMessagesPresenter.weather({ forecast, location: userLocation.location }),
  );
};
