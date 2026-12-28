package com.nutriharvest.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.Arrays;
import java.util.List;

@ConfigurationProperties(prefix = "app")
public class AppProperties {
    private Cors cors = new Cors();
    private Jwt jwt = new Jwt();
    private AdminBootstrap adminBootstrap = new AdminBootstrap();
    private Razorpay razorpay = new Razorpay();
    private Media media = new Media();
    private Mail mail = new Mail();
    private Shipping shipping = new Shipping();
    private RateLimit rateLimit = new RateLimit();
    private String frontendUrl = "http://localhost:3000";

    public Cors getCors() { return cors; }
    public void setCors(Cors cors) { this.cors = cors; }
    public Jwt getJwt() { return jwt; }
    public void setJwt(Jwt jwt) { this.jwt = jwt; }
    public AdminBootstrap getAdminBootstrap() { return adminBootstrap; }
    public void setAdminBootstrap(AdminBootstrap adminBootstrap) { this.adminBootstrap = adminBootstrap; }
    public Razorpay getRazorpay() { return razorpay; }
    public void setRazorpay(Razorpay razorpay) { this.razorpay = razorpay; }
    public Media getMedia() { return media; }
    public void setMedia(Media media) { this.media = media; }
    public Mail getMail() { return mail; }
    public void setMail(Mail mail) { this.mail = mail; }
    public Shipping getShipping() { return shipping; }
    public void setShipping(Shipping shipping) { this.shipping = shipping; }
    public RateLimit getRateLimit() { return rateLimit; }
    public void setRateLimit(RateLimit rateLimit) { this.rateLimit = rateLimit; }
    public String getFrontendUrl() { return frontendUrl; }
    public void setFrontendUrl(String frontendUrl) { this.frontendUrl = frontendUrl; }

    public static class Cors {
        private String allowedOrigins = "http://localhost:3000";
        public String getAllowedOrigins() { return allowedOrigins; }
        public void setAllowedOrigins(String allowedOrigins) { this.allowedOrigins = allowedOrigins; }
        public List<String> allowedOriginsList() {
            return Arrays.stream(allowedOrigins.split(",")).map(String::trim).filter(s -> !s.isBlank()).toList();
        }
    }

    public static class Jwt {
        private String secret;
        private long accessExpirationMs = 900_000L;
        private long refreshExpirationMs = 604_800_000L;
        public String getSecret() { return secret; }
        public void setSecret(String secret) { this.secret = secret; }
        public long getAccessExpirationMs() { return accessExpirationMs; }
        public void setAccessExpirationMs(long accessExpirationMs) { this.accessExpirationMs = accessExpirationMs; }
        public long getRefreshExpirationMs() { return refreshExpirationMs; }
        public void setRefreshExpirationMs(long refreshExpirationMs) { this.refreshExpirationMs = refreshExpirationMs; }
    }

    public static class AdminBootstrap {
        private String email = "";
        private String password = "";
        private String name = "NutriHarvest Administrator";
        public String getEmail() { return email; }
        public void setEmail(String email) { this.email = email; }
        public String getPassword() { return password; }
        public void setPassword(String password) { this.password = password; }
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
    }

    public static class Razorpay {
        private boolean enabled = false;
        private String keyId = "";
        private String keySecret = "";
        private String webhookSecret = "";
        public boolean isEnabled() { return enabled; }
        public void setEnabled(boolean enabled) { this.enabled = enabled; }
        public String getKeyId() { return keyId; }
        public void setKeyId(String keyId) { this.keyId = keyId; }
        public String getKeySecret() { return keySecret; }
        public void setKeySecret(String keySecret) { this.keySecret = keySecret; }
        public String getWebhookSecret() { return webhookSecret; }
        public void setWebhookSecret(String webhookSecret) { this.webhookSecret = webhookSecret; }
    }

    public static class Media {
        private String provider = "LOCAL";
        private String localUploadDir = "./uploads";
        private String publicBaseUrl = "http://localhost:8080/api/v1/media/files";
        private S3 s3 = new S3();
        private Cloudinary cloudinary = new Cloudinary();
        public String getProvider() { return provider; }
        public void setProvider(String provider) { this.provider = provider; }
        public String getLocalUploadDir() { return localUploadDir; }
        public void setLocalUploadDir(String localUploadDir) { this.localUploadDir = localUploadDir; }
        public String getPublicBaseUrl() { return publicBaseUrl; }
        public void setPublicBaseUrl(String publicBaseUrl) { this.publicBaseUrl = publicBaseUrl; }
        public S3 getS3() { return s3; }
        public void setS3(S3 s3) { this.s3 = s3; }
        public Cloudinary getCloudinary() { return cloudinary; }
        public void setCloudinary(Cloudinary cloudinary) { this.cloudinary = cloudinary; }

        public static class S3 {
            private String bucket = "";
            private String region = "ap-south-1";
            private String accessKey = "";
            private String secretKey = "";
            public String getBucket() { return bucket; }
            public void setBucket(String bucket) { this.bucket = bucket; }
            public String getRegion() { return region; }
            public void setRegion(String region) { this.region = region; }
            public String getAccessKey() { return accessKey; }
            public void setAccessKey(String accessKey) { this.accessKey = accessKey; }
            public String getSecretKey() { return secretKey; }
            public void setSecretKey(String secretKey) { this.secretKey = secretKey; }
        }

        public static class Cloudinary {
            private String cloudName = "";
            private String apiKey = "";
            private String apiSecret = "";
            public String getCloudName() { return cloudName; }
            public void setCloudName(String cloudName) { this.cloudName = cloudName; }
            public String getApiKey() { return apiKey; }
            public void setApiKey(String apiKey) { this.apiKey = apiKey; }
            public String getApiSecret() { return apiSecret; }
            public void setApiSecret(String apiSecret) { this.apiSecret = apiSecret; }
        }
    }

    public static class Mail {
        private boolean enabled = false;
        private String from = "noreply@nutriharvest.example";
        public boolean isEnabled() { return enabled; }
        public void setEnabled(boolean enabled) { this.enabled = enabled; }
        public String getFrom() { return from; }
        public void setFrom(String from) { this.from = from; }
    }

    public static class Shipping {
        private String provider = "MANUAL";
        private String shiprocketEmail = "";
        private String shiprocketPassword = "";
        public String getProvider() { return provider; }
        public void setProvider(String provider) { this.provider = provider; }
        public String getShiprocketEmail() { return shiprocketEmail; }
        public void setShiprocketEmail(String shiprocketEmail) { this.shiprocketEmail = shiprocketEmail; }
        public String getShiprocketPassword() { return shiprocketPassword; }
        public void setShiprocketPassword(String shiprocketPassword) { this.shiprocketPassword = shiprocketPassword; }
    }

    public static class RateLimit {
        private int authRequestsPerMinute = 30;
        private int enquiryRequestsPerMinute = 20;
        public int getAuthRequestsPerMinute() { return authRequestsPerMinute; }
        public void setAuthRequestsPerMinute(int authRequestsPerMinute) { this.authRequestsPerMinute = authRequestsPerMinute; }
        public int getEnquiryRequestsPerMinute() { return enquiryRequestsPerMinute; }
        public void setEnquiryRequestsPerMinute(int enquiryRequestsPerMinute) { this.enquiryRequestsPerMinute = enquiryRequestsPerMinute; }
    }
}
