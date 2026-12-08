export const jokeApiClient = {
  baseUrl: 'https://v2.jokeapi.dev',
  categories: [],

  async getJoke(category = 'Any') {
    try {
      const response = await fetch(`${this.baseUrl}/joke/${encodeURIComponent(category)}?safe-mode`);
      const body = await response.json();
      const isValidJoke = (
        (body?.type === 'single' && body.joke)
        || (body?.type === 'twopart' && body.setup && body.delivery)
      );

      if (!response.ok || body?.error || !isValidJoke) {
        throw body;
      }

      return body;
    } catch (error) {
      return {
        error: true,
        reason: error?.code === 106 ? 'categoryNotFound' : 'serviceUnavailable',
      };
    }
  },

  async getCategories() {
    try {
      const response = await fetch(`${this.baseUrl}/categories`);
      const body = await response.json();

      if (!response.ok || body?.error || !Array.isArray(body?.categories)) {
        throw body;
      }

      this.categories = body.categories;
      return this.categories;
    } catch {
      return { error: true, reason: 'serviceUnavailable' };
    }
  },
};
