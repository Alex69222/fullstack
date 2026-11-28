// Ключ — chatId, значение — состояние активного сценария пользователя.
// Погода: { scenario: 'weather', step: 'waitingForLocation' } — ожидаем геолокацию.
// Конвертация:
// { scenario: 'convert', step: 'from', data: {} } — ожидаем исходную валюту.
// { scenario: 'convert', step: 'to', data: { from: 'USD' } } — ожидаем целевую валюту.
// { scenario: 'convert', step: 'amount', data: { from: 'USD', to: 'EUR' } } — ожидаем сумму.
// undefined — активного сценария нет.
const userScenarios = new Map();

export const userScenarioRepository = {
  async getScenario(chatId) {
    return userScenarios.get(chatId);
  },

  async setScenario(chatId, state) {
    userScenarios.set(chatId, state);
  },
};
