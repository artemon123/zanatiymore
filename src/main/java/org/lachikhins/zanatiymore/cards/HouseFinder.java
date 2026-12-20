// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.cards;

import com.fasterxml.jackson.databind.*;
import org.lachikhins.zanatiymore.common.exception.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import java.net.*;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.*;

@Service
class HouseFinder {
    private final HttpClient http=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(4)).build();
    private final ObjectMapper json;
    private final String key;
    HouseFinder(ObjectMapper json,@Value("${YANDEX_GEOCODER_KEY:}") String key){
        this.json=json;
        this.key=key;
    }
    record Suggestion(String city,String street,String house,Double lat,Double lon) {}

    List<Suggestion> find(String text,Double lat,Double lon){
        boolean reverse=lat!=null || lon!=null;
        Catalog.require(reverse?Catalog.point(lat,lon):text!=null && text.length()>=3 && text.length()<=300,
                "Уточните адрес или точку");
        if(key.isBlank()||key.startsWith("github_pat_"))
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE,"Геокодер Яндекса не настроен");
        String query=reverse?lon+","+lat:text;
        try{
            var uri=URI.create("https://geocode-maps.yandex.ru/v1/?format=json&lang=ru_RU&results=6&apikey="+
                    URLEncoder.encode(key,StandardCharsets.UTF_8)+"&geocode="+URLEncoder.encode(query,StandardCharsets.UTF_8)
                    +(reverse?"&kind=house":""));
            var response=http.send(HttpRequest.newBuilder(uri).timeout(Duration.ofSeconds(7)).build(),
                    HttpResponse.BodyHandlers.ofString());
            if(response.statusCode()==200){
                var results=parse(json.readTree(response.body()),reverse);
                if(!reverse)return results;
                return results.stream().min(Comparator.comparingDouble(h->Catalog.distance(lat,lon,
                        new Catalog.Venue("","","",h.lat(),h.lon(),true)))).stream().toList();
            }
        }catch(InterruptedException e){Thread.currentThread().interrupt();}
        catch(java.io.IOException|IllegalArgumentException ignored){ /* Do not log request URI with credentials. */ }
        throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE,"Не удалось получить адрес от Яндекса");
    }

    static List<Suggestion> parse(JsonNode root,boolean reverse){
        var result=new ArrayList<Suggestion>();
        for(var member:root.at("/response/GeoObjectCollection/featureMember")){
            var geo=member.path("GeoObject");
            var meta=geo.at("/metaDataProperty/GeocoderMetaData");
            var fields=new HashMap<String,String>();
            for(var part:meta.at("/Address/Components"))
                fields.put(part.path("kind").asText(),part.path("name").asText());
            String city=fields.getOrDefault("locality",fields.getOrDefault("province",""));
            String street=fields.getOrDefault("street",""),house=fields.getOrDefault("house","");
            if(city.isBlank())continue;
            if(!"house".equals(meta.path("kind").asText())||house.isBlank()||street.isBlank()){
                if(!reverse)result.add(new Suggestion(city,street,"",null,null));
                continue;
            }
            String[] pos=geo.at("/Point/pos").asText().split(" ");
            if(pos.length!=2)continue;
            double lat=Double.parseDouble(pos[1]),lon=Double.parseDouble(pos[0]);
            if(Catalog.point(lat,lon))result.add(new Suggestion(city,street,house,lat,lon));
        }
        return result.stream().distinct().toList();
    }
}
