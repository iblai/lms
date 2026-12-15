import { describe, it, expect } from 'vitest';
import mentorSlice, { setMentorAgentReady, selectMentorAgentReady } from '../mentor-slice';

describe('mentorSlice', () => {
  it('starts with agentReady=false', () => {
    const state = mentorSlice.reducer(undefined, { type: '@@INIT' });
    expect(state).toEqual({ agentReady: false });
  });

  it('toggles agentReady via setMentorAgentReady', () => {
    const ready = mentorSlice.reducer({ agentReady: false }, setMentorAgentReady(true));
    expect(ready.agentReady).toBe(true);
    expect(mentorSlice.reducer(ready, setMentorAgentReady(false)).agentReady).toBe(false);
  });

  it('selectMentorAgentReady reads the slice from the root state', () => {
    expect(selectMentorAgentReady({ mentor: { agentReady: true } } as any)).toBe(true);
  });

  it('ignores unknown actions and returns existing state unchanged', () => {
    const prev = { agentReady: true };
    const next = mentorSlice.reducer(prev, { type: 'something/unrelated' });
    expect(next).toBe(prev);
  });

  it('setMentorAgentReady has the expected action shape', () => {
    expect(setMentorAgentReady(true)).toEqual({
      type: 'mentor/setMentorAgentReady',
      payload: true,
    });
  });
});
