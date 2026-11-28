import { scenarios } from '../application/scenarios.mjs';
import { botMessagesPresenter } from './bot-messages-presenter.mjs';

export const parseScenarioRequest = (text) => {
  const scenario = Object.values(scenarios).find(
    (scenario) => text === `/${scenario}`,
  );

  if (scenario !== undefined) {
    return {
      scenario,
      isStart: true,
      useSavedLocation: scenario === scenarios.weather,
    };
  }

  if (text === botMessagesPresenter.changeLocationButton()) {
    return {
      scenario: scenarios.weather,
      isStart: false,
      useSavedLocation: false,
    };
  }

  return undefined;
};
