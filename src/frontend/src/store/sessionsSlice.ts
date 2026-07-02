import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Session } from '../types';

interface SessionsState {
  sessions: Session[];
  currentSession: Session | null;
  loading: boolean;
  error: string | null;
}

const initialState: SessionsState = {
  sessions: [],
  currentSession: null,
  loading: false,
  error: null
};

const sessionsSlice = createSlice({
  name: 'sessions',
  initialState,
  reducers: {
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    setSessions: (state, action: PayloadAction<Session[]>) => {
      state.sessions = action.payload;
      state.loading = false;
    },
    addSession: (state, action: PayloadAction<Session>) => {
      state.sessions.unshift(action.payload);
    },
    updateSession: (state, action: PayloadAction<Session>) => {
      const index = state.sessions.findIndex(s => s.sessionId === action.payload.sessionId);
      if (index !== -1) {
        state.sessions[index] = action.payload;
      }
      if (state.currentSession?.sessionId === action.payload.sessionId) {
        state.currentSession = action.payload;
      }
    },
    setCurrentSession: (state, action: PayloadAction<Session | null>) => {
      state.currentSession = action.payload;
    },
    removeSession: (state, action: PayloadAction<string>) => {
      state.sessions = state.sessions.filter(s => s.sessionId !== action.payload);
    }
  }
});

export const { setLoading, setError, setSessions, addSession, updateSession, setCurrentSession, removeSession } = sessionsSlice.actions;
export default sessionsSlice.reducer;
