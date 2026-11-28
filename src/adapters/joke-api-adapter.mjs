export const jokeApiAdapter = {
  baseUrl: 'https://v2.jokeapi.dev/joke',

  async getJoke(category = 'Any') {
    const response = await fetch(`${this.baseUrl}/${category}?safe-mode`);
    return response.json();
  },
};
