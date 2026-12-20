// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.auth;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.lachikhins.zanatiymore.common.MailDelivery;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;
import java.util.concurrent.CompletableFuture;
import static org.lachikhins.zanatiymore.common.MailDelivery.ADMIN;

@Component
@Slf4j
@RequiredArgsConstructor
class AdminSetup {
    private final MailDelivery mail;
    private final JdbcTemplate db;
    private final TransactionTemplate transactions;
    private final PasswordEncoder passwords;
    private final JwtService tokens;

    @EventListener(ApplicationReadyEvent.class)
    void start(){
        CompletableFuture.runAsync(()->{
            try{transactions.executeWithoutResult(status->provision());}
            catch(RuntimeException e){log.warn("Не удалось создать администратора. Проверьте SMTP и БД, затем перезапустите сервер.");}
        });
    }

    void provision(){
        db.execute("SELECT pg_advisory_xact_lock(13498177)");
        var roles=db.queryForList("SELECT role FROM users WHERE lower(email)=? FOR UPDATE",String.class,ADMIN);
        if(roles.contains("ADMIN"))return;
        if(!roles.isEmpty()){
            log.warn("Адрес администратора занят. Требуется проверка существующего аккаунта владельцем БД.");
            return;
        }
        String password=tokens.generateRefreshToken();
        db.update("INSERT INTO users(email,role,password_hash) VALUES (?,'ADMIN',?)",ADMIN,passwords.encode(password));
        mail.send(ADMIN,"Море занятий · вход","Ваш пароль администратора для входа в /admin\n"+password);
    }
}
