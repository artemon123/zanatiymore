// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.media;

import java.io.IOException;
import java.nio.file.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

interface ObjectStore {
    void put(String key,byte[] content) throws IOException;
    byte[] get(String key) throws IOException;
    void delete(String key) throws IOException;
}

@Component
@ConditionalOnProperty(name="media.backend",havingValue="file",matchIfMissing=true)
class LocalObjects implements ObjectStore {
    private final Path root;

    LocalObjects(@Value("${media.directory:.local-media}") String directory) {
        root=Path.of(directory).toAbsolutePath().normalize();
    }

    private Path file(String key) {
        Path path=root.resolve(key).normalize();
        if (!path.startsWith(root)) throw new IllegalArgumentException("Invalid media path");
        return path;
    }

    public void put(String key,byte[] bytes) throws IOException {
        var path=file(key);
        Files.createDirectories(path.getParent());
        Files.write(path,bytes,StandardOpenOption.CREATE_NEW);
    }

    public byte[] get(String key) throws IOException { return Files.readAllBytes(file(key)); }
    public void delete(String key) throws IOException { Files.deleteIfExists(file(key)); }
}
