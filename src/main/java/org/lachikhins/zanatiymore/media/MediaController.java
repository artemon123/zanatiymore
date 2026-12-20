// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.media;

import lombok.RequiredArgsConstructor;
import org.lachikhins.zanatiymore.security.AppUserPrincipal;
import org.lachikhins.zanatiymore.security.SecurityUtils;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.util.*;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
class MediaController {
    private final MediaService service;

    @PostMapping(value="/media/{kind}",consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    Map<String,String> upload(@PathVariable String kind,@RequestParam(required=false) MultipartFile full,
                              @RequestParam(required=false) MultipartFile thumb) throws IOException {
        if (full==null || thumb==null)
            throw new org.lachikhins.zanatiymore.common.exception.BadRequestException("Нужны фото и миниатюра");
        return Map.of("url",service.upload(SecurityUtils.currentUserId(),kind,full.getBytes(),thumb.getBytes()));
    }

    @GetMapping({"/media/{id}","/media/{id}/{size:thumb}"})
    ResponseEntity<byte[]> image(@PathVariable UUID id,@PathVariable(required=false) String size,
                                @AuthenticationPrincipal AppUserPrincipal user) {
        byte[] bytes=service.read(id,user==null?null:user.id(),size!=null);
        return ResponseEntity.ok().contentType(MediaType.parseMediaType(MediaService.mime(bytes)))
                .cacheControl(CacheControl.noStore()).header("X-Content-Type-Options","nosniff").body(bytes);
    }

    @GetMapping("/users/me/avatar")
    Map<String,String> avatar() {return Map.of("url",service.avatar(SecurityUtils.currentUserId()));}

    @DeleteMapping("/users/me/avatar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void removeAvatar() {service.removeAvatar(SecurityUtils.currentUserId());}
}
