export const jokeApiClient = {
  baseUrl: 'https://v2.jokeapi.dev',

  async getJoke(category = 'Any') {
    const response = await fetch(`${this.baseUrl}/joke/${category}?safe-mode`);
    return response.json();
  },

  async getCategories() {
    const response = await fetch(`${this.baseUrl}/categories`);
    const { categories } = await response.json();
    return categories;
  },
};
