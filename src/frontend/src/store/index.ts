import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice';
import sessionsReducer from './sessionsSlice';
import streakReducer from './streakSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    sessions: sessionsReducer,
    streak: streakReducer
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false
    })
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
