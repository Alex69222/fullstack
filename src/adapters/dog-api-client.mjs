export const dogApiClient = {
  baseUrl: 'https://dog.ceo/api',

  async getRandomImage() {
    try {
      const response = await fetch(`${this.baseUrl}/breeds/image/random`);

      if (!response.ok) {
        throw new Error(`Ошибка HTTP: ${response.status}`);
      }

      const { message } = await response.json();
      return message;
    } catch {
      return { error: true };
    }
  },
};
