package com.nutriharvest.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "homepage_banners")
public class HomepageBanner {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(length = 350)
    private String subtitle;

    @Column(name = "supporting_text", columnDefinition = "TEXT")
    private String supportingText;

    @Column(name = "image_url", nullable = false, length = 600)
    private String imageUrl;

    @Column(name = "primary_cta_label", length = 80)
    private String primaryCtaLabel;

    @Column(name = "primary_cta_href", length = 255)
    private String primaryCtaHref;

    @Column(name = "secondary_cta_label", length = 80)
    private String secondaryCtaLabel;

    @Column(name = "secondary_cta_href", length = 255)
    private String secondaryCtaHref;

    @Column(name = "display_order", nullable = false)
    private int displayOrder = 0;

    @Column(nullable = false)
    private boolean active = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @PreUpdate
    void preUpdate() { this.updatedAt = Instant.now(); }

    public UUID getId() { return id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getSubtitle() { return subtitle; }
    public void setSubtitle(String subtitle) { this.subtitle = subtitle; }
    public String getSupportingText() { return supportingText; }
    public void setSupportingText(String supportingText) { this.supportingText = supportingText; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    public String getPrimaryCtaLabel() { return primaryCtaLabel; }
    public void setPrimaryCtaLabel(String primaryCtaLabel) { this.primaryCtaLabel = primaryCtaLabel; }
    public String getPrimaryCtaHref() { return primaryCtaHref; }
    public void setPrimaryCtaHref(String primaryCtaHref) { this.primaryCtaHref = primaryCtaHref; }
    public String getSecondaryCtaLabel() { return secondaryCtaLabel; }
    public void setSecondaryCtaLabel(String secondaryCtaLabel) { this.secondaryCtaLabel = secondaryCtaLabel; }
    public String getSecondaryCtaHref() { return secondaryCtaHref; }
    public void setSecondaryCtaHref(String secondaryCtaHref) { this.secondaryCtaHref = secondaryCtaHref; }
    public int getDisplayOrder() { return displayOrder; }
    public void setDisplayOrder(int displayOrder) { this.displayOrder = displayOrder; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
