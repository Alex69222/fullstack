// Ключ — chatId, значение — постепенно заполняемый объект,
// например { step: 'amount', from: 'USD', to: 'EUR', prevFrom: 'USD', prevTo: 'EUR' }.
// step может быть 'amount', 'from' или 'to'.
const userCurrencyExchangeState = new Map();

export const currencyExchangeRepository = {
  async getExchangeState(chatId) {
    return userCurrencyExchangeState.get(chatId);
  },

  async setExchangeState(chatId, state) {
    userCurrencyExchangeState.set(chatId, state);
  },
};
