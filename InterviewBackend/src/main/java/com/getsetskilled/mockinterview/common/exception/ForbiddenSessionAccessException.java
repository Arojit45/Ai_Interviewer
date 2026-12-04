package com.getsetskilled.mockinterview.common.exception;

import org.springframework.http.HttpStatus;

public class ForbiddenSessionAccessException extends ApiException {
    public ForbiddenSessionAccessException(String message) {
        super(HttpStatus.FORBIDDEN, "FORBIDDEN_SESSION_ACCESS", message);
    }
}
