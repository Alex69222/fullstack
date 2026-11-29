export const jokePresenter = {
  serviceUnavailable() {
    return 'Сервис шуток временно недоступен. Попробуйте позже.';
  },

  randomJokeButton() {
    return 'Случайная шутка';
  },

  selectJokeCategoryButton() {
    return 'Выбрать категорию';
  },

  anotherJokeByCategoryButton() {
    return 'Ещё по теме';
  },

  jokeCategoryKeyboard() {
    return [[this.anotherJokeByCategoryButton(), this.selectJokeCategoryButton()]];
  },

  jokeMenu() {
    return {
      text: 'Какую шутку хочешь?',
      keyboard: [[this.randomJokeButton(), this.selectJokeCategoryButton()]],
    };
  },

  jokeCategorySelection(categories) {
    const keyboard = [];

    for (let index = 0; index < categories.length; index += 2) {
      keyboard.push(categories.slice(index, index + 2));
    }

    return {
      text: 'Выбери категорию шутки',
      keyboard,
    };
  },

  invalidJokeCategory() {
    return 'Выбери одну из существующих категорий';
  },

  joke({ type, joke, setup, delivery }) {
    return type === 'single'
      ? joke
      : `${setup}\n\n${delivery}`;
  },
};
