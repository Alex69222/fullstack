export const weatherApiClient = {
  baseUrl: 'https://api.open-meteo.com/v1/forecast',

  async getForecast(longitude, latitude) {
    const url = new URL(this.baseUrl);
    url.searchParams.set('longitude', longitude);
    url.searchParams.set('latitude', latitude);
    url.searchParams.set(
      'current',
      'temperature_2m,rain,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m',
    );
    url.searchParams.set('wind_speed_unit', 'ms');
    url.searchParams.set('timezone', 'auto');

    try {
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`Ошибка HTTP: ${response.status}`);
      }

      return await response.json();
    } catch {
      return { error: true };
    }
  },
};
