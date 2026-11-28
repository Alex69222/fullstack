export const uselessFactsApiClient = {
  baseUrl: 'https://uselessfacts.jsph.pl/api/v2/facts',

  async getRandomFact() {
    const response = await fetch(`${this.baseUrl}/random`);
    const { text } = await response.json();
    return text;
  },
};
