// Хранимые данные: Map<chatId, { latitude: number, longitude: number, location: string }>.
// location — название места или пустая строка.
const userLocations = new Map();

export const locationRepository = {
  async getLocation(chatId) {
    return userLocations.get(chatId);
  },

  async setLocation(chatId, location) {
    const isUpdate = userLocations.has(chatId);
    userLocations.set(chatId, location);
    return isUpdate;
  },
};
