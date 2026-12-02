import { formatCommandHelp } from './command-help.mjs';

export const startPresenter = {
  start(userFirstName, commands) {
    const greeting = userFirstName ? `👋 Привет, ${userFirstName}!` : '👋 Привет!';
    return `${greeting} Вот что я умею:\n\n${formatCommandHelp(commands)}`;
  },
};
