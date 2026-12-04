package com.getsetskilled.mockinterview.common.exception;

import com.getsetskilled.mockinterview.common.observability.InterviewMetrics;
import com.getsetskilled.mockinterview.common.response.ApiErrorResponse;
import com.getsetskilled.mockinterview.common.response.ApiErrorResponse.FieldErrorDetail;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingRequestHeaderException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    private final InterviewMetrics metrics;

    public GlobalExceptionHandler(InterviewMetrics metrics) {
        this.metrics = metrics;
    }

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<ApiErrorResponse> handleApiException(ApiException ex, HttpServletRequest request) {
        int status = ex.getStatus().value();
        metrics.recordApiError(ex.getErrorCode(), status);
        if (ex.getStatus().is5xxServerError()) {
            log.error("API 5xx exception code={} path={} correlationId={} detail={}",
                    ex.getErrorCode(), request.getRequestURI(), correlationId(), ex.getMessage(), ex);
            return ResponseEntity.status(ex.getStatus())
                    .body(ApiErrorResponse.of(
                            ex.getErrorCode(),
                            "We're having trouble completing this request right now. Please try again shortly.",
                            List.of(),
                            correlationId(),
                            request.getRequestURI()
                    ));
        }
        log.warn("API exception code={} status={} path={} message={}",
                ex.getErrorCode(), status, request.getRequestURI(), ex.getMessage());
        return ResponseEntity.status(ex.getStatus())
                .body(ApiErrorResponse.of(
                        ex.getErrorCode(),
                        ex.getMessage(),
                        List.of(),
                        correlationId(),
                        request.getRequestURI()
                ));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiErrorResponse> handleMethodArgumentNotValid(
            MethodArgumentNotValidException ex,
            HttpServletRequest request
    ) {
        List<FieldErrorDetail> fieldErrors = ex.getBindingResult().getFieldErrors().stream()
                .map(err -> new FieldErrorDetail(err.getField(), err.getDefaultMessage()))
                .toList();
        metrics.recordApiError("VALIDATION_ERROR", HttpStatus.BAD_REQUEST.value());
        return ResponseEntity.badRequest().body(ApiErrorResponse.of(
                "VALIDATION_ERROR",
                "Request validation failed",
                fieldErrors,
                correlationId(),
                request.getRequestURI()
        ));
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ApiErrorResponse> handleConstraintViolation(
            ConstraintViolationException ex,
            HttpServletRequest request
    ) {
        List<FieldErrorDetail> fieldErrors = ex.getConstraintViolations().stream()
                .map(v -> new FieldErrorDetail(v.getPropertyPath().toString(), v.getMessage()))
                .toList();
        metrics.recordApiError("VALIDATION_ERROR", HttpStatus.BAD_REQUEST.value());
        return ResponseEntity.badRequest().body(ApiErrorResponse.of(
                "VALIDATION_ERROR",
                "Request constraint violation",
                fieldErrors,
                correlationId(),
                request.getRequestURI()
        ));
    }

    @ExceptionHandler({
            HttpMessageNotReadableException.class,
            MethodArgumentTypeMismatchException.class,
            MissingRequestHeaderException.class
    })
    public ResponseEntity<ApiErrorResponse> handleBadRequest(Exception ex, HttpServletRequest request) {
        metrics.recordApiError("BAD_REQUEST", HttpStatus.BAD_REQUEST.value());
        return ResponseEntity.badRequest().body(ApiErrorResponse.of(
                "BAD_REQUEST",
                "Malformed request payload or parameter",
                List.of(),
                correlationId(),
                request.getRequestURI()
        ));
    }

    @ExceptionHandler({OptimisticLockingFailureException.class, DataIntegrityViolationException.class})
    public ResponseEntity<ApiErrorResponse> handleConcurrencyConflict(Exception ex, HttpServletRequest request) {
        metrics.recordApiError("CONCURRENT_MODIFICATION", HttpStatus.CONFLICT.value());
        log.warn("Persistence conflict path={} correlationId={} type={}",
                request.getRequestURI(), correlationId(), ex.getClass().getSimpleName());
        return ResponseEntity.status(HttpStatus.CONFLICT).body(ApiErrorResponse.of(
                "CONFLICT",
                "This update conflicted with another recent change. Please refresh and try again.",
                List.of(),
                correlationId(),
                request.getRequestURI()
        ));
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ApiErrorResponse> handleNotFound(NoResourceFoundException ex, HttpServletRequest request) {
        metrics.recordApiError("NOT_FOUND", HttpStatus.NOT_FOUND.value());
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiErrorResponse.of(
                "NOT_FOUND",
                "Endpoint not found",
                List.of(),
                correlationId(),
                request.getRequestURI()
        ));
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ApiErrorResponse> handleMethodNotSupported(
            HttpRequestMethodNotSupportedException ex,
            HttpServletRequest request
    ) {
        metrics.recordApiError("METHOD_NOT_ALLOWED", HttpStatus.METHOD_NOT_ALLOWED.value());
        return ResponseEntity.status(HttpStatus.METHOD_NOT_ALLOWED).body(ApiErrorResponse.of(
                "METHOD_NOT_ALLOWED",
                "HTTP method not supported for this endpoint",
                List.of(),
                correlationId(),
                request.getRequestURI()
        ));
    }

    @ExceptionHandler(HttpMediaTypeNotSupportedException.class)
    public ResponseEntity<ApiErrorResponse> handleUnsupportedMediaType(
            HttpMediaTypeNotSupportedException ex,
            HttpServletRequest request
    ) {
        metrics.recordApiError("UNSUPPORTED_MEDIA_TYPE", HttpStatus.UNSUPPORTED_MEDIA_TYPE.value());
        return ResponseEntity.status(HttpStatus.UNSUPPORTED_MEDIA_TYPE).body(ApiErrorResponse.of(
                "UNSUPPORTED_MEDIA_TYPE",
                "Unsupported content type",
                List.of(),
                correlationId(),
                request.getRequestURI()
        ));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiErrorResponse> handleUnexpected(Exception ex, HttpServletRequest request) {
        metrics.recordApiError("INTERNAL_ERROR", HttpStatus.INTERNAL_SERVER_ERROR.value());
        log.error("Unhandled exception path={} correlationId={}",
                request.getRequestURI(), correlationId(), ex);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(ApiErrorResponse.of(
                "INTERNAL_ERROR",
                "Something went wrong on our side. Please try again in a moment.",
                List.of(),
                correlationId(),
                request.getRequestURI()
        ));
    }

    private String correlationId() {
        return MDC.get("correlationId");
    }
}
