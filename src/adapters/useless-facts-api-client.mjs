export const uselessFactsApiClient = {
  baseUrl: 'https://uselessfacts.jsph.pl/api/v2/facts',

  async getRandomFact() {
    try {
      const response = await fetch(`${this.baseUrl}/random`);
      const body = await response.json();

      if (!response.ok) {
        throw body;
      }

      return body.text;
    } catch {
      return { error: true, reason: 'serviceUnavailable' };
    }
  },
};
