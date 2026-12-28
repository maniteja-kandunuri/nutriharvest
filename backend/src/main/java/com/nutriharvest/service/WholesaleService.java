package com.nutriharvest.service;

import com.nutriharvest.dto.CommerceDtos;
import com.nutriharvest.dto.OperationsDtos;
import com.nutriharvest.entity.*;
import com.nutriharvest.exception.ApiException;
import com.nutriharvest.mapper.DtoMapper;
import com.nutriharvest.repository.*;
import com.nutriharvest.security.UserPrincipal;
import org.springframework.data.domain.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class WholesaleService {
    private final WholesaleEnquiryRepository enquiryRepository;
    private final QuotationRepository quotationRepository;
    private final OrderRepository orderRepository;
    private final EmailNotificationService emailService;
    private final AuditLogService auditLogService;
    private final SettingsService settingsService;
    private final DtoMapper mapper;

    public WholesaleService(WholesaleEnquiryRepository enquiryRepository,
                            QuotationRepository quotationRepository,
                            OrderRepository orderRepository,
                            EmailNotificationService emailService,
                            AuditLogService auditLogService,
                            SettingsService settingsService,
                            DtoMapper mapper) {
        this.enquiryRepository = enquiryRepository;
        this.quotationRepository = quotationRepository;
        this.orderRepository = orderRepository;
        this.emailService = emailService;
        this.auditLogService = auditLogService;
        this.settingsService = settingsService;
        this.mapper = mapper;
    }

    @Transactional
    public OperationsDtos.WholesaleEnquiryDto submitEnquiry(User userOrNull, OperationsDtos.WholesaleEnquiryRequest req) {
        WholesaleEnquiry e = new WholesaleEnquiry();
        e.setReferenceNumber("NHQ-" + LocalDate.now(ZoneOffset.UTC).format(DateTimeFormatter.BASIC_ISO_DATE)
                + "-" + UUID.randomUUID().toString().substring(0, 5).toUpperCase());
        e.setUser(userOrNull);
        e.setBusinessName(req.businessName().trim());
        e.setContactPerson(req.contactPerson().trim());
        e.setEmail(req.email().trim().toLowerCase());
        e.setMobileNumber(req.mobileNumber().trim());
        e.setProductInterest(req.productInterest().trim());
        e.setRequiredQuantity(req.requiredQuantity().trim());
        e.setPreferredPackaging(req.preferredPackaging());
        e.setDeliveryLocation(req.deliveryLocation().trim());
        e.setAdditionalRequirements(req.additionalRequirements());
        e.setStatus(WholesaleEnquiry.Status.NEW);
        return toDto(enquiryRepository.save(e));
    }

    @Transactional(readOnly = true)
    public OperationsDtos.PageResponse<OperationsDtos.WholesaleEnquiryDto> listEnquiries(String status, int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 100));
        Page<WholesaleEnquiry> res = (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status))
                ? enquiryRepository.findByStatusOrderByCreatedAtDesc(WholesaleEnquiry.Status.valueOf(status.toUpperCase()), pageable)
                : enquiryRepository.findAllByOrderByCreatedAtDesc(pageable);
        return new OperationsDtos.PageResponse<>(
                res.getContent().stream().map(this::toDto).toList(),
                res.getNumber(), res.getSize(), res.getTotalElements(), res.getTotalPages()
        );
    }

    @Transactional
    public OperationsDtos.WholesaleEnquiryDto updateEnquiry(UUID id, OperationsDtos.UpdateEnquiryRequest req) {
        WholesaleEnquiry e = enquiryRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Enquiry not found."));
        e.setStatus(WholesaleEnquiry.Status.valueOf(req.status().toUpperCase()));
        if (req.adminNotes() != null) e.setAdminNotes(req.adminNotes());
        e = enquiryRepository.save(e);
        auditLogService.log("WHOLESALE_ENQUIRY_UPDATED", "WHOLESALE_ENQUIRY", id.toString(), Map.of("status", e.getStatus().name()));
        return toDto(e);
    }

    @Transactional
    public OperationsDtos.QuotationDto createQuotation(UUID enquiryId, OperationsDtos.CreateQuotationRequest req, UserPrincipal admin) {
        WholesaleEnquiry e = enquiryRepository.findById(enquiryId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Enquiry not found."));
        Quotation q = new Quotation();
        q.setEnquiry(e);
        q.setQuoteNumber("QT-" + LocalDate.now(ZoneOffset.UTC).format(DateTimeFormatter.BASIC_ISO_DATE)
                + "-" + UUID.randomUUID().toString().substring(0, 5).toUpperCase());
        q.setAmount(req.amount());
        q.setNotes(req.notes());
        q.setValidUntil(req.validUntil());
        q.setCreatedByUserId(admin.getId());
        if (req.sendNow()) {
            q.setStatus(Quotation.Status.SENT);
            q.setSentAt(Instant.now());
            e.setStatus(WholesaleEnquiry.Status.QUOTED);
            enquiryRepository.save(e);
            emailService.sendTemplatedEmail("WHOLESALE_QUOTATION", e.getEmail(), Map.of(
                    "quoteNumber", q.getQuoteNumber(),
                    "amount", q.getAmount().toPlainString(),
                    "referenceNumber", e.getReferenceNumber()
            ));
        } else {
            q.setStatus(Quotation.Status.DRAFT);
        }
        q = quotationRepository.save(q);
        auditLogService.log("QUOTATION_CREATED", "QUOTATION", q.getId().toString(),
                Map.of("quoteNumber", q.getQuoteNumber(), "amount", q.getAmount().toPlainString()));
        return toQuotationDto(q);
    }

    @Transactional
    public CommerceDtos.OrderDto convertQuotationToOrder(UUID quotationId, UserPrincipal admin) {
        Quotation q = quotationRepository.findById(quotationId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Quotation not found."));
        if (q.getConvertedOrderId() != null) {
            throw new ApiException(HttpStatus.CONFLICT, "ALREADY_CONVERTED", "This quotation has already been converted into an order.");
        }
        WholesaleEnquiry e = q.getEnquiry();

        Order o = new Order();
        o.setOrderNumber("NHW-" + LocalDate.now(ZoneOffset.UTC).format(DateTimeFormatter.BASIC_ISO_DATE)
                + "-" + UUID.randomUUID().toString().substring(0, 5).toUpperCase());
        o.setUser(e.getUser());
        o.setCustomerName(e.getBusinessName() + " (" + e.getContactPerson() + ")");
        o.setCustomerEmail(e.getEmail());
        o.setCustomerPhone(e.getMobileNumber());
        o.setShippingAddressSnapshot("{\"label\":\"Wholesale Delivery\",\"recipientName\":\"" +
                e.getContactPerson().replace("\"", "'") + "\",\"line1\":\"" +
                e.getDeliveryLocation().replace("\"", "'") + "\",\"city\":\"" +
                e.getDeliveryLocation().replace("\"", "'") + "\",\"state\":\"\",\"postalCode\":\"\",\"country\":\"India\"}");
        o.setOrderStatus(Order.OrderStatus.PROCESSING);
        o.setPaymentMethod(Order.PaymentMethod.WHOLESALE_INVOICE);
        o.setPaymentStatus(Order.PaymentStatus.PENDING);
        o.setShippingMethod("WHOLESALE");
        o.setSubtotalAmount(q.getAmount());
        o.setDiscountAmount(BigDecimal.ZERO);
        o.setShippingAmount(BigDecimal.ZERO);
        o.setTaxAmount(BigDecimal.ZERO);
        o.setTotalAmount(q.getAmount());
        o.setNotes("Converted from quotation " + q.getQuoteNumber() + " / enquiry " + e.getReferenceNumber());

        OrderItem item = new OrderItem();
        item.setOrder(o);
        item.setProductName(e.getProductInterest().length() > 190 ? e.getProductInterest().substring(0, 190) : e.getProductInterest());
        item.setVariantLabel(e.getRequiredQuantity());
        item.setSku(q.getQuoteNumber());
        item.setUnitPrice(q.getAmount());
        item.setQuantity(1);
        item.setTaxRate(BigDecimal.ZERO);
        item.setLineTotal(q.getAmount());
        o.getItems().add(item);

        OrderStatusHistory h = new OrderStatusHistory();
        h.setOrder(o);
        h.setNewStatus(Order.OrderStatus.PROCESSING.name());
        h.setNote("Converted from approved quotation " + q.getQuoteNumber());
        h.setChangedByUserId(admin.getId());
        h.setChangedByName(admin.getFullName());
        o.getStatusHistory().add(h);

        o = orderRepository.save(o);
        q.setStatus(Quotation.Status.CONVERTED);
        q.setConvertedOrderId(o.getId());
        quotationRepository.save(q);
        e.setStatus(WholesaleEnquiry.Status.CONVERTED);
        enquiryRepository.save(e);

        auditLogService.log("QUOTATION_CONVERTED", "ORDER", o.getId().toString(), Map.of("quoteNumber", q.getQuoteNumber()));
        return mapper.toOrderDto(o, settingsService.getCancellableStatuses());
    }

    public OperationsDtos.WholesaleEnquiryDto toDto(WholesaleEnquiry e) {
        return new OperationsDtos.WholesaleEnquiryDto(
                e.getId(), e.getReferenceNumber(), e.getBusinessName(), e.getContactPerson(),
                e.getEmail(), e.getMobileNumber(), e.getProductInterest(), e.getRequiredQuantity(),
                e.getPreferredPackaging(), e.getDeliveryLocation(), e.getAdditionalRequirements(),
                e.getStatus().name(), e.getAdminNotes(),
                e.getQuotations().stream().map(this::toQuotationDto).toList(),
                e.getCreatedAt()
        );
    }

    public OperationsDtos.QuotationDto toQuotationDto(Quotation q) {
        return new OperationsDtos.QuotationDto(
                q.getId(), q.getQuoteNumber(), q.getAmount(), q.getCurrency(),
                q.getNotes(), q.getValidUntil(), q.getStatus().name(),
                q.getConvertedOrderId(), q.getSentAt(), q.getCreatedAt()
        );
    }
}
