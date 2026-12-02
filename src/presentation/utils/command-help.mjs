import { commands } from '../../application/commands.mjs';

export const commandHelp = new Map([
  [commands.convert, {
    format: `${commands.convert} <сумма> <из валюты> <в валюту>`,
    description: 'конвертация валют',
    example: `${commands.convert} 100 USD EUR`,
  }],
]);
