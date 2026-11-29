export const frankfurterApiClient = {
  baseUrl: 'https://api.frankfurter.dev/v2/rate',

  async getRate(fromCurrency, toCurrency) {
    try {
      const response = await fetch(`${this.baseUrl}/${fromCurrency}/${toCurrency}`);

      if (!response.ok) {
        throw new Error(`Ошибка HTTP: ${response.status}`);
      }

      const body = await response.json();
      console.log(JSON.stringify(body, null, 2));
      return body;
    } catch {
      return { error: true };
    }
  },
};
