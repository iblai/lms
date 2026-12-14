import { RootState } from '@/lib/store';
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

type MentorState = {
  agentReady: boolean;
};

const initialState: MentorState = {
  agentReady: false,
};

const mentorSlice = createSlice({
  name: 'mentor',
  initialState,
  reducers: {
    setMentorAgentReady: (state, action: PayloadAction<boolean>) => {
      state.agentReady = action.payload;
    },
  },
});

export const { setMentorAgentReady } = mentorSlice.actions;

export default mentorSlice;

export const selectMentorAgentReady = (state: RootState) => state.mentor.agentReady;
