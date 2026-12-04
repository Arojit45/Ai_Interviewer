import { VOICE_STATES } from '../../constants/interview';

export const initialVoiceMachineState = {
  status: VOICE_STATES.IDLE,
  error: null,
  permissionDenied: false,
};

export function voiceStateReducer(state, action) {
  switch (action.type) {
    case 'RESET':
      return { ...initialVoiceMachineState };

    case 'START_SPEAKING':
      if (state.status === VOICE_STATES.PROCESSING) return state;
      return {
        ...state,
        status: VOICE_STATES.SPEAKING,
        error: null,
      };

    case 'FINISH_SPEAKING':
      if (state.status !== VOICE_STATES.SPEAKING) return state;
      return {
        ...state,
        status: action.hasTranscript ? VOICE_STATES.REVIEWING : VOICE_STATES.IDLE,
      };

    case 'START_LISTENING':
      if (state.status === VOICE_STATES.PROCESSING || state.status === VOICE_STATES.LISTENING) {
        return state;
      }
      return {
        status: VOICE_STATES.LISTENING,
        error: null,
        permissionDenied: false,
      };

    case 'STOP_LISTENING':
      if (state.status !== VOICE_STATES.LISTENING) return state;
      return {
        ...state,
        status: action.hasTranscript ? VOICE_STATES.REVIEWING : VOICE_STATES.IDLE,
      };

    case 'ENTER_REVIEWING':
      if (state.status === VOICE_STATES.LISTENING || state.status === VOICE_STATES.PROCESSING) {
        return state;
      }
      return {
        ...state,
        status: action.hasTranscript ? VOICE_STATES.REVIEWING : VOICE_STATES.IDLE,
        error: null,
      };

    case 'BEGIN_PROCESSING':
      if (state.status === VOICE_STATES.LISTENING || state.status === VOICE_STATES.PROCESSING) {
        return state;
      }
      return {
        ...state,
        status: VOICE_STATES.PROCESSING,
        error: null,
      };

    case 'COMPLETE_INTERVIEW':
      return {
        status: VOICE_STATES.COMPLETED,
        error: null,
        permissionDenied: false,
      };

    case 'ERROR':
      return {
        status: VOICE_STATES.ERROR,
        error: action.message || 'Voice interaction failed.',
        permissionDenied: Boolean(action.permissionDenied),
      };

    case 'CLEAR_ERROR':
      return {
        ...state,
        status: action.hasTranscript ? VOICE_STATES.REVIEWING : VOICE_STATES.IDLE,
        error: null,
      };

    default:
      return state;
  }
}
