package com.getsetskilled.mockinterview.common.exception;

import org.springframework.http.HttpStatus;

public class UnauthorizedCandidateException extends ApiException {
    public UnauthorizedCandidateException(String message) {
        super(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED_CANDIDATE", message);
    }
}
