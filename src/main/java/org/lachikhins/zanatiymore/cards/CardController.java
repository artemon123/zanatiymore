// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.cards;

import lombok.RequiredArgsConstructor;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;
import org.lachikhins.zanatiymore.security.SecurityUtils;
import java.util.*;
import static org.lachikhins.zanatiymore.cards.Catalog.*;

@RestController
@RequiredArgsConstructor
class CardController {
    private final CardService service;
    private final CommunityRepository community;
    private static final String PATH="/spb/zanyatiya/";

    @GetMapping("/api/v1/map")
    List<Hit> search(@ModelAttribute Query query,
            @RequestParam(required=false) List<Double> bounds,
            @RequestParam(required=false) List<String> slugs) {
        return service.results(query,bounds,slugs);
    }

    @GetMapping("/api/v1/cards")
    List<Document> list() { return service.mine(SecurityUtils.currentUserId()); }

    record AddOwner(@NotBlank @Email String email) {}

    @GetMapping("/api/v1/cards/{slug}/owners")
    Access access(@PathVariable String slug) {
        return service.access(SecurityUtils.currentUserId(),slug);
    }

    @PostMapping("/api/v1/cards/{slug}/owners")
    Access grant(@PathVariable String slug,@Valid @RequestBody AddOwner request) {
        return service.grant(SecurityUtils.currentUserId(),slug,request.email());
    }

    record Invite(@NotBlank String token) {}
    @PostMapping("/api/v1/invitations/accept")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void accept(@Valid @RequestBody Invite request){
        service.accept(SecurityUtils.currentUserId(),request.token());
    }

    @DeleteMapping("/api/v1/cards/{slug}/owners/{id}")
    Access revoke(@PathVariable String slug,@PathVariable long id) {
        return service.revoke(SecurityUtils.currentUserId(),slug,id);
    }

    @PostMapping("/api/v1/cards/{action:save|publish|hide}")
    Document save(@RequestBody Document document,@PathVariable String action) {
        return service.save(SecurityUtils.currentUserId(),document,action);
    }

    @GetMapping("/api/v1/cards/{slug}/preview")
    ResponseEntity<CardPage.Preview> preview(@PathVariable String slug) {
        var doc=CardService.find(list(),slug);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(CardPage.preview(doc,service.now()));
    }

    private String url(String slug) {
        return ServletUriComponentsBuilder.fromCurrentContextPath().path(PATH).pathSegment(slug).build().toUriString();
    }

    @GetMapping(value=PATH+"{slug}",produces="text/html;charset=UTF-8")
    ResponseEntity<String> page(@PathVariable String slug,@RequestParam(required=false) String session,
                                @RequestParam(required=false) String venue) {
        var doc=CardService.find(service.live(),slug);
        String html=CardPage.render(doc,url(slug),session,service.now(),venue);
        Long id=doc.slug().startsWith("demo-")?null:community.publicId(slug);
        if(id!=null){
            var block=new StringBuilder("<h3>Комментарии об организации</h3>");
            community.comments(id,Long.MAX_VALUE).stream().limit(5).forEach(c->
                block.append("<p class=row>").append(CardPage.escape((String)c.get("body"))).append("</p>"));
            block.append("<a href='/profile?id=").append(id).append("'>Все занятия организации и комментарии →</a>");
            html=html.replace("</article></section>",block+"</article></section>");
        }
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(html);
    }

    @GetMapping(value="/sitemap.xml",produces="application/xml;charset=UTF-8")
    String sitemap() {
        var xml=new StringBuilder("<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">");
        for (var doc:service.live()) {
            if (!doc.slug().startsWith("demo-"))
                xml.append("<url><loc>").append(CardPage.escape(url(doc.slug()))).append("</loc></url>");
        }
        return xml.append("</urlset>").toString();
    }
}
