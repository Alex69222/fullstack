export const reverseGeoApiClient = {
  baseUrl: 'https://nominatim.openstreetmap.org/reverse',

  async reverseGeolocation(longitude, latitude) {
    const url = new URL(this.baseUrl);
    url.searchParams.set('lon', longitude);
    url.searchParams.set('lat', latitude);
    url.searchParams.set('format', 'json');
    url.searchParams.set('accept-language', 'ru');

    const response = await fetch(url, {
      headers: { 'User-Agent': 'fullstack-incubator-weather-bot' },
    });

    if (!response.ok) {
      throw new Error(`Ошибка HTTP: ${response.status}`);
    }

    return response.json();
  },

  async getCountryAndCity(longitude, latitude) {
    try {
      const reversedGeoLocation = await this.reverseGeolocation(longitude, latitude);

      return {
        country: reversedGeoLocation.address?.country ?? '',
        city: reversedGeoLocation.address?.city ?? '',
      };
    } catch {
      return { country: '', city: '' };
    }
  },
};
