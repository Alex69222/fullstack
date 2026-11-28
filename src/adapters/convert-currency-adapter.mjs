export const convertCurrencyAdapter = {
  baseUrl: 'https://api.frankfurter.dev/v2/rate',

  async getRate(fromCurrency, toCurrency) {
    const response = await fetch(`${this.baseUrl}/${fromCurrency}/${toCurrency}`);
    return response.json();
  },
};
