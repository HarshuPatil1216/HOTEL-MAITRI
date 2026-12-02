package com.hotelmaitri.restaurant.service;

import com.hotelmaitri.restaurant.exception.BusinessRuleException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.MediaType;
import org.springframework.http.client.MultipartBodyBuilder;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Map;

@Service
public class CloudinaryService {

    private final String cloudName;
    private final String apiKey;
    private final String apiSecret;
    private final RestClient restClient;

    public CloudinaryService(
            @Value("${app.cloudinary.cloud-name:}") String cloudName,
            @Value("${app.cloudinary.api-key:}") String apiKey,
            @Value("${app.cloudinary.api-secret:}") String apiSecret) {
        this.cloudName = cloudName != null ? cloudName.trim() : "";
        this.apiKey = apiKey != null ? apiKey.trim() : "";
        this.apiSecret = apiSecret != null ? apiSecret.trim() : "";
        this.restClient = RestClient.create();
    }

    public boolean isConfigured() {
        return !cloudName.isEmpty() && !apiKey.isEmpty() && !apiSecret.isEmpty();
    }

    public String uploadImage(MultipartFile file) {
        if (!isConfigured()) {
            throw new BusinessRuleException(
                    "Cloud image storage (Cloudinary) is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET environment variables, or paste an HTTPS image URL directly.");
        }
        if (file == null || file.isEmpty()) {
            throw new BusinessRuleException("Image file cannot be empty");
        }
        try {
            long timestamp = System.currentTimeMillis() / 1000L;
            String folder = "hotel-maitri/menu";
            String signatureBase = "folder=" + folder + "&timestamp=" + timestamp + apiSecret;
            String signature = sha1Hex(signatureBase);

            MultipartBodyBuilder builder = new MultipartBodyBuilder();
            builder.part("file", new ByteArrayResource(file.getBytes()) {
                @Override
                public String getFilename() {
                    return file.getOriginalFilename() != null ? file.getOriginalFilename() : "menu-item.jpg";
                }
            });
            builder.part("api_key", apiKey);
            builder.part("timestamp", String.valueOf(timestamp));
            builder.part("folder", folder);
            builder.part("signature", signature);

            @SuppressWarnings("unchecked")
            Map<String, Object> resp = restClient.post()
                    .uri("https://api.cloudinary.com/v1_1/" + cloudName + "/image/upload")
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .body(builder.build())
                    .retrieve()
                    .body(Map.class);

            if (resp != null && resp.get("secure_url") != null) {
                return resp.get("secure_url").toString();
            }
            throw new BusinessRuleException("Cloudinary upload did not return a secure_url");
        } catch (BusinessRuleException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new BusinessRuleException("Image upload failed: " + ex.getMessage());
        }
    }

    private String sha1Hex(String input) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-1");
        byte[] digest = md.digest(input.getBytes(StandardCharsets.UTF_8));
        StringBuilder sb = new StringBuilder();
        for (byte b : digest) {
            sb.append(String.format("%02x", b));
        }
        return sb.toString();
    }
}
