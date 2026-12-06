import { commands } from '../../application/commands.mjs';
import { commandHelp } from './command-help.mjs';

export const jokePresenter = {
  invalidRequest() {
    const { example } = commandHelp.get(commands.joke);
    return `🤔 Не понял запрос.\nФормат: ${commands.joke} или ${commands.joke} <категория>\nНапример: ${example}`;
  },

  categoryNotFound(category, categories) {
    const { example } = commandHelp.get(commands.joke);
    const hint = `❌ Не нашёл шуток в категории «${category}».\nФормат: ${commands.joke} или ${commands.joke} <категория>\nНапример: ${example}`;

    return categories
      ? `${hint}\nДоступные категории: ${categories.join(', ')}`
      : hint;
  },

  serviceUnavailable() {
    return '⚠️ Сервис шуток сейчас недоступен, попробуй позже.';
  },

  joke({ type, joke, setup, delivery }) {
    return type === 'single'
      ? `😄 ${joke}`
      : `😄 ${setup}\n\n${delivery}`;
  },
};
