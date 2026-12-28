package com.nutriharvest.service;

import com.nutriharvest.config.AppProperties;
import com.nutriharvest.entity.EmailTemplate;
import com.nutriharvest.repository.EmailTemplateRepository;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
public class EmailNotificationService {
    private static final Logger log = LoggerFactory.getLogger(EmailNotificationService.class);

    private final AppProperties properties;
    private final EmailTemplateRepository templateRepository;
    private final ObjectProvider<JavaMailSender> mailSenderProvider;

    public EmailNotificationService(AppProperties properties,
                                    EmailTemplateRepository templateRepository,
                                    ObjectProvider<JavaMailSender> mailSenderProvider) {
        this.properties = properties;
        this.templateRepository = templateRepository;
        this.mailSenderProvider = mailSenderProvider;
    }

    @Async
    public void sendTemplatedEmail(String templateKey, String recipientEmail, Map<String, String> variables) {
        EmailTemplate template = templateRepository.findByTemplateKey(templateKey).orElse(null);
        String subject = template != null ? interpolate(template.getSubject(), variables) : "NutriHarvest Notification";
        String body = template != null ? interpolate(template.getBodyHtml(), variables) : "<p>Update from NutriHarvest.</p>";
        sendRawHtml(recipientEmail, subject, body);
    }

    @Async
    public void sendRawHtml(String to, String subject, String htmlBody) {
        if (!properties.getMail().isEnabled()) {
            log.info("[MAIL DISABLED - configure MAIL_ENABLED=true and SMTP env vars] Would send '{}' to {}", subject, to);
            return;
        }
        JavaMailSender sender = mailSenderProvider.getIfAvailable();
        if (sender == null) {
            log.warn("MAIL_ENABLED=true but JavaMailSender bean is unavailable.");
            return;
        }
        try {
            MimeMessage msg = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(msg, "UTF-8");
            helper.setFrom(properties.getMail().getFrom());
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(htmlBody, true);
            sender.send(msg);
            log.info("Sent email '{}' to {}", subject, to);
        } catch (Exception ex) {
            log.error("Failed to send email '{}' to {}: {}", subject, to, ex.getMessage());
        }
    }

    private String interpolate(String template, Map<String, String> vars) {
        String out = template;
        for (var entry : vars.entrySet()) {
            String safeVal = entry.getValue() == null ? "" :
                    entry.getValue().replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;");
            out = out.replace("{{" + entry.getKey() + "}}", safeVal);
        }
        return out;
    }
}
