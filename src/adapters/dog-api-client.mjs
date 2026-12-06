export const dogApiClient = {
  baseUrl: 'https://dog.ceo/api',

  async getRandomImage() {
    try {
      const response = await fetch(`${this.baseUrl}/breeds/image/random`);
      const body = await response.json();

      if (!response.ok || body.status !== 'success') {
        throw body;
      }

      return body.message;
    } catch {
      return { error: true, reason: 'serviceUnavailable' };
    }
  },
};
