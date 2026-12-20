// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.cards;

import org.junit.jupiter.api.Test;
import org.lachikhins.zanatiymore.common.exception.*;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.lachikhins.zanatiymore.cards.Catalog.*;

class PublicationTest {
    private static class Store extends CardRepository {
        Store() { super(null,null); }
        long owner;
        Document draft, publication;

        @Override void create(String slug,long id) {
            owner=id;
            draft=new Document(slug,1,false,null);
        }

        @Override List<Document> live() { return publication==null?List.of():List.of(publication); }

        final Set<Long> shared=new HashSet<>();
        @Override Long creator(String slug,boolean lock) {return draft!=null&&draft.slug().equals(slug)?owner:null;}
        @Override Long account(String email) {return Map.of("a@example.org",1L,"b@example.org",2L).get(email);}
        String pending;
        @Override List<Contact> contacts(String slug){return List.of();}
        @Override boolean invite(String slug,long id,String hash){pending=hash;return true;}
        @Override boolean accept(long user,String hash){
            if(user!=2||!hash.equals(pending))return false;
            pending=null;shared.add(user);return true;
        }
        @Override void revoke(String slug,long id) {shared.remove(id);}
        @Override List<Coowner> coowners(String slug) {
            return shared.stream().map(id->new Coowner(id,"b@example.org")).toList();
        }
        @Override List<Document> mine(long id) { return (id==owner||shared.contains(id)) && draft!=null?List.of(draft):List.of(); }

        @Override boolean update(long id,Document doc,String action) {
            if (mine(id).isEmpty() || !draft.slug().equals(doc.slug()) || draft.version()!=doc.version()) return false;
            if (action.equals("hide")) publication=null;
            draft=new Document(doc.slug(),doc.version()+1,publication!=null || action.equals("publish"),doc.card());
            if (action.equals("publish")) publication=draft;
            return true;
        }
    }

    private final CardService service=new CardService(new Store(),
            org.mockito.Mockito.mock(org.lachikhins.zanatiymore.media.MediaRepository.class),false);

    @Test void accessIsPerAccountAndOnlyCreatorCanManageIt() {
        var doc=service.save(1,edit(null,"Занятие"),"save");
        var slug=doc.slug();
        assertThrows(NotFoundException.class,()->service.access(2,slug));
        assertThrows(BadRequestException.class,()->service.grant(1,slug,"a@example.org"));
        assertThrows(BadRequestException.class,()->service.grant(1,slug,"missing@example.org"));
        service.site="https://example.org";
        service.mail=org.mockito.Mockito.mock(org.lachikhins.zanatiymore.common.MailDelivery.class);
        service.tokens=org.mockito.Mockito.mock(org.lachikhins.zanatiymore.auth.JwtService.class);
        org.mockito.Mockito.when(service.tokens.generateRefreshToken()).thenReturn("link");
        org.mockito.Mockito.when(service.tokens.hashToken("link")).thenReturn("hash");
        service.grant(1,slug,"B@example.org");
        assertTrue(service.mine(2).isEmpty());
        assertThrows(BadRequestException.class,()->service.accept(3,"link"));
        service.accept(2,"link");
        assertThrows(BadRequestException.class,()->service.accept(2,"link"));
        assertEquals(1,service.access(1,slug).coowners().size());
        assertFalse(service.access(2,slug).canManage());
        assertThrows(NotFoundException.class,()->service.grant(2,slug,"a@example.org"));
        assertThrows(NotFoundException.class,()->service.revoke(2,slug,1));
        var published=service.save(2,doc,"publish");
        assertThrows(ConflictException.class,()->service.save(1,doc,"save"));
        assertThrows(BadRequestException.class,()->service.revoke(1,slug,1));
        service.revoke(1,slug,2);
        assertTrue(service.mine(2).isEmpty());
        assertThrows(NotFoundException.class,()->service.save(2,published,"hide"));
        assertEquals(published,service.mine(1).get(0));
    }

    private Document edit(Document old,String title) {
        var card=new Card(title,"Команда","hockey","Регулярно","Игры",null,"","unknown",null,"",
                "",List.of(),List.of(new Venue("a","Санкт-Петербург","Адрес",59.94,30.3,true)),
                List.of(),List.of());
        return new Document(old==null?"":old.slug(),old==null?0:old.version(),true,card);
    }

    @Test void ownerPublishesIndependentlyOfDraft() {
        var draft=service.save(1,edit(null,""),"save");
        assertTrue(service.live().isEmpty());
        assertThrows(BadRequestException.class,()->service.save(1,draft,"publish"));
        var first=service.save(1,edit(draft,"Первое"),"publish");
        var revised=service.save(1,edit(first,"Второе"),"save");
        assertEquals("Первое",service.live().get(0).card().title());
        assertEquals("Второе",service.mine(1).get(0).card().title());
        assertThrows(ConflictException.class,()->service.save(1,first,"publish"));
        assertTrue(service.mine(2).isEmpty());
        for (String action:List.of("save","publish","hide"))
            assertThrows(NotFoundException.class,()->service.save(2,revised,action));
        assertEquals(first,service.live().get(0));
        assertEquals(revised,service.mine(1).get(0));
        var last=service.save(1,revised,"publish");
        assertEquals(draft.slug(),last.slug());
        assertEquals("Второе",service.live().get(0).card().title());
        service.save(1,last,"hide");
        assertTrue(service.live().isEmpty());
        assertFalse(service.mine(1).get(0).published());
    }
}
