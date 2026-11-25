export const reverseGeoApi = {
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
    return response.json();
  },
};
