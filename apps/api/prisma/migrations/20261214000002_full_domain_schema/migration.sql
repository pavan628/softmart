-- CreateEnum
CREATE TYPE "ProductStatus" AS ENUM ('DRAFT', 'PENDING_REVIEW', 'PUBLISHED', 'ARCHIVED');
CREATE TYPE "DeploymentModel" AS ENUM ('CLOUD', 'ON_PREMISE', 'HYBRID');
CREATE TYPE "BillingCycle" AS ENUM ('MONTHLY', 'QUARTERLY', 'ANNUAL', 'CUSTOM');
CREATE TYPE "DemoRequestStatus" AS ENUM ('REQUESTED', 'SCHEDULED', 'COMPLETED', 'CANCELLED');
CREATE TYPE "ReferralStatus" AS ENUM ('CLICKED', 'LEAD_SUBMITTED', 'TRIAL_STARTED', 'CONVERTED', 'EXPIRED', 'CANCELLED');
CREATE TYPE "SubscriptionStatus" AS ENUM ('TRIAL', 'ACTIVE', 'PAST_DUE', 'CANCELLED', 'EXPIRED');
CREATE TYPE "PaymentVerificationStatus" AS ENUM ('PENDING_VERIFICATION', 'VERIFIED', 'DISPUTED', 'REFUNDED', 'REVERSED');
CREATE TYPE "CommissionStatus" AS ENUM ('PENDING', 'APPROVED', 'SETTLED', 'REVERSED');
CREATE TYPE "CommissionAdjustmentType" AS ENUM ('REFUND_REVERSAL', 'DISPUTE_CREDIT', 'MANUAL_CORRECTION', 'TAX_ADJUSTMENT');
CREATE TYPE "SettlementStatus" AS ENUM ('DRAFT', 'INVOICED', 'PAID', 'DISPUTED');
CREATE TYPE "ReviewStatus" AS ENUM ('PUBLISHED', 'HIDDEN', 'FLAGGED');

-- AlterTable: companies
ALTER TABLE "companies"
  ADD COLUMN "gstin_verified" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "billing_email" VARCHAR(255);

-- AlterTable: vendors
ALTER TABLE "vendors"
  ADD COLUMN "description" TEXT,
  ADD COLUMN "logo_url" VARCHAR(500),
  ADD COLUMN "webhook_url" VARCHAR(500),
  ADD COLUMN "webhook_signing_secret_encrypted" TEXT,
  ADD COLUMN "default_commission_rate_bps" INTEGER NOT NULL DEFAULT 1500,
  ADD COLUMN "approved_by_user_id" UUID,
  ADD COLUMN "rejection_reason" TEXT,
  ADD CONSTRAINT "vendors_default_commission_rate_bps_check" CHECK ("default_commission_rate_bps" >= 0 AND "default_commission_rate_bps" <= 10000);

-- CreateTable: products
CREATE TABLE "products" (
    "id" UUID NOT NULL,
    "vendor_id" UUID NOT NULL,
    "category_id" UUID NOT NULL,
    "name" VARCHAR(180) NOT NULL,
    "slug" VARCHAR(180) NOT NULL,
    "tagline" VARCHAR(240) NOT NULL,
    "description" TEXT NOT NULL,
    "deployment_model" "DeploymentModel" NOT NULL DEFAULT 'CLOUD',
    "target_segment" VARCHAR(120) NOT NULL DEFAULT 'MSME & Mid-Market',
    "gst_compliant" BOOLEAN NOT NULL DEFAULT true,
    "status" "ProductStatus" NOT NULL DEFAULT 'DRAFT',
    "vendor_checkout_url" VARCHAR(500) NOT NULL,
    "demo_video_url" VARCHAR(500),
    "logo_url" VARCHAR(500),
    "average_rating" DECIMAL(3,2) NOT NULL DEFAULT 0,
    "review_count" INTEGER NOT NULL DEFAULT 0,
    "approved_at" TIMESTAMPTZ(6),
    "approved_by_user_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateTable: product_features
CREATE TABLE "product_features" (
    "id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "description" TEXT,
    "category_tag" VARCHAR(80),
    "is_highlight" BOOLEAN NOT NULL DEFAULT false,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "product_features_pkey" PRIMARY KEY ("id")
);

-- CreateTable: subscription_plans
CREATE TABLE "subscription_plans" (
    "id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "code" VARCHAR(80) NOT NULL,
    "billing_cycle" "BillingCycle" NOT NULL DEFAULT 'ANNUAL',
    "price_inr" DECIMAL(14,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'INR',
    "min_seats" INTEGER NOT NULL DEFAULT 1,
    "max_seats" INTEGER,
    "trial_days" INTEGER NOT NULL DEFAULT 14,
    "features_summary" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "subscription_plans_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "subscription_plans_price_inr_check" CHECK ("price_inr" >= 0),
    CONSTRAINT "subscription_plans_min_seats_check" CHECK ("min_seats" >= 1)
);

-- CreateTable: demo_requests
CREATE TABLE "demo_requests" (
    "id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "requested_by_user_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "vendor_id" UUID NOT NULL,
    "referral_id" UUID,
    "contact_name" VARCHAR(150) NOT NULL,
    "contact_email" VARCHAR(255) NOT NULL,
    "contact_phone" VARCHAR(20),
    "plant_count" INTEGER,
    "preferred_slot" VARCHAR(120),
    "requirements" TEXT,
    "status" "DemoRequestStatus" NOT NULL DEFAULT 'REQUESTED',
    "vendor_notes" TEXT,
    "scheduled_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "demo_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable: referrals
CREATE TABLE "referrals" (
    "id" UUID NOT NULL,
    "referral_code" VARCHAR(64) NOT NULL,
    "company_id" UUID NOT NULL,
    "created_by_user_id" UUID NOT NULL,
    "vendor_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "plan_id" UUID,
    "status" "ReferralStatus" NOT NULL DEFAULT 'CLICKED',
    "destination_url" VARCHAR(1000) NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "converted_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "referrals_pkey" PRIMARY KEY ("id")
);

-- CreateTable: referral_clicks
CREATE TABLE "referral_clicks" (
    "id" UUID NOT NULL,
    "referral_id" UUID NOT NULL,
    "ip_hash" VARCHAR(64),
    "user_agent" VARCHAR(500),
    "referrer_url" VARCHAR(500),
    "utm_source" VARCHAR(100),
    "utm_medium" VARCHAR(100),
    "utm_campaign" VARCHAR(100),
    "clicked_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "referral_clicks_pkey" PRIMARY KEY ("id")
);

-- CreateTable: subscriptions
CREATE TABLE "subscriptions" (
    "id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "vendor_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "plan_id" UUID NOT NULL,
    "referral_id" UUID,
    "external_subscription_id" VARCHAR(160) NOT NULL,
    "status" "SubscriptionStatus" NOT NULL DEFAULT 'ACTIVE',
    "seat_count" INTEGER NOT NULL DEFAULT 1,
    "contract_value_inr" DECIMAL(14,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'INR',
    "started_at" TIMESTAMPTZ(6) NOT NULL,
    "current_period_start" TIMESTAMPTZ(6) NOT NULL,
    "current_period_end" TIMESTAMPTZ(6) NOT NULL,
    "cancelled_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable: payments
CREATE TABLE "payments" (
    "id" UUID NOT NULL,
    "vendor_id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "subscription_id" UUID,
    "referral_id" UUID,
    "external_payment_id" VARCHAR(160) NOT NULL,
    "idempotency_key" VARCHAR(160) NOT NULL,
    "gross_amount_inr" DECIMAL(14,2) NOT NULL,
    "tax_amount_inr" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "net_amount_inr" DECIMAL(14,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'INR',
    "verification_status" "PaymentVerificationStatus" NOT NULL DEFAULT 'PENDING_VERIFICATION',
    "webhook_signature_valid" BOOLEAN NOT NULL DEFAULT false,
    "raw_payload_hash" VARCHAR(64) NOT NULL,
    "paid_at" TIMESTAMPTZ(6) NOT NULL,
    "verified_at" TIMESTAMPTZ(6),
    "refunded_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "payments_gross_amount_inr_check" CHECK ("gross_amount_inr" >= 0),
    CONSTRAINT "payments_net_amount_inr_check" CHECK ("net_amount_inr" >= 0)
);

-- CreateTable: commission_agreements
CREATE TABLE "commission_agreements" (
    "id" UUID NOT NULL,
    "vendor_id" UUID NOT NULL,
    "commission_rate_bps" INTEGER NOT NULL DEFAULT 1500,
    "effective_from" TIMESTAMPTZ(6) NOT NULL,
    "effective_to" TIMESTAMPTZ(6),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "approved_by_user_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "commission_agreements_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "commission_agreements_rate_bps_check" CHECK ("commission_rate_bps" >= 0 AND "commission_rate_bps" <= 10000)
);

-- CreateTable: vendor_settlements
CREATE TABLE "vendor_settlements" (
    "id" UUID NOT NULL,
    "vendor_id" UUID NOT NULL,
    "settlement_number" VARCHAR(80) NOT NULL,
    "period_start" TIMESTAMPTZ(6) NOT NULL,
    "period_end" TIMESTAMPTZ(6) NOT NULL,
    "total_gross_inr" DECIMAL(14,2) NOT NULL,
    "total_commission_inr" DECIMAL(14,2) NOT NULL,
    "total_adjustments_inr" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "net_payable_inr" DECIMAL(14,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'INR',
    "status" "SettlementStatus" NOT NULL DEFAULT 'DRAFT',
    "invoice_reference" VARCHAR(120),
    "paid_at" TIMESTAMPTZ(6),
    "created_by_user_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "vendor_settlements_pkey" PRIMARY KEY ("id")
);

-- CreateTable: commissions
CREATE TABLE "commissions" (
    "id" UUID NOT NULL,
    "payment_id" UUID NOT NULL,
    "vendor_id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "agreement_id" UUID,
    "referral_id" UUID,
    "settlement_id" UUID,
    "gross_amount_inr" DECIMAL(14,2) NOT NULL,
    "commission_rate_bps" INTEGER NOT NULL,
    "commission_amount_inr" DECIMAL(14,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'INR',
    "status" "CommissionStatus" NOT NULL DEFAULT 'PENDING',
    "calculated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "approved_at" TIMESTAMPTZ(6),
    "settled_at" TIMESTAMPTZ(6),
    "reversed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "commissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable: commission_adjustments
CREATE TABLE "commission_adjustments" (
    "id" UUID NOT NULL,
    "commission_id" UUID NOT NULL,
    "vendor_id" UUID NOT NULL,
    "settlement_id" UUID,
    "adjustment_type" "CommissionAdjustmentType" NOT NULL,
    "amount_inr" DECIMAL(14,2) NOT NULL,
    "reason" TEXT NOT NULL,
    "created_by_user_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "commission_adjustments_pkey" PRIMARY KEY ("id")
);

-- CreateTable: reviews
CREATE TABLE "reviews" (
    "id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "author_user_id" UUID NOT NULL,
    "rating" INTEGER NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "pros" TEXT,
    "cons" TEXT,
    "body" TEXT NOT NULL,
    "is_verified_buyer" BOOLEAN NOT NULL DEFAULT false,
    "status" "ReviewStatus" NOT NULL DEFAULT 'PUBLISHED',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "reviews_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "reviews_rating_check" CHECK ("rating" >= 1 AND "rating" <= 5)
);

-- CreateTable: notifications
CREATE TABLE "notifications" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "body" TEXT NOT NULL,
    "category" VARCHAR(60) NOT NULL,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "action_url" VARCHAR(500),
    "metadata" JSONB,
    "read_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "users_is_active_idx" ON "users"("is_active");
CREATE INDEX "companies_industry_sector_idx" ON "companies"("industry_sector");

CREATE UNIQUE INDEX "products_slug_key" ON "products"("slug");
CREATE INDEX "products_vendor_id_status_idx" ON "products"("vendor_id", "status");
CREATE INDEX "products_category_id_status_idx" ON "products"("category_id", "status");
CREATE INDEX "products_status_average_rating_idx" ON "products"("status", "average_rating");

CREATE INDEX "product_features_product_id_display_order_idx" ON "product_features"("product_id", "display_order");

CREATE UNIQUE INDEX "subscription_plans_product_id_code_key" ON "subscription_plans"("product_id", "code");
CREATE INDEX "subscription_plans_product_id_is_active_display_order_idx" ON "subscription_plans"("product_id", "is_active", "display_order");

CREATE INDEX "demo_requests_company_id_created_at_idx" ON "demo_requests"("company_id", "created_at");
CREATE INDEX "demo_requests_vendor_id_status_created_at_idx" ON "demo_requests"("vendor_id", "status", "created_at");
CREATE INDEX "demo_requests_product_id_idx" ON "demo_requests"("product_id");

CREATE UNIQUE INDEX "referrals_referral_code_key" ON "referrals"("referral_code");
CREATE INDEX "referrals_company_id_vendor_id_idx" ON "referrals"("company_id", "vendor_id");
CREATE INDEX "referrals_vendor_id_status_idx" ON "referrals"("vendor_id", "status");
CREATE INDEX "referrals_expires_at_idx" ON "referrals"("expires_at");

CREATE INDEX "referral_clicks_referral_id_clicked_at_idx" ON "referral_clicks"("referral_id", "clicked_at");

CREATE UNIQUE INDEX "subscriptions_vendor_id_external_subscription_id_key" ON "subscriptions"("vendor_id", "external_subscription_id");
CREATE INDEX "subscriptions_company_id_status_idx" ON "subscriptions"("company_id", "status");
CREATE INDEX "subscriptions_vendor_id_status_idx" ON "subscriptions"("vendor_id", "status");

CREATE UNIQUE INDEX "payments_idempotency_key_key" ON "payments"("idempotency_key");
CREATE UNIQUE INDEX "payments_vendor_id_external_payment_id_key" ON "payments"("vendor_id", "external_payment_id");
CREATE INDEX "payments_company_id_paid_at_idx" ON "payments"("company_id", "paid_at");
CREATE INDEX "payments_verification_status_idx" ON "payments"("verification_status");

CREATE INDEX "commission_agreements_vendor_id_is_active_effective_from_idx" ON "commission_agreements"("vendor_id", "is_active", "effective_from");

CREATE UNIQUE INDEX "vendor_settlements_settlement_number_key" ON "vendor_settlements"("settlement_number");
CREATE INDEX "vendor_settlements_vendor_id_status_period_start_idx" ON "vendor_settlements"("vendor_id", "status", "period_start");

CREATE UNIQUE INDEX "commissions_payment_id_key" ON "commissions"("payment_id");
CREATE INDEX "commissions_vendor_id_status_calculated_at_idx" ON "commissions"("vendor_id", "status", "calculated_at");
CREATE INDEX "commissions_settlement_id_idx" ON "commissions"("settlement_id");

CREATE INDEX "commission_adjustments_commission_id_idx" ON "commission_adjustments"("commission_id");
CREATE INDEX "commission_adjustments_vendor_id_created_at_idx" ON "commission_adjustments"("vendor_id", "created_at");

CREATE UNIQUE INDEX "reviews_product_id_company_id_author_user_id_key" ON "reviews"("product_id", "company_id", "author_user_id");
CREATE INDEX "reviews_product_id_status_created_at_idx" ON "reviews"("product_id", "status", "created_at");

CREATE INDEX "notifications_user_id_is_read_created_at_idx" ON "notifications"("user_id", "is_read", "created_at");

-- AddForeignKey
ALTER TABLE "vendors" ADD CONSTRAINT "vendors_approved_by_user_id_fkey" FOREIGN KEY ("approved_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "products" ADD CONSTRAINT "products_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "products" ADD CONSTRAINT "products_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "products" ADD CONSTRAINT "products_approved_by_user_id_fkey" FOREIGN KEY ("approved_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "product_features" ADD CONSTRAINT "product_features_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "subscription_plans" ADD CONSTRAINT "subscription_plans_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "demo_requests" ADD CONSTRAINT "demo_requests_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "demo_requests" ADD CONSTRAINT "demo_requests_requested_by_user_id_fkey" FOREIGN KEY ("requested_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "demo_requests" ADD CONSTRAINT "demo_requests_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "demo_requests" ADD CONSTRAINT "demo_requests_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "demo_requests" ADD CONSTRAINT "demo_requests_referral_id_fkey" FOREIGN KEY ("referral_id") REFERENCES "referrals"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "referrals" ADD CONSTRAINT "referrals_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "referrals" ADD CONSTRAINT "referrals_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "referrals" ADD CONSTRAINT "referrals_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "referrals" ADD CONSTRAINT "referrals_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "referrals" ADD CONSTRAINT "referrals_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "subscription_plans"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "referral_clicks" ADD CONSTRAINT "referral_clicks_referral_id_fkey" FOREIGN KEY ("referral_id") REFERENCES "referrals"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "subscription_plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_referral_id_fkey" FOREIGN KEY ("referral_id") REFERENCES "referrals"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "payments" ADD CONSTRAINT "payments_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "payments" ADD CONSTRAINT "payments_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "payments" ADD CONSTRAINT "payments_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "subscriptions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "payments" ADD CONSTRAINT "payments_referral_id_fkey" FOREIGN KEY ("referral_id") REFERENCES "referrals"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "commission_agreements" ADD CONSTRAINT "commission_agreements_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "commission_agreements" ADD CONSTRAINT "commission_agreements_approved_by_user_id_fkey" FOREIGN KEY ("approved_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "vendor_settlements" ADD CONSTRAINT "vendor_settlements_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "vendor_settlements" ADD CONSTRAINT "vendor_settlements_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "commissions" ADD CONSTRAINT "commissions_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "payments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "commissions" ADD CONSTRAINT "commissions_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "commissions" ADD CONSTRAINT "commissions_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "commissions" ADD CONSTRAINT "commissions_agreement_id_fkey" FOREIGN KEY ("agreement_id") REFERENCES "commission_agreements"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "commissions" ADD CONSTRAINT "commissions_referral_id_fkey" FOREIGN KEY ("referral_id") REFERENCES "referrals"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "commissions" ADD CONSTRAINT "commissions_settlement_id_fkey" FOREIGN KEY ("settlement_id") REFERENCES "vendor_settlements"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "commission_adjustments" ADD CONSTRAINT "commission_adjustments_commission_id_fkey" FOREIGN KEY ("commission_id") REFERENCES "commissions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "commission_adjustments" ADD CONSTRAINT "commission_adjustments_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "commission_adjustments" ADD CONSTRAINT "commission_adjustments_settlement_id_fkey" FOREIGN KEY ("settlement_id") REFERENCES "vendor_settlements"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "commission_adjustments" ADD CONSTRAINT "commission_adjustments_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_author_user_id_fkey" FOREIGN KEY ("author_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
