// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.media;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.io.IOException;
import java.net.URI;
import java.net.http.*;
import java.security.*;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.HexFormat;
import static java.nio.charset.StandardCharsets.UTF_8;

@Component
@ConditionalOnProperty(name="media.backend",havingValue="s3")
class S3Objects implements ObjectStore {
    private static final DateTimeFormatter DATE=DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'").withZone(ZoneOffset.UTC);
    private static final HexFormat HEX=HexFormat.of();
    private final HttpClient client=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5))
            .version(HttpClient.Version.HTTP_1_1).build();
    private final URI endpoint;
    private final String bucket,region,accessKey,secretKey;

    S3Objects(@Value("${media.endpoint}") String endpoint,@Value("${media.bucket}") String bucket,
              @Value("${media.region:us-east-1}") String region,@Value("${media.access-key}") String accessKey,
              @Value("${media.secret-key}") String secretKey) {
        this.endpoint=URI.create(endpoint);
        if (this.endpoint.getHost()==null || this.endpoint.getUserInfo()!=null ||
                !bucket.matches("[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]") || region.isBlank() ||
                accessKey.isBlank() || secretKey.isBlank()) throw new IllegalArgumentException("Проверьте настройки S3");
        this.bucket=bucket;
        this.region=region;
        this.accessKey=accessKey;
        this.secretKey=secretKey;
    }

    public void put(String key,byte[] content) throws IOException { send("PUT",key,content); }
    public byte[] get(String key) throws IOException { return send("GET",key,new byte[0]); }
    public void delete(String key) throws IOException { send("DELETE",key,new byte[0]); }

    private static byte[] hmac(byte[] key,String text) throws GeneralSecurityException {
        var mac=Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(key,"HmacSHA256"));
        return mac.doFinal(text.getBytes(UTF_8));
    }

    // Only generated object keys are supported. No user filenames, query strings or redirects.
    HttpRequest signed(String method,String key,byte[] bytes,Instant instant) throws GeneralSecurityException {
        if (!key.matches("photos/[0-9a-f-]{36}(-thumb)?[.]webp")) throw new IllegalArgumentException("Invalid object key");
        URI uri=endpoint.resolve("/"+bucket+"/"+key);
        String stamp=DATE.format(instant), day=stamp.substring(0,8);
        var sha=MessageDigest.getInstance("SHA-256");
        String hash=HEX.formatHex(sha.digest(bytes));
        String names="host;x-amz-content-sha256;x-amz-date";
        String headers="host:"+uri.getRawAuthority()+"\nx-amz-content-sha256:"+hash+"\nx-amz-date:"+stamp+"\n";
        String canonical=method+"\n"+uri.getRawPath()+"\n\n"+headers+"\n"+names+"\n"+hash;
        String scope=day+"/"+region+"/s3/aws4_request";
        String input="AWS4-HMAC-SHA256\n"+stamp+"\n"+scope+"\n"+HEX.formatHex(sha.digest(canonical.getBytes(UTF_8)));
        byte[] dateKey=hmac(("AWS4"+secretKey).getBytes(UTF_8),day);
        byte[] signingKey=hmac(hmac(hmac(dateKey,region),"s3"),"aws4_request");
        String signature=HEX.formatHex(hmac(signingKey,input));
        var builder=HttpRequest.newBuilder(uri).timeout(Duration.ofSeconds(30))
                .header("x-amz-date",stamp).header("x-amz-content-sha256",hash)
                .header("Authorization","AWS4-HMAC-SHA256 Credential="+accessKey+"/"+scope+
                        ", SignedHeaders="+names+", Signature="+signature);
        if (method.equals("PUT")) builder.header("Content-Type",MediaService.mime(bytes));
        return builder.method(method,bytes.length==0?HttpRequest.BodyPublishers.noBody():HttpRequest.BodyPublishers.ofByteArray(bytes)).build();
    }

    private byte[] send(String method,String key,byte[] data) throws IOException {
        try {
            var response=client.send(signed(method,key,data,Instant.now()),HttpResponse.BodyHandlers.ofByteArray());
            if (response.statusCode()/100!=2 && !(method.equals("DELETE")&&response.statusCode()==404))
                throw new IOException("S3 "+method+" HTTP "+response.statusCode());
            return response.body();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IOException(e);
        } catch (GeneralSecurityException e) { throw new IOException(e); }
    }
}
