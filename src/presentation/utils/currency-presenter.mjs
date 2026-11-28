export const currencyPresenter = {
  USD: '🇺🇸 USD',
  EUR: '🇪🇺 EUR',
  RUB: '🇷🇺 RUB',
  GBP: '🇬🇧 GBP',
  CNY: '🇨🇳 CNY',
};

export const getCurrencyCode = (text) =>
  Object.entries(currencyPresenter).find(([, label]) => label === text)?.[0];
