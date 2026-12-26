package com.example.backend.service;

import com.example.backend.entity.User;
import com.example.backend.repository.UserRepository;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.NoSuchFileException;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Iterator;
import java.util.Locale;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AvatarService {
    static final long MAX_BYTES = 2L * 1024 * 1024;
    static final int MAX_DIMENSION = 4096;
    static final long MAX_PIXELS = 12_000_000L;
    static final int OUTPUT_SIZE = 512;

    private final UserRepository userRepository;
    private final Path directory;

    public AvatarService(UserRepository userRepository,
            @Value("${app.avatar.directory:./uploads/avatars}") String directory) {
        this.userRepository = userRepository;
        this.directory = Path.of(directory).toAbsolutePath().normalize();
    }

    public byte[] getAvatar(String email) {
        Path target = ownPath(email);
        try {
            return Files.readAllBytes(target);
        } catch (NoSuchFileException ex) {
            return null;
        } catch (IOException ex) {
            throw storageError();
        }
    }

    public void upload(String email, MultipartFile file) {
        Path target = ownPath(email);
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose an image first");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Image must be 2 MB or smaller");
        }

        BufferedImage resized;
        try {
            resized = decodeAndResize(file.getBytes());
        } catch (IOException | IllegalArgumentException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Image is damaged or unsupported");
        }

        Path temporary = null;
        try {
            Files.createDirectories(directory);
            temporary = Files.createTempFile(directory, "avatar-", ".tmp");
            if (!ImageIO.write(resized, "jpeg", temporary.toFile())) {
                throw new IOException("JPEG writer unavailable");
            }
            try {
                Files.move(temporary, target, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
            } catch (AtomicMoveNotSupportedException ex) {
                Files.move(temporary, target, StandardCopyOption.REPLACE_EXISTING);
            }
        } catch (IOException ex) {
            throw storageError();
        } finally {
            resized.flush();
            if (temporary != null) {
                try { Files.deleteIfExists(temporary); } catch (IOException ignored) { }
            }
        }
    }

    public void remove(String email) {
        Path target = ownPath(email);
        try {
            Files.deleteIfExists(target);
        } catch (IOException ex) {
            throw storageError();
        }
    }

    private Path ownPath(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found"));
        if (!user.isEnabled()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Your account has been disabled");
        }
        // Never use the supplied file name or a caller-supplied ID in a path.
        return directory.resolve(user.getId() + ".jpg");
    }

    static BufferedImage decodeAndResize(byte[] bytes) throws IOException {
        if (bytes.length == 0 || bytes.length > MAX_BYTES) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid image size");
        }
        try (ImageInputStream input = ImageIO.createImageInputStream(new ByteArrayInputStream(bytes))) {
            if (input == null) throw unsupportedImage();
            Iterator<ImageReader> readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) throw unsupportedImage();

            ImageReader reader = readers.next();
            try {
                String format = reader.getFormatName().toLowerCase(Locale.ROOT);
                if (!format.equals("jpeg") && !format.equals("jpg") && !format.equals("png")) {
                    throw unsupportedImage();
                }
                reader.setInput(input, true, true);
                int width = reader.getWidth(0);
                int height = reader.getHeight(0);
                if (width <= 0 || height <= 0 || width > MAX_DIMENSION || height > MAX_DIMENSION
                        || (long) width * height > MAX_PIXELS) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                            "Image dimensions are too large. Choose a photo up to 4096 pixels per side and 12 megapixels.");
                }

                BufferedImage source = reader.read(0);
                try {
                    int side = Math.min(source.getWidth(), source.getHeight());
                    int left = (source.getWidth() - side) / 2;
                    int top = (source.getHeight() - side) / 2;
                    BufferedImage output = new BufferedImage(OUTPUT_SIZE, OUTPUT_SIZE, BufferedImage.TYPE_INT_RGB);
                    Graphics2D graphics = output.createGraphics();
                    try {
                        graphics.setColor(Color.WHITE);
                        graphics.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
                        graphics.setRenderingHint(RenderingHints.KEY_INTERPOLATION,
                                RenderingHints.VALUE_INTERPOLATION_BICUBIC);
                        graphics.drawImage(source, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE,
                                left, top, left + side, top + side, null);
                    } finally {
                        graphics.dispose();
                    }
                    return output;
                } finally {
                    source.flush();
                }
            } finally {
                reader.dispose();
            }
        }
    }

    private static ResponseStatusException unsupportedImage() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only JPEG and PNG images are accepted");
    }

    private static ResponseStatusException storageError() {
        return new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                "Unable to access profile picture storage. Please try again.");
    }
}
