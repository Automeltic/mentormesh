import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Streak, Badge } from '../types';

interface StreakState {
  streak: Streak | null;
  badges: Badge[];
  loading: boolean;
  error: string | null;
}

const initialState: StreakState = {
  streak: null,
  badges: [],
  loading: false,
  error: null
};

const streakSlice = createSlice({
  name: 'streak',
  initialState,
  reducers: {
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
    setStreak: (state, action: PayloadAction<{ streak: Streak; badges: Badge[] }>) => {
      state.streak = action.payload.streak;
      state.badges = action.payload.badges;
      state.loading = false;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    }
  }
});

export const { setLoading, setStreak, setError } = streakSlice.actions;
export default streakSlice.reducer;
