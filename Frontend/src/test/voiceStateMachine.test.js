import { describe, expect, it } from 'vitest';
import { VOICE_STATES } from '../constants/interview';
import {
  initialVoiceMachineState,
  voiceStateReducer,
} from '../features/voice-agent/voiceStateMachine';

describe('voiceStateReducer', () => {
  it('transitions cleanly through speaking, listening, reviewing, processing, and completed', () => {
    let state = initialVoiceMachineState;
    expect(state.status).toBe(VOICE_STATES.IDLE);

    state = voiceStateReducer(state, { type: 'START_SPEAKING' });
    expect(state.status).toBe(VOICE_STATES.SPEAKING);

    state = voiceStateReducer(state, { type: 'FINISH_SPEAKING', hasTranscript: false });
    expect(state.status).toBe(VOICE_STATES.IDLE);

    state = voiceStateReducer(state, { type: 'START_LISTENING' });
    expect(state.status).toBe(VOICE_STATES.LISTENING);

    // Cannot begin processing while still listening
    const blockedProcessing = voiceStateReducer(state, { type: 'BEGIN_PROCESSING' });
    expect(blockedProcessing.status).toBe(VOICE_STATES.LISTENING);

    state = voiceStateReducer(state, { type: 'STOP_LISTENING', hasTranscript: true });
    expect(state.status).toBe(VOICE_STATES.REVIEWING);

    state = voiceStateReducer(state, { type: 'BEGIN_PROCESSING' });
    expect(state.status).toBe(VOICE_STATES.PROCESSING);

    state = voiceStateReducer(state, { type: 'COMPLETE_INTERVIEW' });
    expect(state.status).toBe(VOICE_STATES.COMPLETED);
  });

  it('handles microphone permission errors and clears cleanly while preserving transcript', () => {
    let state = voiceStateReducer(initialVoiceMachineState, { type: 'START_LISTENING' });
    state = voiceStateReducer(state, {
      type: 'ERROR',
      message: 'Microphone permission denied',
      permissionDenied: true,
    });
    expect(state.status).toBe(VOICE_STATES.ERROR);
    expect(state.permissionDenied).toBe(true);

    state = voiceStateReducer(state, { type: 'CLEAR_ERROR', hasTranscript: true });
    expect(state.status).toBe(VOICE_STATES.REVIEWING);
    expect(state.error).toBeNull();
  });
});
