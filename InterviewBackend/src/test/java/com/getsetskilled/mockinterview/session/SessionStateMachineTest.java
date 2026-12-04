package com.getsetskilled.mockinterview.session;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.getsetskilled.mockinterview.common.exception.InvalidStateTransitionException;
import com.getsetskilled.mockinterview.session.entity.SessionStateMachine;
import com.getsetskilled.mockinterview.session.entity.SessionStatus;
import org.junit.jupiter.api.Test;

class SessionStateMachineTest {

    @Test
    void shouldAllowValidLifecycleTransitions() {
        assertThat(SessionStateMachine.canTransition(SessionStatus.CREATED, SessionStatus.IN_PROGRESS)).isTrue();
        assertThat(SessionStateMachine.canTransition(SessionStatus.CREATED, SessionStatus.CANCELLED)).isTrue();
        assertThat(SessionStateMachine.canTransition(SessionStatus.IN_PROGRESS, SessionStatus.EVALUATION_PENDING)).isTrue();
        assertThat(SessionStateMachine.canTransition(SessionStatus.IN_PROGRESS, SessionStatus.COMPLETED)).isTrue();
        assertThat(SessionStateMachine.canTransition(SessionStatus.IN_PROGRESS, SessionStatus.CANCELLED)).isTrue();
        assertThat(SessionStateMachine.canTransition(SessionStatus.EVALUATION_PENDING, SessionStatus.COMPLETED)).isTrue();
        assertThat(SessionStateMachine.canTransition(SessionStatus.EVALUATION_PENDING, SessionStatus.FAILED)).isTrue();
        assertThat(SessionStateMachine.canTransition(SessionStatus.FAILED, SessionStatus.EVALUATION_PENDING)).isTrue();
    }

    @Test
    void shouldRejectInvalidTransitions() {
        assertThatThrownBy(() -> SessionStateMachine.assertTransition(SessionStatus.IN_PROGRESS, SessionStatus.IN_PROGRESS))
                .isInstanceOf(InvalidStateTransitionException.class);
        assertThatThrownBy(() -> SessionStateMachine.assertTransition(SessionStatus.CREATED, SessionStatus.COMPLETED))
                .isInstanceOf(InvalidStateTransitionException.class);
        assertThatThrownBy(() -> SessionStateMachine.assertTransition(SessionStatus.COMPLETED, SessionStatus.IN_PROGRESS))
                .isInstanceOf(InvalidStateTransitionException.class);
        assertThatThrownBy(() -> SessionStateMachine.assertTransition(SessionStatus.COMPLETED, SessionStatus.CANCELLED))
                .isInstanceOf(InvalidStateTransitionException.class);
        assertThatThrownBy(() -> SessionStateMachine.assertTransition(SessionStatus.CANCELLED, SessionStatus.IN_PROGRESS))
                .isInstanceOf(InvalidStateTransitionException.class);
        assertThatThrownBy(() -> SessionStateMachine.assertTransition(SessionStatus.CANCELLED, SessionStatus.EVALUATION_PENDING))
                .isInstanceOf(InvalidStateTransitionException.class);
    }

    @Test
    void shouldIdentifyTerminalStates() {
        assertThat(SessionStateMachine.isTerminal(SessionStatus.COMPLETED)).isTrue();
        assertThat(SessionStateMachine.isTerminal(SessionStatus.CANCELLED)).isTrue();
        assertThat(SessionStateMachine.isTerminal(SessionStatus.IN_PROGRESS)).isFalse();
        assertThat(SessionStateMachine.isTerminal(SessionStatus.EVALUATION_PENDING)).isFalse();
    }
}
