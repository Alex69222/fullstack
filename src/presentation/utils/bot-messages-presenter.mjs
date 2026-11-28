export const botMessagesPresenter = {
  availableCommands(commands) {
    return {
      text: 'Братишка, вот что я могу',
      keyboard: commands.map((command) => [`/${command}`]),
    };
  },

  echo(text) {
    return `Ха-ха, я за тобой повторяю: ${text}`;
  },

  commandUsed(command) {
    return `Ты использовал команду ${command}`;
  },
};
