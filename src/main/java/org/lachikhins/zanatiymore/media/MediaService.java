// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.media;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.lachikhins.zanatiymore.common.exception.*;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import java.io.IOException;
import java.nio.*;
import java.util.*;
import java.util.regex.Pattern;

@Service
@EnableScheduling
@RequiredArgsConstructor
@Slf4j
public class MediaService {
    public static final String PREFIX="/api/v1/media/";
    private static final Pattern PATH=Pattern.compile(PREFIX+"[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}");
    private final MediaRepository repository;
    private final ObjectStore store;

    public static boolean managed(String url) { return url!=null && PATH.matcher(url).matches(); }

    public static Map<UUID,String> references(List<String> photos,String logo) {
        Map<UUID,String> refs=new TreeMap<>();
        if (photos!=null) {
            if (photos.size()>10) throw new BadRequestException("В галерее может быть до 10 фото");
            for (String photo:photos) {
                if (managed(photo)) refs.put(UUID.fromString(photo.substring(PREFIX.length())),"photo");
                else if (photo!=null && photo.startsWith(PREFIX)) throw new BadRequestException("Неверная ссылка на фото");
            }
        }
        if (logo!=null&&!logo.isBlank()) {
            if (!managed(logo) || refs.put(UUID.fromString(logo.substring(PREFIX.length())),"logo")!=null)
                throw new BadRequestException("Проверьте логотип");
        }
        return refs;
    }

    // The browser produces a single opaque lossy VP8 frame without metadata.
    static void validate(byte[] data,int maxEdge,int maxBytes) {
        if (data.length<32 || data.length>maxBytes) throw new BadRequestException("Проверьте размер фото");
        var b=ByteBuffer.wrap(data).order(ByteOrder.LITTLE_ENDIAN);
        int size=b.getInt(16);
        int width=Short.toUnsignedInt(b.getShort(26)),height=Short.toUnsignedInt(b.getShort(28));
        int tag=b.getInt(20)&0xffffff;
        if (b.getInt(0)!=0x46464952 || b.getInt(4)!=data.length-8 || b.getInt(8)!=0x50424557 ||
                b.getInt(12)!=0x20385056 || size<12 || size+(size&1)!=data.length-20 ||
                (tag&1)!=0 || (tag&16)==0 || (tag>>>5)>size-10 || (b.getInt(23)&0xffffff)!=0x2a019d ||
                width<1 || height<1 || width>maxEdge || height>maxEdge)
            throw new BadRequestException("Нужна фотография WebP подходящего размера");
    }

    static String mime(byte[] bytes) {
        return bytes.length>=2 && bytes[0]==-1 && bytes[1]==-40 ? "image/jpeg":"image/webp";
    }

    // Some mobile browsers export only JPEG/PNG. Decode bounded JPEG and discard metadata.
    static byte[] normalize(byte[] data,int edge,int limit) {
        if (!mime(data).equals("image/jpeg")) {
            validate(data,edge,limit);
            return data;
        }
        if(data.length>limit)throw new BadRequestException("Слишком большой JPEG");
        var reader=javax.imageio.ImageIO.getImageReadersByFormatName("JPEG").next();
        try(var in=new javax.imageio.stream.MemoryCacheImageInputStream(new java.io.ByteArrayInputStream(data))){
            reader.setInput(in,true,true);
            if(reader.getWidth(0)>edge||reader.getHeight(0)>edge)throw new IOException();
            var out=new java.io.ByteArrayOutputStream();
            if(!javax.imageio.ImageIO.write(reader.read(0),"jpeg",out)||out.size()>limit)throw new IOException();
            return out.toByteArray();
        }catch(IOException|IllegalArgumentException ex){
            throw new BadRequestException("Проверьте размер и формат JPEG");
        }finally{reader.dispose();}
    }

    private String key(UUID id,boolean thumb) {return "photos/"+id+(thumb?"-thumb":"")+".webp";}

    String upload(long user,String kind,byte[] full,byte[] thumb) {
        if (!Set.of("photo","avatar","logo").contains(kind)) throw new BadRequestException("Неизвестный тип фото");
        full=normalize(full,kind.equals("photo")?1920:768,4*1024*1024);
        thumb=normalize(thumb,480,512*1024);
        UUID id=UUID.randomUUID();
        repository.reserve(id,user,kind);
        try {
            store.put(key(id,false),full);
            store.put(key(id,true),thumb);
        } catch (IOException e) { throw unavailable(e); }
        repository.finish(id,user,kind.equals("avatar"));
        return PREFIX+id;
    }

    byte[] read(UUID id,Long user,boolean thumb) {
        if (!repository.readable(id,user)) throw new NotFoundException("Фото недоступно");
        try { return store.get(key(id,thumb)); }
        catch (IOException e) { throw unavailable(e); }
    }

    String avatar(long user) {
        UUID id=repository.avatar(user);
        return id==null?"":PREFIX+id;
    }

    void removeAvatar(long user) {repository.clearAvatar(user);}

    private ApiException unavailable(IOException e) {
        log.warn("Ошибка хранилища фото: {}",e.getMessage());
        return new ApiException(HttpStatus.SERVICE_UNAVAILABLE,"Хранилище фото временно недоступно");
    }

    @Scheduled(fixedDelayString="${media.cleanup-ms:3600000}",initialDelayString="${media.cleanup-delay-ms:60000}")
    public void cleanup() {
        for (UUID id:repository.expired()) {
            try {
                store.delete(key(id,false));
                store.delete(key(id,true));
                repository.forget(id);
            } catch (IOException e) { log.warn("Не удалось удалить фото {}: {}",id,e.getMessage()); }
        }
    }
}
