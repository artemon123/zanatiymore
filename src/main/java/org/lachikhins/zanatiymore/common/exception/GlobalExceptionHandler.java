// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.common.exception;

import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {
    @ExceptionHandler(org.springframework.web.multipart.MaxUploadSizeExceededException.class)
    public ResponseEntity<org.lachikhins.zanatiymore.common.api.ApiError> tooLarge(Exception ex,HttpServletRequest req) {
        return build(HttpStatus.PAYLOAD_TOO_LARGE,"File too large","Обработанное фото превышает 4 МБ",req,Map.of());
    }


    @ExceptionHandler(ApiException.class)
    public ResponseEntity<org.lachikhins.zanatiymore.common.api.ApiError> handleApi(ApiException ex, HttpServletRequest req) {
        return build(ex.getStatus(), ex.getStatus().getReasonPhrase(), ex.getMessage(), req, Map.of());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<org.lachikhins.zanatiymore.common.api.ApiError> handleValidation(MethodArgumentNotValidException ex, HttpServletRequest req) {
        Map<String, String> fields = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors()
                .forEach(e -> fields.putIfAbsent(e.getField(), e.getDefaultMessage()));
        return build(HttpStatus.BAD_REQUEST, "Validation failed", "Check request fields", req, fields);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<org.lachikhins.zanatiymore.common.api.ApiError> handleAccessDenied(AccessDeniedException ex, HttpServletRequest req) {
        return build(HttpStatus.FORBIDDEN, "Forbidden", "Access denied", req, Map.of());
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<org.lachikhins.zanatiymore.common.api.ApiError> handleDataIntegrity(DataIntegrityViolationException ex, HttpServletRequest req) {
        return build(HttpStatus.CONFLICT, "Conflict", "Data conflict or unique constraint violation", req, Map.of());
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<org.lachikhins.zanatiymore.common.api.ApiError> handleGeneric(Exception ex, HttpServletRequest req) {
        log.error("Unhandled exception", ex);
        return build(HttpStatus.INTERNAL_SERVER_ERROR, "Internal Server Error", "Unexpected error", req, Map.of());
    }

    private ResponseEntity<org.lachikhins.zanatiymore.common.api.ApiError> build(
            HttpStatus status, String error, String message, HttpServletRequest req, Map<String, String> fields) {
        var body = new org.lachikhins.zanatiymore.common.api.ApiError(
                Instant.now(), status.value(), error, message, req.getRequestURI(), fields);
        return ResponseEntity.status(status).body(body);
    }
}
