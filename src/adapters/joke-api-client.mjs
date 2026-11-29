export const jokeApiClient = {
  baseUrl: 'https://v2.jokeapi.dev',

  async getJoke(category = 'Any') {
    try {
      const response = await fetch(`${this.baseUrl}/joke/${category}?safe-mode`);

      if (!response.ok) {
        throw new Error(`Ошибка HTTP: ${response.status}`);
      }

      const body = await response.json();

      if (body.error === true) {
        throw new Error(body.message);
      }

      return body;
    } catch {
      return { error: true };
    }
  },

  async getCategories() {
    try {
      const response = await fetch(`${this.baseUrl}/categories`);

      if (!response.ok) {
        throw new Error(`Ошибка HTTP: ${response.status}`);
      }

      const body = await response.json();

      if (body.error === true) {
        throw new Error(body.message);
      }

      return body.categories;
    } catch {
      return { error: true };
    }
  },
};
