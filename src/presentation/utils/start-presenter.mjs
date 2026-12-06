import { commandHelp } from './command-help.mjs';

export const startPresenter = {
  start(userFirstName, commands) {
    const greeting = userFirstName ? `👋 Привет, ${userFirstName}!` : '👋 Привет!';
    const examples = commands
      .map((command) => commandHelp.get(command))
      .filter(Boolean)
      .map(({ example }) => example)
      .join('\n');

    return `${greeting} Я умею конвертировать валюты, показывать погоду, шутить и присылать фото собак.\nПопробуй, например:\n${examples}`;
  },
};
