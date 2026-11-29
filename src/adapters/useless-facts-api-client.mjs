export const uselessFactsApiClient = {
  baseUrl: 'https://uselessfacts.jsph.pl/api/v2/facts',

  async getRandomFact() {
    try {
      const response = await fetch(`${this.baseUrl}/random`);

      if (!response.ok) {
        throw new Error(`Ошибка HTTP: ${response.status}`);
      }

      const { text } = await response.json();
      return text;
    } catch {
      return { error: true };
    }
  },
};
