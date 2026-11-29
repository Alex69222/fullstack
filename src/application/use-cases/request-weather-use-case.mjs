import { locationRepository } from '../../adapters/database/user-location-repository.mjs';
import { userScenarioRepository } from '../../adapters/database/user-scenario-repository.mjs';
import { telegramAdapter } from '../../adapters/telegram-adapter.mjs';
import { weatherApiClient } from '../../adapters/weather-api-client.mjs';
import { reverseGeoApiClient } from '../../adapters/reverse-geo-api-client.mjs';
import { weatherPresenter } from '../../presentation/utils/weather-presenter.mjs';
import { commands } from '../commands.mjs';

export const requestWeatherUseCase = {
  async handle(chatId, location, initialCall) {
    if (initialCall) {
      await userScenarioRepository.setScenario(chatId, {
        scenario: commands.weather,
      });
    }

    const state = await userScenarioRepository.getScenario(chatId);
    const waitingForLocation = state?.step === 'waitingForLocation';

    if (waitingForLocation && !location) {
      telegramAdapter.sendMessage(chatId, weatherPresenter.locationRequired());
      return;
    }

    let userLocation;

    if (waitingForLocation) {
      const reversedGeoLocation = await reverseGeoApiClient.reverseGeolocation(
        location.longitude,
        location.latitude,
      );

      userLocation = {
        ...location,
        location: [reversedGeoLocation.address?.country, reversedGeoLocation.address?.city]
          .filter(Boolean)
          .join(', '),
      };

      await locationRepository.setLocation(chatId, userLocation);
    } else {
      userLocation = await locationRepository.getLocation(chatId);

      if (!userLocation) {
        await this.requestLocation(chatId);
        return;
      }
    }

    const forecast = await weatherApiClient.getForecast(
      userLocation.longitude,
      userLocation.latitude,
    );

    await userScenarioRepository.setScenario(chatId, undefined);

    if (forecast.error === true) {
      await telegramAdapter.sendMessage(chatId, weatherPresenter.serviceUnavailable());
      return;
    }

    telegramAdapter.sendMessage(
      chatId,
      weatherPresenter.weather({ forecast, location: userLocation.location }),
      [[weatherPresenter.changeLocationButton()]],
    );
  },

  async requestLocation(chatId) {
    await userScenarioRepository.setScenario(chatId, {
      scenario: commands.weather,
      step: 'waitingForLocation',
    });

    telegramAdapter.sendMessage(chatId, weatherPresenter.locationRequired());
  },
};
