import { combineReducers, configureStore } from '@reduxjs/toolkit';
import devicesReducer from './devicesSlice';

const rootReducer = combineReducers({
  devices: devicesReducer,
});

export type RootState = ReturnType<typeof rootReducer>;

/** Factory so tests get an isolated store per test. */
export function makeStore(preloadedState?: Partial<RootState>) {
  return configureStore({ reducer: rootReducer, preloadedState });
}

export const store = makeStore();

export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore['dispatch'];
