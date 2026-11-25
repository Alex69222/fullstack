// Ключ — chatId, значение — { latitude, longitude, location }: координаты — числа, location — название места или пустая строка.
const userLocations = new Map();

export const usersRepository = {
  async getLocation(chatId) {
    return userLocations.get(chatId);
  },

  async setLocation(chatId, location, expectedLocation) {
    const currentLocation = userLocations.get(chatId);

    // Фоновое дополнение не должно перезаписывать более новые координаты.
    if (
      expectedLocation
      && (
        currentLocation?.latitude !== expectedLocation.latitude
        || currentLocation?.longitude !== expectedLocation.longitude
      )
    ) {
      return;
    }

    const isUpdate = userLocations.has(chatId);
    userLocations.set(chatId, location);
    return isUpdate;
  },
};
