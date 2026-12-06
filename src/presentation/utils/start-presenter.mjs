import { commandHelp } from './command-help.mjs';

export const startPresenter = {
  start(userFirstName, commands) {
    const greeting = userFirstName ? `👋 Привет, ${userFirstName}!` : '👋 Привет!';
    const examples = commands
      .map((command) => commandHelp.get(command))
      .filter(Boolean)
      .map(({ example, format }) => example ?? format)
      .join('\n');

    return `${greeting} Я умею конвертировать валюты, показывать погоду, шутить, присылать фото собак и случайные факты.\nПопробуй, например:\n${examples}`;
  },
};
