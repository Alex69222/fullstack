export const convertCurrencyAdapter = {
  baseUrl: 'https://api.frankfurter.dev/v2/rate',

  async getRate(fromCurrency, toCurrency) {
    const response = await fetch(`${this.baseUrl}/${fromCurrency}/${toCurrency}`);

    const body = await response.json();
    console.log(JSON.stringify(body, null, 2));
    return body;
  },
};
