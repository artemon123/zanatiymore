// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.auth;

import org.junit.jupiter.api.Test;
import org.lachikhins.zanatiymore.common.MailDelivery;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import java.util.List;
import static org.mockito.Mockito.*;
import static org.lachikhins.zanatiymore.common.MailDelivery.ADMIN;

class AdminSetupTest {
    private final MailDelivery mail=mock(MailDelivery.class);
    private final JdbcTemplate db=mock(JdbcTemplate.class);
    private final PasswordEncoder passwords=mock(PasswordEncoder.class);
    private final JwtService tokens=mock(JwtService.class);
    private final AdminSetup setup=new AdminSetup(mail,db,null,passwords,tokens);

    @Test void firstStartGeneratesPasswordAndStoresOnlyHash(){
        when(tokens.generateRefreshToken()).thenReturn("sample");
        when(passwords.encode("sample")).thenReturn("encoded");
        setup.provision();
        verify(db).update(contains("INSERT INTO users"),eq(ADMIN),eq("encoded"));
        verify(mail).send(eq(ADMIN),anyString(),contains("sample"));
    }

    @Test void restartNeverResetsPasswordOrPromotesExistingUser(){
        when(db.queryForList(anyString(),eq(String.class),eq(ADMIN)))
                .thenReturn(List.of("ADMIN")).thenReturn(List.of("USER"));
        setup.provision();
        setup.provision();
        verifyNoInteractions(mail,tokens,passwords);
    }
}
