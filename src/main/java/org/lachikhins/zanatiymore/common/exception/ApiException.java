// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.common.exception;

import org.springframework.http.HttpStatus;

public class ApiException extends RuntimeException {

    private final HttpStatus status;

    public ApiException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
