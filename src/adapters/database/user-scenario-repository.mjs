// Ключ — chatId, значение — текущий сценарий пользователя.
const userScenarios = new Map();

export const userScenarioRepository = {
  async getScenario(chatId) {
    return userScenarios.get(chatId);
  },

  async setScenario(chatId, scenario) {
    userScenarios.set(chatId, scenario);
  },
};
