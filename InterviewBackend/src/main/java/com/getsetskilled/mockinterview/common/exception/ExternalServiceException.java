package com.getsetskilled.mockinterview.common.exception;

import org.springframework.http.HttpStatus;

public class ExternalServiceException extends ApiException {

    private final boolean retryable;

    public ExternalServiceException(String message, boolean retryable) {
        super(HttpStatus.BAD_GATEWAY, "EXTERNAL_SERVICE_ERROR", message);
        this.retryable = retryable;
    }

    public ExternalServiceException(String message, boolean retryable, Throwable cause) {
        super(HttpStatus.BAD_GATEWAY, "EXTERNAL_SERVICE_ERROR", message, cause);
        this.retryable = retryable;
    }

    public boolean isRetryable() {
        return retryable;
    }
}
