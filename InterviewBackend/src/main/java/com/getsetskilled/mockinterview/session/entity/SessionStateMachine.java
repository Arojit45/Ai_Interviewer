package com.getsetskilled.mockinterview.session.entity;

import com.getsetskilled.mockinterview.common.exception.InvalidStateTransitionException;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

public final class SessionStateMachine {

    private static final Map<SessionStatus, Set<SessionStatus>> ALLOWED_TRANSITIONS =
            new EnumMap<>(SessionStatus.class);

    static {
        ALLOWED_TRANSITIONS.put(SessionStatus.CREATED, EnumSet.of(
                SessionStatus.IN_PROGRESS,
                SessionStatus.CANCELLED,
                SessionStatus.FAILED
        ));
        ALLOWED_TRANSITIONS.put(SessionStatus.IN_PROGRESS, EnumSet.of(
                SessionStatus.EVALUATION_PENDING,
                SessionStatus.COMPLETED,
                SessionStatus.CANCELLED,
                SessionStatus.FAILED
        ));
        ALLOWED_TRANSITIONS.put(SessionStatus.EVALUATION_PENDING, EnumSet.of(
                SessionStatus.COMPLETED,
                SessionStatus.CANCELLED,
                SessionStatus.FAILED
        ));
        ALLOWED_TRANSITIONS.put(SessionStatus.COMPLETED, EnumSet.noneOf(SessionStatus.class));
        ALLOWED_TRANSITIONS.put(SessionStatus.CANCELLED, EnumSet.noneOf(SessionStatus.class));
        ALLOWED_TRANSITIONS.put(SessionStatus.FAILED, EnumSet.of(
                SessionStatus.EVALUATION_PENDING
        ));
    }

    private SessionStateMachine() {}

    public static boolean canTransition(SessionStatus from, SessionStatus to) {
        if (from == null || to == null) {
            return false;
        }
        return ALLOWED_TRANSITIONS.getOrDefault(from, Set.of()).contains(to);
    }

    public static void assertTransition(SessionStatus from, SessionStatus to) {
        if (!canTransition(from, to)) {
            throw new InvalidStateTransitionException(
                    String.format("Invalid session state transition from %s to %s", from, to));
        }
    }

    public static boolean isTerminal(SessionStatus status) {
        return status == SessionStatus.COMPLETED || status == SessionStatus.CANCELLED;
    }
}
