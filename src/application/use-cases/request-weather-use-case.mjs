import { locationRepository } from '../../adapters/database/user-location-repository.mjs';
import { userScenarioRepository } from '../../adapters/database/user-scenario-repository.mjs';
import { telegramAdapter } from '../../adapters/telegram-adapter.mjs';
import { weatherApiClient } from '../../adapters/weather-api-client.mjs';
import { reverseGeoApiClient } from '../../adapters/reverse-geo-api-client.mjs';
import { botMessagesPresenter } from '../../presentation/utils/bot-messages-presenter.mjs';
import { commands } from '../commands.mjs';

export const requestWeatherLocation = async (chatId) => {
  await userScenarioRepository.setScenario(chatId, {
    scenario: commands.weather,
    step: 'waitingForLocation',
  });

  telegramAdapter.sendMessage(chatId, botMessagesPresenter.locationRequired());
};

export const requestWeatherUseCase = async (chatId, location, initialCall) => {
  if (initialCall) {
    await userScenarioRepository.setScenario(chatId, {
      scenario: commands.weather,
    });
  }

  const state = await userScenarioRepository.getScenario(chatId);
  const waitingForLocation = state?.step === 'waitingForLocation';

  if (waitingForLocation && !location) {
    telegramAdapter.sendMessage(chatId, botMessagesPresenter.locationRequired());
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
      await requestWeatherLocation(chatId);
      return;
    }
  }

  const forecast = await weatherApiClient.getForecast(
    userLocation.longitude,
    userLocation.latitude,
  );

  await userScenarioRepository.setScenario(chatId, undefined);

  telegramAdapter.sendMessage(
    chatId,
    botMessagesPresenter.weather({ forecast, location: userLocation.location }),
    [[botMessagesPresenter.changeLocationButton()]],
  );
};
