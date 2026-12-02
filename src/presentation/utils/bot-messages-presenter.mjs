import { commandHelp } from './command-help.mjs';

export const botMessagesPresenter = {
  apiError() {
    return 'Произошла не зависящая от нас ошибка. Попробуйте повторить попытку позже.';
  },

  availableCommands(commands, userFirstName) {
    const greeting = userFirstName ? `👋 Привет, ${userFirstName}!` : '👋 Привет!';
    const helpText = commands
      .map((command) => commandHelp.get(command))
      .filter(Boolean)
      .map(({ format, description, example }) => `${format} — ${description}.\nНапример: ${example}`)
      .join('\n');

    return {
      text: `${greeting} Вот что я умею:\n${helpText}`,
      keyboard: commands.map((command) => [command]),
    };
  },
};
