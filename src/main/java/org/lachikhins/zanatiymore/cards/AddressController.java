// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.cards;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import java.util.*;
import static org.lachikhins.zanatiymore.cards.Catalog.*;
import static org.lachikhins.zanatiymore.security.SecurityUtils.currentUserId;

@RestController
@RequestMapping("/api/v1/addresses")
@RequiredArgsConstructor
class AddressController {
    private final HouseFinder finder;
    private final AddressRepository places;
    @GetMapping("/streets")
    List<HouseFinder.Suggestion> streets(@RequestParam String text){return finder.suggest(text);}
    @GetMapping("/find")
    List<HouseFinder.Suggestion> find(@RequestParam(defaultValue="") String text,
            @RequestParam(defaultValue="false") boolean resolve,
            @RequestParam(required=false) Double lat,@RequestParam(required=false) Double lon){
        return finder.find(text,lat,lon,resolve);
    }
    @GetMapping List<Venue> list(){return places.list(currentUserId());}
    @PostMapping List<Venue> save(@RequestBody Venue v){
        require(!blank(v.city())&&!blank(v.address())&&point(v.lat(),v.lon())&&v.confirmed(),"Выберите дом");
        places.save(currentUserId(),v);
        return list();
    }
    @DeleteMapping("/{id}") List<Venue> delete(@PathVariable UUID id){
        places.remove(currentUserId(),id);
        return list();
    }
}
