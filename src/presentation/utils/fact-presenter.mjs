export const factPresenter = {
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
