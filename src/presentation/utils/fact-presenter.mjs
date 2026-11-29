export const factPresenter = {
  serviceUnavailable() {
    return 'Сервис фактов временно недоступен. Попробуйте позже.';
  },

  nextFactButton() {
    return {
      text: 'Ещё факт',
      callback_data: 'fact:next',
    };
  },

  fact(text) {
    return {
      text,
      keyboard: [[this.nextFactButton()]],
    };
  },
};
