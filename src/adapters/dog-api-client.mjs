export const dogApiClient = {
  baseUrl: 'https://dog.ceo/api',

  async getRandomImage() {
    const response = await fetch(`${this.baseUrl}/breeds/image/random`);
    const { message } = await response.json();
    return message;
  },
};
