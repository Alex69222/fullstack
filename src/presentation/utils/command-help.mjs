import { commands } from '../../application/commands.mjs';

export const commandHelp = new Map([
  [commands.convert, {
    format: `${commands.convert} <сумма> <из валюты> <в валюту>`,
    description: 'конвертация валют',
    example: `${commands.convert} 100 USD EUR`,
  }],
  [commands.weather, {
    format: `${commands.weather} <город>`,
    description: 'погода сейчас',
    example: `${commands.weather} Минск`,
  }],
  [commands.joke, {
    format: `${commands.joke} [категория]`,
    description: 'шутка',
    example: `${commands.joke} programming`,
  }],
  [commands.dog, {
    format: commands.dog,
    description: 'случайное фото собаки',
  }],
  [commands.fact, {
    format: commands.fact,
    description: 'случайный факт',
  }],
]);

export const formatCommandHelp = (commands) => commands
  .map((command) => commandHelp.get(command))
  .filter(Boolean)
  .map(({ format, description, example }) => {
    const text = `${format} — ${description}.`;
    return example ? `${text}\nНапример: ${example}` : text;
  })
  .join('\n\n');
