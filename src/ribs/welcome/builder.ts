import { WelcomeInteractor } from './interactor';
export const buildWelcome = (start: () => void) => new WelcomeInteractor(start);
