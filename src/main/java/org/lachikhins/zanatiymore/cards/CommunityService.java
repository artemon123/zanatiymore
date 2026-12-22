// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.cards;

import lombok.RequiredArgsConstructor;
import java.util.*;
import org.springframework.stereotype.Service;
import org.lachikhins.zanatiymore.common.MailDelivery;
import org.lachikhins.zanatiymore.common.exception.*;
import org.lachikhins.zanatiymore.security.AppUserPrincipal;
import org.springframework.http.HttpStatus;
import static org.lachikhins.zanatiymore.cards.Catalog.*;

@Service
@RequiredArgsConstructor
class CommunityService {
    private final CommunityRepository db;
    private final MailDelivery mail;
    private final Map<String,Long> sent=new HashMap<>();

    private synchronized void limit(String key,long seconds){
        long now=System.currentTimeMillis();
        sent.values().removeIf(until->until<=now);
        if(sent.size()>5000||sent.putIfAbsent(key,now+seconds*1000)!=null)
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS,"Подождите перед повторной отправкой");
    }

    void support(AppUserPrincipal user,String ip,String email,String body){
        require(!blank(body)&&body.length()<=3000,"Введите сообщение до 3000 символов");
        limit("mail:"+ip,60);
        String sender=user==null?"Посетитель":"Пользователь №"+user.id()+" · "+user.email()+" · "+user.role();
        mail.send(MailDelivery.ADMIN,"Поддержка",sender+(blank(email)?"":"\nАдрес для ответа: "+email)+"\n\n"+body.strip());
    }

    long visit(){
        return db.registerVisit();
    }

    void event(String kind,String value){
        String label=Objects.toString(value,"").strip().toLowerCase(Locale.ROOT);
        boolean valid=switch(Objects.toString(kind,"")){
            case "visit" -> label.equals("site");
            case "page" -> Set.of("map","editor","support","profile","card","admin").contains(label);
            case "tab" -> Set.of("filters","search","favorites","schedule","preview","home").contains(label);
            case "category" -> LABELS.values().stream().anyMatch(label::equalsIgnoreCase);
            case "search" -> label.matches("[а-яёa-z -]{2,60}");
            default -> false;
        };
        if(valid)db.count(kind,label);
    }
    void comment(long profile,long user,String body){
        require(!blank(body)&&body.length()<=1500,"Введите комментарий до 1500 символов");
        limit("comment:"+user,10);
        if(!db.post(profile,user,body.strip()))throw new NotFoundException("Организация недоступна");
    }
}
