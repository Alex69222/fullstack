import { usersRepository } from '../adapters/in-memory-database.mjs';
import { weatherApiClient } from '../adapters/weather-api-client.mjs';
import { reverseGeoApi } from '../adapters/reverse-geo-api.mjs';

export const application = {
  async getWeather(chatId) {
    const userLocation = await usersRepository.getLocation(chatId);

    if (!userLocation) {
      return null;
    }

    const forecast = await weatherApiClient.getForecast(
      userLocation.longitude,
      userLocation.latitude,
    );

    return { forecast, location: userLocation.location };
  },

  async setUserLocation(chatId, location) {
    const userLocation = { ...location, location: '' };
    const isUpdate = await usersRepository.setLocation(chatId, userLocation);

    void enrichUserLocation(chatId, userLocation);

    return isUpdate;
  },
};

async function enrichUserLocation(chatId, userLocation) {
  try {
    const result = await reverseGeoApi.reverseGeolocation(
      userLocation.longitude,
      userLocation.latitude,
    );
    const location = [result.address?.country, result.address?.city]
      .filter(Boolean)
      .join(', ');

    await usersRepository.setLocation(chatId, { ...userLocation, location }, userLocation);
  } catch {
    // При ошибке геокодирования продолжаем использовать только координаты.
  }
}
