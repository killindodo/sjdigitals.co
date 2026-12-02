import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { BRAND_CONFIG, VISUAL_TOKENS } from "../data/brand.ts";
import { PRODUCT_FAMILIES } from "../data/services.ts";
import { BUNDLE_RULES, PRICING_TIERS, QUOTATION_ADDONS } from "../data/pricing.ts";
import { PORTFOLIO_ITEMS, featuredItems, videoItems } from "../data/portfolio.ts";
import {
  buildWhatsAppInquiryUrl,
  buildWhatsAppMessage,
  calculateQuotation,
  formatInr,
  formatInrRange,
  getStationSummary,
} from "./quotation.ts";

const EMOJI_PATTERN = /\p{Extended_Pictographic}/u;

function collectStrings(value: unknown, bucket: string[] = []): string[] {
  if (typeof value === "string") {
    bucket.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value) {
      collectStrings(item, bucket);
    }
  } else if (value !== null && typeof value === "object") {
    for (const entry of Object.values(value)) {
      collectStrings(entry, bucket);
    }
  }
  return bucket;
}

describe("Verified brand & visual tokens", () => {
  it("locks exact verified Suryajyoti Digitals identity facts", () => {
    assert.equal(BRAND_CONFIG.brandName, "Suryajyoti Digitals");
    assert.equal(BRAND_CONFIG.legalEntity, "Surya Jyoti Enterprises");
    assert.equal(BRAND_CONFIG.domain, "https://www.suryajyoti.digital");
    assert.equal(BRAND_CONFIG.ownerName, "Surya Pratap Singh");
    assert.equal(BRAND_CONFIG.phoneDisplay, "+91 7004185301");
    assert.equal(BRAND_CONFIG.whatsappNumber, "917004185301");
    assert.equal(BRAND_CONFIG.whatsappBaseUrl, "https://wa.me/917004185301");
    assert.equal(BRAND_CONFIG.email, "suryapratapsingh420786@gmail.com");
    assert.equal(BRAND_CONFIG.location.label, "Gaya, Bihar, India");
    assert.equal(BRAND_CONFIG.location.geo.latitude, 24.7955);
    assert.equal(BRAND_CONFIG.location.geo.longitude, 85.0002);
    assert.equal(BRAND_CONFIG.businessHours, "Mon-Sun 09:00 AM - 09:00 PM IST");
    assert.equal(BRAND_CONFIG.githubUrl, "https://github.com/killindodo");
    assert.equal(BRAND_CONFIG.ga4MeasurementId, "G-MDH1P42PZZ");
  });

  it("matches Pearl x Graphite x Prismatic visual tokens", () => {
    assert.equal(VISUAL_TOKENS.colors.bgPearl, "#F7F7F5");
    assert.equal(VISUAL_TOKENS.colors.inkGraphite, "#111318");
    assert.equal(VISUAL_TOKENS.colors.inkSlate, "#5A6270");
    assert.equal(VISUAL_TOKENS.colors.accentSolar, "#D97706");
    assert.equal(VISUAL_TOKENS.blueprintGrid.viewBoxWidth, 960);
    assert.equal(VISUAL_TOKENS.blueprintGrid.viewBoxHeight, 560);
  });
});

describe("Product families & legacy services catalog", () => {
  it("contains exactly 5 product families and all 10 legacy services with exact prices", () => {
    assert.equal(PRODUCT_FAMILIES.length, 5);
    assert.deepEqual(
      PRODUCT_FAMILIES.map((family) => family.id),
      [
        "web-digital-menus",
        "nfc-smart-cards",
        "brand-print-identity",
        "local-growth-listings",
        "digital-invites-creatives",
      ]
    );
    assert.deepEqual(
      PRODUCT_FAMILIES.map((family) => family.indexLabel),
      ["01", "02", "03", "04", "05"]
    );
    assert.deepEqual(
      PRODUCT_FAMILIES.map((family) => family.stationCode),
      ["STN-01", "STN-02", "STN-03", "STN-04", "STN-05"]
    );

    const allServices = PRODUCT_FAMILIES.flatMap((family) => family.services);
    assert.equal(allServices.length, 10);

    const priceByServiceId = new Map(
      allServices.map((service) => [service.id, service.startingPriceInr])
    );

    assert.equal(priceByServiceId.get("website-design-development"), 4999);
    assert.equal(priceByServiceId.get("qr-code-digital-menu"), 2500);
    assert.equal(priceByServiceId.get("nfc-tap-to-share-cards"), 699);
    assert.equal(priceByServiceId.get("logo-design"), 1500);
    assert.equal(priceByServiceId.get("visiting-card-design"), 500);
    assert.equal(priceByServiceId.get("google-business-profile"), 7000);
    assert.equal(priceByServiceId.get("business-listing-setup"), 999);
    assert.equal(priceByServiceId.get("whatsapp-business-catalogue"), 999);
    assert.equal(priceByServiceId.get("digital-wedding-invitations"), 599);
    assert.equal(priceByServiceId.get("social-media-creatives"), 499);
  });

  it("defines non-overlapping SVG StudioFloorMap blueprint coordinates", () => {
    const { viewBoxWidth, viewBoxHeight } = VISUAL_TOKENS.blueprintGrid;
    for (const family of PRODUCT_FAMILIES) {
      const box = family.blueprintCoords;
      assert.ok(box.x >= 0 && box.y >= 0);
      assert.ok(box.width > 0 && box.height > 0);
      assert.ok(box.x + box.width <= viewBoxWidth);
      assert.ok(box.y + box.height <= viewBoxHeight);
      assert.ok(family.deliverables.length >= 3);
      assert.ok(family.tiers.some((tier) => tier.isDefault));
      assert.ok(family.iconName.length > 0);
    }

    for (let i = 0; i < PRODUCT_FAMILIES.length; i++) {
      for (let j = i + 1; j < PRODUCT_FAMILIES.length; j++) {
        const a = PRODUCT_FAMILIES[i].blueprintCoords;
        const b = PRODUCT_FAMILIES[j].blueprintCoords;
        const overlaps =
          a.x < b.x + b.width &&
          a.x + a.width > b.x &&
          a.y < b.y + b.height &&
          a.y + a.height > b.y;
        assert.equal(overlaps, false, `${PRODUCT_FAMILIES[i].id} overlaps ${PRODUCT_FAMILIES[j].id}`);
      }
    }
  });
});

describe("Pricing catalog, add-ons, and bundle rules", () => {
  it("exports structured tiers, optional add-ons, and 2+ family bundle rules", () => {
    assert.ok(PRICING_TIERS.length >= 10);
    const addonIds = QUOTATION_ADDONS.map((addon) => addon.id);
    assert.ok(addonIds.includes("priority-24h-express"));
    assert.ok(addonIds.includes("multi-card-team-pack"));
    assert.ok(addonIds.includes("monthly-gbp-maintenance"));

    const gbpMonthlyAddon = QUOTATION_ADDONS.find(
      (addon) => addon.id === "monthly-gbp-maintenance"
    );
    assert.ok(gbpMonthlyAddon);
    assert.equal(gbpMonthlyAddon.minPriceInr, 1000);
    assert.equal(gbpMonthlyAddon.billingCycle, "monthly");

    assert.equal(BUNDLE_RULES.minFamiliesForCombo, 2);
    assert.ok(BUNDLE_RULES.rules.length >= 1);
  });
});

describe("Portfolio data & verified media references", () => {
  it("contains single-brand logos, Canva Pro video card, and verified live showcase entries", () => {
    assert.equal(PORTFOLIO_ITEMS.length, 13);
    assert.equal(videoItems.length, 2);
    assert.equal(featuredItems.length, 11);
    assert.equal(videoItems.length + featuredItems.length, PORTFOLIO_ITEMS.length);
    assert.equal(
      featuredItems.every((item) => ["image", "web", "showcase"].includes(item.mediaType)),
      true
    );

    const motionReveal = videoItems.find((item) => item.videoSrc === "/media/samplelogo2.mp4");
    assert.ok(motionReveal);
    assert.equal(motionReveal.title, "Suryajyoti 3D Motion Logo Reveal");
    assert.equal(motionReveal.poster, "/media/samplelogo2-poster.webp");

    const weddingVideoCard = videoItems.find(
      (item) => item.videoSrc === "/media/canva-pro-wedding-video.mp4"
    );
    assert.ok(weddingVideoCard);
    assert.equal(weddingVideoCard.title, "Royal Engagement Video Card");
    assert.equal(weddingVideoCard.poster, "/media/canva-pro-wedding-video.webp");

    // Verify strictly one logo entry per brand (Mise Films, Shivshakti, Suryajyoti)
    assert.equal(
      PORTFOLIO_ITEMS.filter((i) => i.title.includes("Suryajyoti") || i.title.includes("Sun Emblem")).length,
      1
    );

    const titles = new Set(PORTFOLIO_ITEMS.map((item) => item.title));
    for (const expectedTitle of [
      "Mise Films Pvt Ltd Logo",
      "Shivshakti Seva Foundation Crest",
      "Indian Central School, Gaya",
      "Shivshakti Seva Foundation",
      "Chandrawati Enterprises Corporate Hub",
      "Mise Films Pvt Ltd",
      "Engineering Portfolio",
      "Smart NFC & Video Visiting Card",
      "Royal WhatsApp Wedding Invite",
      "Google Business Profile Domination",
      "Contactless QR Restaurant Menu",
    ]) {
      assert.ok(titles.has(expectedTitle), `Missing portfolio item: ${expectedTitle}`);
    }

    const schoolPortal = PORTFOLIO_ITEMS.find(
      (item) => item.title === "Indian Central School, Gaya"
    );
    assert.equal(schoolPortal?.liveUrl, "https://icsgayaji.org");
    assert.equal(schoolPortal?.imageSrc, "/media/work-icsgayaji.webp");

    const shivshakti = PORTFOLIO_ITEMS.find(
      (item) => item.title === "Shivshakti Seva Foundation"
    );
    assert.equal(shivshakti?.liveUrl, "https://shivshaktisevafoundation.in");
    assert.equal(shivshakti?.imageSrc, "/media/work-shivshakti.webp");

    const chandrawati = PORTFOLIO_ITEMS.find(
      (item) => item.title === "Chandrawati Enterprises Corporate Hub"
    );
    assert.equal(chandrawati?.liveUrl, "https://chandrawatienterprises.vercel.app");
    assert.equal(chandrawati?.imageSrc, "/media/work-chandrawati.webp");

    const miseFilms = PORTFOLIO_ITEMS.find((item) => item.title === "Mise Films Pvt Ltd");
    assert.equal(miseFilms?.liveUrl, "https://www.misefilms.in");
    assert.equal(miseFilms?.imageSrc, "/media/work-misefilms.webp");

    const portfolioSite = PORTFOLIO_ITEMS.find((item) => item.title === "Engineering Portfolio");
    assert.equal(portfolioSite?.liveUrl, "https://killindodo.github.io/portfolio");
    assert.equal(portfolioSite?.imageSrc, "/media/work-portfolio.webp");

    const weddingInvite = PORTFOLIO_ITEMS.find(
      (item) => item.title === "Royal WhatsApp Wedding Invite"
    );
    assert.equal(weddingInvite?.imageSrc, "/media/work-wedding-invite.webp");

    const gbpDomination = PORTFOLIO_ITEMS.find(
      (item) => item.title === "Google Business Profile Domination"
    );
    assert.equal(gbpDomination?.imageSrc, "/media/work-gbp-domination.webp");

    const qrMenu = PORTFOLIO_ITEMS.find(
      (item) => item.title === "Contactless QR Restaurant Menu"
    );
    assert.equal(qrMenu?.imageSrc, "/media/work-qr-menu.webp");

    const miseLogo = PORTFOLIO_ITEMS.find(
      (item) => item.id === "mise-films-logo"
    );
    assert.equal(miseLogo?.imageSrc, "/media/logo-misefilms.webp");

    const shivshaktiLogo = PORTFOLIO_ITEMS.find(
      (item) => item.id === "shivshakti-seva-logo"
    );
    assert.equal(shivshaktiLogo?.imageSrc, "/media/logo-shivshakti.webp");

    for (const item of PORTFOLIO_ITEMS) {
      for (const pathCandidate of [
        item.imageSrc,
        item.fallbackImageSrc,
        item.videoSrc,
        item.fallbackVideoSrc,
        item.poster,
        item.fallbackPoster,
      ]) {
        if (pathCandidate) {
          const diskPath = path.join(process.cwd(), "public", pathCandidate.replace(/^\//, ""));
          assert.equal(fs.existsSync(diskPath), true, `Missing media file on disk: ${diskPath}`);
        }
      }
    }
  });
});

describe("Pure quotation engine & formatting", () => {
  it("formats INR values and ranges cleanly with Indian grouping", () => {
    assert.equal(formatInr(0), "₹0");
    assert.equal(formatInr(699), "₹699");
    assert.equal(formatInr(4999), "₹4,999");
    assert.equal(formatInr(15000), "₹15,000");
    assert.equal(formatInr(125000), "₹1,25,000");
    assert.equal(formatInr(Number.NaN), "₹0");
    assert.equal(formatInr(-250), "₹0");

    assert.equal(formatInrRange(7000, 7000), "₹7,000");
    assert.equal(formatInrRange(4999, 14999), "₹4,999 - ₹14,999");
    assert.equal(formatInrRange(14999, 4999), "₹4,999 - ₹14,999");
  });

  it("handles empty selection safely without NaN or crash", () => {
    const result = calculateQuotation({ stationIds: [] });
    assert.deepEqual(result.lineItems, []);
    assert.equal(result.minTotalInr, 0);
    assert.equal(result.maxTotalInr, 0);
    assert.equal(Number.isNaN(result.minTotalInr), false);
    assert.equal(Number.isNaN(result.maxTotalInr), false);
    assert.equal(result.comboDiscountApplied, false);
    assert.equal(result.comboNote, null);
    assert.equal(result.indicativeComboRangeInr, null);
    assert.deepEqual(result.selectedServiceIds, []);
  });

  it("calculates single-station estimates and deduplicates unknown or repeated station IDs", () => {
    const nfcOnly = calculateQuotation({
      stationIds: ["nfc-smart-cards", "nfc-smart-cards"],
    });
    assert.equal(nfcOnly.lineItems.length, 1);
    assert.equal(nfcOnly.minTotalInr, 699);
    assert.equal(nfcOnly.maxTotalInr, 1299);
    assert.equal(nfcOnly.comboDiscountApplied, false);
    assert.deepEqual(nfcOnly.selectedServiceIds, ["nfc-tap-to-share-cards"]);

    const qrMenuOnly = calculateQuotation({
      stationIds: ["web-digital-menus"],
      tierSelections: {
        "web-digital-menus": "web-qr-menu",
      },
    });
    assert.equal(qrMenuOnly.minTotalInr, 2500);
    assert.equal(qrMenuOnly.maxTotalInr, 4500);
    assert.deepEqual(qrMenuOnly.selectedServiceIds, ["qr-code-digital-menu"]);
  });

  it("applies tier overrides properly for GBP Setup vs Monthly vs Annual", () => {
    const gbpSetup = calculateQuotation({
      stationIds: ["local-growth-listings"],
      tierSelections: { "local-growth-listings": "gbp-setup" },
    });
    assert.equal(gbpSetup.minTotalInr, 7000);
    assert.equal(gbpSetup.maxTotalInr, 7000);

    const gbpMonthly = calculateQuotation({
      stationIds: ["local-growth-listings"],
      tierSelections: { "local-growth-listings": "gbp-monthly" },
    });
    assert.equal(gbpMonthly.minTotalInr, 1000);
    assert.equal(gbpMonthly.maxTotalInr, 1000);
    assert.equal(gbpMonthly.lineItems[0]?.billingCycle, "monthly");

    const gbpAnnual = calculateQuotation({
      stationIds: ["local-growth-listings"],
      tierSelections: { "local-growth-listings": "gbp-annual" },
    });
    assert.equal(gbpAnnual.minTotalInr, 15000);
    assert.equal(gbpAnnual.maxTotalInr, 15000);
    assert.equal(gbpAnnual.lineItems[0]?.billingCycle, "annual");
  });

  it("calculates multi-station estimates with add-ons and indicative combo notes while keeping itemized line items", () => {
    const multi = calculateQuotation({
      stationIds: ["web-digital-menus", "brand-print-identity"],
      addonIds: ["monthly-gbp-maintenance", "priority-24h-express"],
    });

    // STN-01 default (4999-14999) + STN-03 default (2000-4500) + Monthly GBP (1000-1000) + Express (1000-2500)
    assert.equal(multi.lineItems.length, 4);
    assert.equal(multi.minTotalInr, 8999);
    assert.equal(multi.maxTotalInr, 22999);
    assert.equal(multi.comboDiscountApplied, true);
    assert.ok(multi.comboNote && multi.comboNote.length > 0);
    assert.ok(multi.indicativeComboRangeInr);
    assert.ok(multi.indicativeComboRangeInr.minInr < multi.minTotalInr);
    assert.equal(multi.estimatedTurnaround, "24-48 hours");
    assert.equal(multi.billingBreakdown.oneTimeMinInr, 7999);
    assert.equal(multi.billingBreakdown.oneTimeMaxInr, 21999);
    assert.equal(multi.billingBreakdown.monthlyMinInr, 1000);
    assert.equal(multi.billingBreakdown.monthlyMaxInr, 1000);
    assert.equal(multi.billingBreakdown.annualMinInr, 0);
    assert.equal(multi.billingBreakdown.annualMaxInr, 0);
    assert.deepEqual(multi.selectedServiceIds, [
      "website-design-development",
      "logo-design",
      "visiting-card-design",
      "google-business-profile",
    ]);
  });

  it("ignores mismatched cross-family tier IDs and falls back to the station default tier", () => {
    const mismatched = calculateQuotation({
      stationIds: ["nfc-smart-cards"],
      tierSelections: {
        "nfc-smart-cards": "gbp-annual",
      },
    });
    assert.equal(mismatched.lineItems.length, 1);
    assert.equal(mismatched.lineItems[0]?.id, "nfc-single");
    assert.equal(mismatched.minTotalInr, 699);
    assert.equal(mismatched.maxTotalInr, 1299);
  });

  it("builds accurate station summaries for StudioFloorMap and SpecHud", () => {
    const summary = getStationSummary("brand-print-identity", "brand-logo-only");
    assert.ok(summary);
    assert.equal(summary.stationCode, "STN-03");
    assert.equal(summary.activeTier.id, "brand-logo-only");
    assert.equal(summary.priceRangeLabel, "₹1,500 - ₹3,500");
    assert.equal(summary.serviceCount, 2);

    // @ts-expect-error testing invalid runtime id safely
    assert.equal(getStationSummary("non-existent-station"), null);
  });

  it("builds valid WhatsApp inquiry URLs containing selected stations and INR range without PII or emojis", () => {
    const urlStr = buildWhatsAppInquiryUrl({
      stationIds: ["web-digital-menus", "nfc-smart-cards"],
      tierSelections: {
        "web-digital-menus": "web-business-site",
      },
      addonIds: ["multi-card-team-pack"],
    });

    const parsed = new URL(urlStr);
    assert.equal(parsed.origin, "https://wa.me");
    assert.equal(parsed.pathname, "/917004185301");

    const decodedText = parsed.searchParams.get("text") ?? "";
    assert.ok(decodedText.includes("Suryajyoti Digitals"));
    assert.ok(decodedText.includes("Web & Digital Menus"));
    assert.ok(decodedText.includes("NFC Smart Cards"));
    assert.ok(decodedText.includes("Multi-Card Team Pack"));
    assert.ok(decodedText.includes("₹"));
    assert.equal(EMOJI_PATTERN.test(decodedText), false);
    assert.equal(EMOJI_PATTERN.test(urlStr), false);

    const emptyUrl = buildWhatsAppInquiryUrl({ stationIds: [] });
    const parsedEmpty = new URL(emptyUrl);
    assert.equal(parsedEmpty.origin, "https://wa.me");
    assert.equal(parsedEmpty.pathname, "/917004185301");
    assert.ok((parsedEmpty.searchParams.get("text") ?? "").includes("₹0"));
  });

  it("contains zero emojis across all exported domain data and generated WhatsApp messages", () => {
    const allStrings = [
      ...collectStrings(BRAND_CONFIG),
      ...collectStrings(VISUAL_TOKENS),
      ...collectStrings(PRODUCT_FAMILIES),
      ...collectStrings(PRICING_TIERS),
      ...collectStrings(QUOTATION_ADDONS),
      ...collectStrings(BUNDLE_RULES),
      ...collectStrings(PORTFOLIO_ITEMS),
      buildWhatsAppMessage({
        stationIds: [
          "web-digital-menus",
          "nfc-smart-cards",
          "brand-print-identity",
          "local-growth-listings",
          "digital-invites-creatives",
        ],
        addonIds: ["priority-24h-express"],
      }),
    ];

    for (const text of allStrings) {
      assert.equal(EMOJI_PATTERN.test(text), false, `Found disallowed emoji in string: ${text}`);
    }
  });

  it("remains completely decoupled from React, Next.js, and Three.js", () => {
    const domainFiles = [
      "src/data/brand.ts",
      "src/data/services.ts",
      "src/data/pricing.ts",
      "src/data/portfolio.ts",
      "src/lib/quotation.ts",
    ];

    const forbiddenImports = /\bfrom\s+["'](?:react|react-dom|three|@react-three|next|lucide-react|gsap|framer-motion)/;
    for (const relPath of domainFiles) {
      const content = fs.readFileSync(path.join(process.cwd(), relPath), "utf8");
      assert.equal(
        forbiddenImports.test(content),
        false,
        `Forbidden UI/3D dependency imported in ${relPath}`
      );
    }
  });
});
