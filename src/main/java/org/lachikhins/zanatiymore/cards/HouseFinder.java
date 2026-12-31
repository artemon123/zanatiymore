// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.cards;

import com.fasterxml.jackson.databind.*;
import org.lachikhins.zanatiymore.common.exception.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import java.net.*;
import java.net.http.*;
import java.time.Duration;
import java.util.*;

@Service
class HouseFinder {
    private final HttpClient http=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(4)).build();
    private final ObjectMapper json;
    private static final String BASE="https://suggestions.dadata.ru/suggestions/api/4_1/rs/";
    private final String key;

    HouseFinder(ObjectMapper json,@Value("${DADATA_API_KEY:}") String key){
        this.json=json;
        this.key=key.trim();
    }
    record Suggestion(String city,String street,String house,Double lat,Double lon) {}

    List<Suggestion> suggest(String text){
        return lookup(text,null,null,true,false);
    }

    List<Suggestion> find(String text,Double lat,Double lon,boolean resolve){
        return lookup(text,lat,lon,false,resolve);
    }

    private List<Suggestion> lookup(String text,Double lat,Double lon,boolean street,boolean resolve){
        boolean reverse=lat!=null||lon!=null;
        Catalog.require(reverse?Catalog.point(lat,lon):text!=null&&text.trim().length()>=3&&text.length()<=300,
                "Уточните адрес или точку");
        if(key.isBlank())throw unavailable("Поиск адресов не настроен. Нужен ключ DaData");
        var body=json.createObjectNode().put("count",resolve?1:6);
        if(reverse)body.put("lat",lat).put("lon",lon).put("radius_meters",100);
        else{
            body.put("query",text.trim());
            if(street)body.putObject("from_bound").put("value","street");
            body.putObject("to_bound").put("value",street?"street":"house");
        }
        try{
            var request=HttpRequest.newBuilder(URI.create(BASE+(reverse?"geolocate":"suggest")+"/address"))
                    .timeout(Duration.ofSeconds(7)).header("Authorization","Token "+key)
                    .header("Content-Type","application/json").header("Accept","application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body.toString())).build();
            var response=http.send(request,HttpResponse.BodyHandlers.ofString());
            switch(response.statusCode()){
                case 200: return parse(json.readTree(response.body()),reverse);
                case 401,403: throw unavailable("DaData отклонила запрос. Проверьте ключ и лимит запросов");
                case 429: throw unavailable("Слишком много запросов адреса. Повторите позже");
            }
        }catch(InterruptedException e){Thread.currentThread().interrupt();}
        catch(java.io.IOException|IllegalArgumentException ignored){ /* Never log credentials. */ }
        throw unavailable("Поиск адресов временно недоступен");
    }

    private static ApiException unavailable(String message){
        return new ApiException(HttpStatus.SERVICE_UNAVAILABLE,message);
    }

    private static String first(JsonNode data,String... fields){
        for(String field:fields){
            String value=data.path(field).asText("").trim();
            if(!value.isEmpty())return value;
        }
        return "";
    }

    static List<Suggestion> parse(JsonNode root,boolean reverse){
        var result=new LinkedHashSet<Suggestion>();
        if(root==null||!root.path("suggestions").isArray())throw unavailable("Некорректный ответ DaData");
        for(var item:root.path("suggestions")){
            var data=item.path("data");
            String city=first(data,"city","region");
            String settlement=first(data,"settlement_with_type","settlement");
            if(!settlement.isEmpty())city=city.isEmpty()?settlement:city+", "+settlement;
            if(city.isEmpty()||!first(data,"flat","room").isEmpty())continue;
            String street=first(data,"street_with_type","street");
            String house=first(data,"house");
            if(!house.isEmpty()&&street.isEmpty())continue;
            for(String part:List.of("block","building")){
                String number=first(data,part);
                if(!number.isEmpty())house+=" "+first(data,part+"_type")+" "+number;
            }
            Double lat=null,lon=null;
            if(!house.isBlank()&&"0".equals(first(data,"qc_geo"))){
                double y=data.path("geo_lat").asDouble(Double.NaN);
                double x=data.path("geo_lon").asDouble(Double.NaN);
                if(Catalog.point(y,x)){lat=y;lon=x;}
            }
            if(reverse&&lat==null)continue;
            result.add(new Suggestion(city,street,house,lat,lon));
            if(reverse)break; // DaData sorts houses by distance.
        }
        return List.copyOf(result);
    }
}
