import { formatCommandHelp } from './command-help.mjs';

export const botMessagesPresenter = {
  apiError() {
    return 'Произошла не зависящая от нас ошибка. Попробуйте повторить попытку позже.';
  },

  availableCommands(commands) {
    return {
      text: `Рад буду помочь, выбери команду:\n\n${formatCommandHelp(commands)}`
    };
  },
};
