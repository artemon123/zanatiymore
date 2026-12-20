// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.media;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.lachikhins.zanatiymore.common.exception.BadRequestException;
import java.nio.file.*;
import java.util.*;
import java.time.Instant;
import static org.junit.jupiter.api.Assertions.*;

class MediaTest {
    private static final String KEY="photos/00000000-0000-0000-0000-000000000001.webp";
    private static final byte[] FRAME=Base64.getDecoder().decode(
            "UklGRlgAAABXRUJQVlA4IEwAAADwAgCdASogABAAAgA0JagCdMoRwN4B+MFSAA403xyBZAD+/MVueTnD5kbf/uxlQXjYy/aM/6nLycea2GfgqigCgXDxwZQw4Q3WmAAA");

    @Test void checksFrameDimensionsAndContainerLength() {
        MediaService.validate(FRAME,32,1000);
        assertThrows(BadRequestException.class,()->MediaService.validate(FRAME,31,1000));
        assertThrows(BadRequestException.class,()->MediaService.validate(FRAME,32,64));
        var truncated=Arrays.copyOf(FRAME,FRAME.length-1);
        assertThrows(BadRequestException.class,()->MediaService.validate(truncated,32,1000));
        assertThrows(BadRequestException.class,()->MediaService.validate(new byte[50],32,1000));
    }

    @Test void limitsGalleryAndSeparatesLogo() {
        String photo=MediaService.PREFIX+UUID.randomUUID();
        String logo=MediaService.PREFIX+UUID.randomUUID();
        assertEquals(2,MediaService.references(List.of(photo,"https://example.org/a.jpg"),logo).size());
        assertThrows(BadRequestException.class,()->MediaService.references(List.of(photo),photo));
        assertThrows(BadRequestException.class,()->MediaService.references(Collections.nCopies(11,photo),null));
        assertThrows(BadRequestException.class,()->MediaService.references(List.of(photo+"/thumb"),null));
    }

    @Test void localStoreRoundTrip(@TempDir Path temp) throws Exception {
        var store=new LocalObjects(temp.toString());
        store.put(KEY,FRAME);
        assertArrayEquals(FRAME,store.get(KEY));
        store.delete(KEY);
        store.delete(KEY);
        assertFalse(Files.exists(temp.resolve(KEY)));
    }

    @Test void signsPathStyleRequest() throws Exception {
        var store=new S3Objects("https://storage.yandexcloud.net","test-bucket","ru-central1","example","unit-test");
        var request=store.signed("GET",KEY,new byte[0],Instant.parse("2026-12-14T12:34:56Z"));
        assertTrue(request.headers().firstValue("Authorization").orElseThrow().endsWith(
                "Signature=0076e2a8b1508dca7cface797db3a0f6c818fba7e9b4445c3a620bf87ceaa361"));
    }

    @org.junit.jupiter.api.Test void jpegFallbackIsDecodedAndBounded() throws Exception {
        var bytes=new java.io.ByteArrayOutputStream();
        var image=new java.awt.image.BufferedImage(120,80,java.awt.image.BufferedImage.TYPE_INT_RGB);
        javax.imageio.ImageIO.write(image,"jpg",bytes);
        var data=bytes.toByteArray();
        org.junit.jupiter.api.Assertions.assertEquals("image/jpeg",MediaService.mime(MediaService.normalize(data,480,524288)));
        org.junit.jupiter.api.Assertions.assertThrows(org.lachikhins.zanatiymore.common.exception.BadRequestException.class,
                ()->MediaService.normalize(data,100,524288));
    }
}
