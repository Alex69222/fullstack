export const dogPresenter = {
  serviceUnavailable() {
    return 'Сервис фотографий собак временно недоступен. Попробуйте позже.';
  },

  nextDogButton() {
    return {
      text: 'Ещё пёсик',
      callback_data: 'dog:next',
    };
  },

  pictureKeyboard() {
    return [[this.nextDogButton()]];
  },
};
