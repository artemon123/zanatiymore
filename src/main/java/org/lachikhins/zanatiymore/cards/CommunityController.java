// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.cards;

import lombok.RequiredArgsConstructor;
import java.util.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.lachikhins.zanatiymore.security.*;
import org.lachikhins.zanatiymore.common.exception.ForbiddenException;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
class CommunityController {
    private final CommunityRepository db;
    private final CommunityService service;
    record Feedback(@Email @Size(max=255) String email,String body){}
    record Event(String kind,String label){}
    record Visitors(long total){}
    record Comment(String body){}

    @PostMapping("/support") @ResponseStatus(HttpStatus.NO_CONTENT)
    void support(@AuthenticationPrincipal AppUserPrincipal user,@RequestBody @Valid Feedback data,HttpServletRequest request){
        if(user==null && request.getHeader("Authorization")!=null)
            throw new org.lachikhins.zanatiymore.common.exception.UnauthorizedException("Войдите повторно или отправьте как гость");
        service.support(user,request.getRemoteAddr(),data.email(),data.body());
    }
    @PostMapping("/visitors")
    Visitors visit(){
        return new Visitors(service.visit());
    }

    @PostMapping("/events") @ResponseStatus(HttpStatus.NO_CONTENT)
    void event(@RequestBody Event e){service.event(e.kind(),e.label());}

    @GetMapping("/profiles/{id}")
    Map<String,Object> profile(@PathVariable long id){return db.profile(id);}
    @PostMapping("/profiles/{id}/comments") @ResponseStatus(HttpStatus.NO_CONTENT)
    void post(@PathVariable long id,@RequestBody Comment c){service.comment(id,SecurityUtils.currentUserId(),c.body());}

    private void admin(){
        if(!"ADMIN".equals(SecurityUtils.currentRole()))throw new ForbiddenException("Доступ только администратору");
    }
    @GetMapping("/admin")
    Map<String,Object> stats(){admin();return db.dashboard();}
    @GetMapping("/admin/comments")
    List<Map<String,Object>> comments(@RequestParam(defaultValue="9223372036854775807") long before){
        admin();return db.comments(null,before);
    }
    @DeleteMapping("/admin/comments/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    void remove(@PathVariable long id){admin();db.delete(id);}
}
