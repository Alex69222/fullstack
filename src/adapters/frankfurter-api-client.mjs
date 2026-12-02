export const frankfurterApiClient = {
  baseUrl: 'https://api.frankfurter.dev/v2/rate',

  async getRate(fromCurrency, toCurrency) {
    try {
      const response = await fetch(`${this.baseUrl}/${fromCurrency}/${toCurrency}`);
      const body = await response.json();

      if (
        response.status === 422 &&
        body.message?.startsWith('invalid currency: ')
      ) {
        return {
          error: true,
          reason: 'invalidCurrency',
          currency: body.message.slice('invalid currency: '.length),
        };
      }

      if (!response.ok) {
        throw response;
      }

      return body;
    } catch (error) {
      console.log(error);
      return { error: true, reason: 'serviceUnavailable' };
    }
  },
};
