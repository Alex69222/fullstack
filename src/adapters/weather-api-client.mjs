import { WEATHER_API_KEY } from '../token.mjs';

export const weatherApiClient = {
  baseUrl: 'https://api.weatherapi.com/v1/current.json',

  async getForecast(city) {
    const url = new URL(this.baseUrl);
    url.searchParams.set('key', WEATHER_API_KEY);
    url.searchParams.set('q', city);
    url.searchParams.set('lang', 'ru');

    try {
      const response = await fetch(url);
      const body = await response.json();

      if (response.status === 400 && body.error?.code === 1006) {
        return { error: true, reason: 'cityNotFound', city };
      }

      if (!response.ok) {
        throw new Error(`Ошибка HTTP: ${response.status}`);
      }

      return body;
    } catch (error){
      console.log(error)
      return { error: true, reason: 'serviceUnavailable' };
    }
  },
};
