// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.cards;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.lachikhins.zanatiymore.common.MailDelivery;
import org.lachikhins.zanatiymore.common.exception.*;
import org.lachikhins.zanatiymore.security.AppUserPrincipal;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.lachikhins.zanatiymore.cards.Catalog.*;

class CommunityTest {
    private final MailDelivery mail=mock(MailDelivery.class);
    private final CommunityRepository db=mock(CommunityRepository.class);
    private final CommunityService service=new CommunityService(db,mail);

    @Test void eachVisitReturnsUpdatedTotal() throws Exception {
        var api=org.springframework.test.web.servlet.setup.MockMvcBuilders
            .standaloneSetup(new CommunityController(db,service)).build();
        when(db.registerVisit()).thenReturn(42L,43L);
        for(long total : new long[]{42L,43L}){
            var response=api.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                .post("/api/v1/visitors")).andReturn().getResponse();
            assertEquals(200,response.getStatus());
            assertEquals("{\"total\":"+total+"}",response.getContentAsString());
        }
    }

    @Test void actualHttpMapAndPublicPage() throws Exception {
        var cards=mock(CardRepository.class);
        var media=mock(org.lachikhins.zanatiymore.media.MediaRepository.class);
        var api=org.springframework.test.web.servlet.setup.MockMvcBuilders.standaloneSetup(
            new CardController(new CardService(cards,media,true),db),new CommunityController(db,service))
            .setControllerAdvice(new GlobalExceptionHandler()).build();
        var result=api.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get("/api/v1/map")
                .param("text","сеансы весь день")).andReturn().getResponse();
        assertEquals(200,result.getStatus());
        var rows=new ObjectMapper().readTree(result.getContentAsByteArray());
        assertEquals(8,rows.size());
        assertEquals(15,rows.get(0).path("timeline").size());
        var page=api.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get(
                "/spb/zanyatiya/demo-series-0")).andReturn().getResponse();
        assertEquals(200,page.getStatus());
        assertTrue(page.getContentAsString().contains("<sea-day"));
        var denied=api.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get(
                "/api/v1/admin")).andReturn().getResponse();
        assertEquals(401,denied.getStatus());
    }

    @Test void seriesShowWholeDayAndUpcomingSeparately(){
        var docs=Examples.cards();
        assertEquals(194,docs.size());
        var doc=CardService.find(docs,"demo-series-0");
        var slots=schedule(doc.card());
        var day=dayAt(slots,slots.get(3));
        assertEquals(15,day.size());
        for(int i=1;i<day.size();i++)assertEquals(day.get(i-1).end(),day.get(i).start());
        var now=slots.get(3).start().plusMinutes(25);
        var html=CardPage.render(doc,"https://example.org",null,now);
        assertTrue(html.contains("<sea-day"));
        assertTrue(html.contains("T08:00/"));
        assertFalse(matches(day.get(3),now,now.plusHours(1)));
    }

    @Test void reverseRequiresHouseAndConvertsLongitudeFirst() throws Exception {
        var json=new ObjectMapper().readTree("""
            {"response":{"GeoObjectCollection":{"featureMember":[
              {"GeoObject":{"metaDataProperty":{"GeocoderMetaData":{"kind":"street"}}}},
              {"GeoObject":{"Point":{"pos":"30.32 59.94"},"metaDataProperty":{"GeocoderMetaData":{
                "kind":"house","Address":{"Components":[{"kind":"locality","name":"Санкт-Петербург"},
                  {"kind":"street","name":"Невский проспект"},{"kind":"house","name":"20"}]}}}}}
            ]}}}
            """);
        var result=HouseFinder.parse(json,true);
        assertEquals(1,result.size());
        assertEquals("20",result.get(0).house());
        assertEquals(59.94,result.get(0).lat());
        assertEquals(30.32,result.get(0).lon());
    }
    @Test void supportDerivesIdentityAndLimitsRepeatMessages(){
        service.support(null,"guest","","Вопрос");
        verify(mail).send(eq(MailDelivery.ADMIN),anyString(),eq("Посетитель\n\nВопрос"));
        assertThrows(ApiException.class,()->service.support(null,"guest","","Вопрос"));
        service.support(new AppUserPrincipal(2L,"abc@example.org","USER"),"user","","Вопрос");
        verify(mail).send(eq(MailDelivery.ADMIN),anyString(),contains("№2 · abc@example.org · USER"));
    }
    @Test void analyticsRejectsContactsAndUnknownEvents(){
        service.event("admin","unknown");
        service.event("search","user@example.org");
        service.event("search","+79001111111");
        verifyNoInteractions(db);
        service.event("search","  Йога ");
        verify(db).count("search","йога");
    }
    @Test void commentsNeedPublishedOrganization(){
        assertThrows(NotFoundException.class,()->service.comment(9,1,"Отзыв"));
        assertThrows(BadRequestException.class,()->service.comment(9,2," "));
        when(db.post(9,2,"Спасибо")).thenReturn(true);
        service.comment(9,2," Спасибо ");
    }
}
