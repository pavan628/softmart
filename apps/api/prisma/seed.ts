import {
  ApprovalStatus,
  BillingCycle,
  DeploymentModel,
  PrismaClient,
  ProductStatus,
  ReviewStatus,
  UserRole,
} from '@prisma/client';

const prisma = new PrismaClient();

const INITIAL_CATEGORIES = [
  {
    name: 'Manufacturing ERP',
    slug: 'manufacturing-erp',
    description:
      'End-to-end production planning, bill of materials (BOM), shop-floor control, GST accounting, and multi-plant operations.',
    displayOrder: 1,
  },
  {
    name: 'Inventory & WMS',
    slug: 'inventory-wms',
    description:
      'Raw material tracking, barcode/RFID warehouse management, reorder automation, and batch/lot traceability.',
    displayOrder: 2,
  },
  {
    name: 'HR & Payroll',
    slug: 'hr-payroll',
    description:
      'Shift scheduling, biometric attendance, contract labour compliance, PF/ESIC/TDS statutory payroll for factories.',
    displayOrder: 3,
  },
  {
    name: 'B2B CRM',
    slug: 'b2b-crm',
    description:
      'Distributor management, OEM RFQs, quote-to-order pipelines, and field sales tracking for industrial teams.',
    displayOrder: 4,
  },
  {
    name: 'Quality Management',
    slug: 'quality-management',
    description:
      'ISO 9001 / IATF 16949 QMS, incoming QC, CAPA workflows, calibration logs, and non-conformance tracking.',
    displayOrder: 5,
  },
  {
    name: 'Plant Analytics',
    slug: 'plant-analytics',
    description:
      'OEE dashboards, machine downtime analytics, energy monitoring, and executive manufacturing BI.',
    displayOrder: 6,
  },
  {
    name: 'AI Automation',
    slug: 'ai-automation',
    description:
      'Predictive maintenance, computer vision defect inspection, demand forecasting, and automated procurement copilots.',
    displayOrder: 7,
  },
];

async function main(): Promise<void> {
  // 1. Seed Categories
  const categoryMap = new Map<string, string>();
  for (const category of INITIAL_CATEGORIES) {
    const record = await prisma.category.upsert({
      where: { slug: category.slug },
      update: {
        name: category.name,
        description: category.description,
        displayOrder: category.displayOrder,
        isActive: true,
      },
      create: category,
    });
    categoryMap.set(record.slug, record.id);
  }

  // 2. Seed Users
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@datainseek.in' },
    update: { fullName: 'Arvind Kulkarni', role: UserRole.PLATFORM_ADMIN, isActive: true },
    create: {
      firebaseUid: 'seed-platform-admin',
      email: 'admin@datainseek.in',
      fullName: 'Arvind Kulkarni',
      phone: '+91-9820000001',
      role: UserRole.PLATFORM_ADMIN,
    },
  });

  const buyerUser = await prisma.user.upsert({
    where: { email: 'procurement@bharatforging.in' },
    update: { fullName: 'Sneha Deshmukh', role: UserRole.CUSTOMER_ADMIN, isActive: true },
    create: {
      firebaseUid: 'seed-customer-admin',
      email: 'procurement@bharatforging.in',
      fullName: 'Sneha Deshmukh',
      phone: '+91-9820000002',
      role: UserRole.CUSTOMER_ADMIN,
    },
  });

  const vendorUser1 = await prisma.user.upsert({
    where: { email: 'founder@yantraerp.in' },
    update: { fullName: 'Rohan Nair', role: UserRole.VENDOR_ADMIN, isActive: true },
    create: {
      firebaseUid: 'seed-vendor-admin',
      email: 'founder@yantraerp.in',
      fullName: 'Rohan Nair',
      phone: '+91-9820000003',
      role: UserRole.VENDOR_ADMIN,
    },
  });

  const vendorUser2 = await prisma.user.upsert({
    where: { email: 'ops@udyogflow.in' },
    update: { fullName: 'Meera Patel', role: UserRole.VENDOR_ADMIN, isActive: true },
    create: {
      firebaseUid: 'seed-vendor-admin-2',
      email: 'ops@udyogflow.in',
      fullName: 'Meera Patel',
      phone: '+91-9820000004',
      role: UserRole.VENDOR_ADMIN,
    },
  });

  const vendorUser3 = await prisma.user.upsert({
    where: { email: 'founders@karmapulse.in' },
    update: { fullName: 'Vikramaditya Rao', role: UserRole.VENDOR_ADMIN, isActive: true },
    create: {
      firebaseUid: 'seed-vendor-admin-3',
      email: 'founders@karmapulse.in',
      fullName: 'Vikramaditya Rao',
      phone: '+91-9820000005',
      role: UserRole.VENDOR_ADMIN,
    },
  });

  const vendorUser4 = await prisma.user.upsert({
    where: { email: 'ai@drishtisense.in' },
    update: { fullName: 'Ananya Chatterjee', role: UserRole.VENDOR_ADMIN, isActive: true },
    create: {
      firebaseUid: 'seed-vendor-admin-4',
      email: 'ai@drishtisense.in',
      fullName: 'Ananya Chatterjee',
      phone: '+91-9820000006',
      role: UserRole.VENDOR_ADMIN,
    },
  });

  // 3. Seed Buyer Manufacturing Company
  const buyerCompany = await prisma.company.upsert({
    where: { gstin: '27AABCB1234F1Z5' },
    update: { legalName: 'Bharat Forging Works Pvt. Ltd.' },
    create: {
      legalName: 'Bharat Forging Works Pvt. Ltd.',
      tradeName: 'Bharat Forging',
      gstin: '27AABCB1234F1Z5',
      pan: 'AABCB1234F',
      gstinVerified: true,
      industrySector: 'Automotive & Forging',
      billingEmail: 'accounts@bharatforging.in',
      city: 'Pune',
      state: 'Maharashtra',
      employeeCount: 340,
      websiteUrl: 'https://bharatforging.example.in',
    },
  });

  await prisma.companyMember.upsert({
    where: {
      companyId_userId: { companyId: buyerCompany.id, userId: buyerUser.id },
    },
    update: { jobTitle: 'Head of Procurement & IT', isPrimary: true },
    create: {
      companyId: buyerCompany.id,
      userId: buyerUser.id,
      jobTitle: 'Head of Procurement & IT',
      isPrimary: true,
    },
  });

  // 4. Seed Approved Manufacturing SaaS Vendors
  const yantraVendor = await prisma.vendor.upsert({
    where: { slug: 'yantra-erp-solutions' },
    update: { approvalStatus: ApprovalStatus.APPROVED },
    create: {
      legalName: 'YantraERP Solutions Pvt. Ltd.',
      displayName: 'YantraERP',
      slug: 'yantra-erp-solutions',
      gstin: '29AABCY5678G1Z2',
      supportEmail: 'support@yantraerp.in',
      websiteUrl: 'https://yantraerp.example.in',
      description:
        'Cloud-native discrete manufacturing ERP built for Indian Tier-1/Tier-2 automotive and engineering MSMEs with GST e-invoicing and shop-floor MES.',
      headquartersCity: 'Bengaluru',
      headquartersState: 'Karnataka',
      defaultCommissionRateBps: 1500,
      approvalStatus: ApprovalStatus.APPROVED,
      approvedAt: new Date(),
      approvedByUserId: adminUser.id,
    },
  });

  await prisma.vendorMember.upsert({
    where: { vendorId_userId: { vendorId: yantraVendor.id, userId: vendorUser1.id } },
    update: { isPrimary: true },
    create: {
      vendorId: yantraVendor.id,
      userId: vendorUser1.id,
      jobTitle: 'Co-Founder & CTO',
      isPrimary: true,
    },
  });

  const udyogVendor = await prisma.vendor.upsert({
    where: { slug: 'udyogflow-systems' },
    update: { approvalStatus: ApprovalStatus.APPROVED },
    create: {
      legalName: 'UdyogFlow Systems Pvt. Ltd.',
      displayName: 'UdyogFlow',
      slug: 'udyogflow-systems',
      gstin: '24AABCU9012H1Z8',
      supportEmail: 'hello@udyogflow.in',
      websiteUrl: 'https://udyogflow.example.in',
      description:
        'AI-enabled quality management, OEE plant analytics, and warehouse traceability software for Indian process and discrete factories.',
      headquartersCity: 'Ahmedabad',
      headquartersState: 'Gujarat',
      defaultCommissionRateBps: 1500,
      approvalStatus: ApprovalStatus.APPROVED,
      approvedAt: new Date(),
      approvedByUserId: adminUser.id,
    },
  });

  await prisma.vendorMember.upsert({
    where: { vendorId_userId: { vendorId: udyogVendor.id, userId: vendorUser2.id } },
    update: { isPrimary: true },
    create: {
      vendorId: udyogVendor.id,
      userId: vendorUser2.id,
      jobTitle: 'VP Operations',
      isPrimary: true,
    },
  });

  const karmaVendor = await prisma.vendor.upsert({
    where: { slug: 'karmapulse-workforce' },
    update: { approvalStatus: ApprovalStatus.APPROVED },
    create: {
      legalName: 'KarmaPulse Workforce Tech Pvt. Ltd.',
      displayName: 'KarmaPulse',
      slug: 'karmapulse-workforce',
      gstin: '27AABCK3344J1Z9',
      supportEmail: 'care@karmapulse.in',
      websiteUrl: 'https://karmapulse.example.in',
      description:
        'Factory HR, biometric shift attendance, contract labour compliance, and automated PF/ESIC/PT payroll across 28 Indian states.',
      headquartersCity: 'Pune',
      headquartersState: 'Maharashtra',
      defaultCommissionRateBps: 1500,
      approvalStatus: ApprovalStatus.APPROVED,
      approvedAt: new Date(),
      approvedByUserId: adminUser.id,
    },
  });

  await prisma.vendorMember.upsert({
    where: { vendorId_userId: { vendorId: karmaVendor.id, userId: vendorUser3.id } },
    update: { isPrimary: true },
    create: {
      vendorId: karmaVendor.id,
      userId: vendorUser3.id,
      jobTitle: 'Managing Director',
      isPrimary: true,
    },
  });

  const drishtiVendor = await prisma.vendor.upsert({
    where: { slug: 'drishtisense-industrial-ai' },
    update: { approvalStatus: ApprovalStatus.APPROVED },
    create: {
      legalName: 'DrishtiSense Industrial AI Pvt. Ltd.',
      displayName: 'DrishtiSense AI',
      slug: 'drishtisense-industrial-ai',
      gstin: '33AABCD7788K1Z1',
      supportEmail: 'hello@drishtisense.in',
      websiteUrl: 'https://drishtisense.example.in',
      description:
        'Edge + cloud IIoT analytics, predictive CNC maintenance, and computer vision defect detection for high-throughput manufacturing lines.',
      headquartersCity: 'Chennai',
      headquartersState: 'Tamil Nadu',
      defaultCommissionRateBps: 1500,
      approvalStatus: ApprovalStatus.APPROVED,
      approvedAt: new Date(),
      approvedByUserId: adminUser.id,
    },
  });

  await prisma.vendorMember.upsert({
    where: { vendorId_userId: { vendorId: drishtiVendor.id, userId: vendorUser4.id } },
    update: { isPrimary: true },
    create: {
      vendorId: drishtiVendor.id,
      userId: vendorUser4.id,
      jobTitle: 'CEO & AI Architect',
      isPrimary: true,
    },
  });

  // Commission Agreements
  for (const vendor of [yantraVendor, udyogVendor, karmaVendor, drishtiVendor]) {
    const existingAgreement = await prisma.commissionAgreement.findFirst({
      where: { vendorId: vendor.id, isActive: true },
    });
    if (!existingAgreement) {
      await prisma.commissionAgreement.create({
        data: {
          vendorId: vendor.id,
          commissionRateBps: 1500,
          effectiveFrom: new Date('2026-01-01T00:00:00Z'),
          isActive: true,
          notes: 'Standard 15% SoftMart marketplace referral commission agreement.',
          approvedByUserId: adminUser.id,
        },
      });
    }
  }

  // 5. Seed Products, Features, Plans & Verified Reviews
  const catalogSeed = [
    {
      vendorId: yantraVendor.id,
      categorySlug: 'manufacturing-erp',
      name: 'Yantra ShopFloor ERP',
      slug: 'yantra-shopfloor-erp',
      tagline: 'Multi-plant BOM, MRP, Job-Work & GST e-Invoicing for Indian Discrete Manufacturers',
      description:
        'Built for auto-ancillary, sheet-metal, and machinery plants in India. Includes multi-level BOM, sub-contracting challans (GST ITC-04), production scheduling, and Tally/Zoho Books sync.',
      deploymentModel: DeploymentModel.CLOUD,
      targetSegment: 'MSME & Mid-Market (25–500 employees)',
      gstCompliant: true,
      vendorCheckoutUrl: 'https://yantraerp.example.in/checkout/softmart',
      averageRating: 4.8,
      reviewCount: 1,
      features: [
        { title: 'Multi-level BOM & Routing', categoryTag: 'Production', isHighlight: true },
        { title: 'GST e-Invoice & E-Way Bill Auto-Sync', categoryTag: 'Compliance', isHighlight: true },
        { title: 'Job-Work & ITC-04 Subcontracting', categoryTag: 'Shop Floor', isHighlight: true },
        { title: 'MRP & Vendor Purchase Requisitions', categoryTag: 'Procurement', isHighlight: false },
      ],
      plans: [
        {
          name: 'Starter Plant',
          code: 'starter-annual',
          billingCycle: BillingCycle.ANNUAL,
          priceInr: 72000,
          minSeats: 5,
          maxSeats: 15,
          trialDays: 14,
          featuresSummary: ['1 Plant Location', 'BOM & MRP', 'GST e-Invoicing'],
        },
        {
          name: 'Growth Plant',
          code: 'growth-annual',
          billingCycle: BillingCycle.ANNUAL,
          priceInr: 144000,
          minSeats: 10,
          maxSeats: 50,
          trialDays: 14,
          featuresSummary: ['Up to 3 Plants', 'Job-Work ITC-04', 'Tally & Barcode API'],
        },
      ],
      review: {
        rating: 5,
        title: 'Cut monthly GST reconciliation and job-work tracking by 70%',
        pros: 'Native ITC-04 challan tracking and intuitive shop-floor work orders.',
        cons: 'Custom BI reports require Growth tier or above.',
        body: 'We deployed Yantra ShopFloor ERP across two Pune forging units in 5 weeks. Production visibility improved dramatically.',
      },
    },
    {
      vendorId: udyogVendor.id,
      categorySlug: 'quality-management',
      name: 'UdyogFlow IATF QMS',
      slug: 'udyogflow-iatf-qms',
      tagline: 'Paperless Incoming QC, SPC Charts, Calibration & 8D CAPA for ISO/IATF Audits',
      description:
        'Eliminate clipboard inspection sheets on your factory floor. Track supplier PPM, incoming lot rejection, gauge calibration alerts, and audit-ready 8D CAPA workflows.',
      deploymentModel: DeploymentModel.HYBRID,
      targetSegment: 'Tier-1 / Tier-2 Automotive & Pharma',
      gstCompliant: true,
      vendorCheckoutUrl: 'https://udyogflow.example.in/checkout/softmart',
      averageRating: 4.6,
      reviewCount: 1,
      features: [
        { title: 'Incoming & In-Process Quality Gates', categoryTag: 'QC', isHighlight: true },
        { title: 'MSA & Gauge Calibration Alerts', categoryTag: 'Metrology', isHighlight: true },
        { title: '8D CAPA & Non-Conformance Ledger', categoryTag: 'Audits', isHighlight: true },
        { title: 'Real-time Cp / Cpk SPC Control Charts', categoryTag: 'Analytics', isHighlight: false },
      ],
      plans: [
        {
          name: 'Plant Quality Pro',
          code: 'plant-pro-annual',
          billingCycle: BillingCycle.ANNUAL,
          priceInr: 96000,
          minSeats: 5,
          maxSeats: 30,
          trialDays: 14,
          featuresSummary: ['Incoming & In-Process QC', 'Gauge Calibration Tracker', '8D CAPA Workflows'],
        },
      ],
      review: {
        rating: 5,
        title: 'Cleared IATF 16949 surveillance audit with zero major NCs',
        pros: 'Mobile tablet inspection on shop floor and automatic supplier PPM scorecards.',
        cons: 'Offline edge sync requires hybrid gateway setup.',
        body: 'UdyogFlow replaced 14 spreadsheets for our quality engineering team.',
      },
    },
    {
      vendorId: udyogVendor.id,
      categorySlug: 'inventory-wms',
      name: 'UdyogFlow SmartWMS',
      slug: 'udyogflow-smart-wms',
      tagline: 'QR/RFID Warehouse Bin Management, FIFO/FEFO & Raw Material Traceability',
      description:
        'Gain real-time stock accuracy across raw materials, WIP, and finished goods warehouses with handheld Android QR/barcode scanning and batch genealogy.',
      deploymentModel: DeploymentModel.CLOUD,
      targetSegment: 'Discrete, FMCG & Pharma Warehouses',
      gstCompliant: true,
      vendorCheckoutUrl: 'https://udyogflow.example.in/checkout/wms',
      averageRating: 4.5,
      reviewCount: 0,
      features: [
        { title: 'Bin & Rack Location Mapping', categoryTag: 'Storage', isHighlight: true },
        { title: 'FIFO / FEFO Batch Lot Traceability', categoryTag: 'Traceability', isHighlight: true },
        { title: 'Android Barcode / QR Pick-Pack', categoryTag: 'Mobility', isHighlight: true },
      ],
      plans: [
        {
          name: 'Warehouse Standard',
          code: 'wms-std-annual',
          billingCycle: BillingCycle.ANNUAL,
          priceInr: 84000,
          minSeats: 5,
          maxSeats: 25,
          trialDays: 14,
          featuresSummary: ['Up to 2 Warehouses', 'QR/Barcode Scanning', 'Reorder Point Alerts'],
        },
      ],
    },
    {
      vendorId: karmaVendor.id,
      categorySlug: 'hr-payroll',
      name: 'KarmaPulse Factory HR & Payroll',
      slug: 'karmapulse-factory-hr',
      tagline: 'Biometric Shift Rosters, Contract Labour & Statutory PF/ESIC/TDS Payroll',
      description:
        'Purpose-built for Indian factories with rotational 3-shift rosters, overtime rules, contractor headcount compliance (CLRA), and one-click ECR/ESIC filings.',
      deploymentModel: DeploymentModel.CLOUD,
      targetSegment: 'Factories (50–5,000+ Workers)',
      gstCompliant: true,
      vendorCheckoutUrl: 'https://karmapulse.example.in/checkout/softmart',
      averageRating: 4.7,
      reviewCount: 0,
      features: [
        { title: 'Biometric & Face-ID Shift Sync', categoryTag: 'Attendance', isHighlight: true },
        { title: 'Automated PF, ESIC, PT & LWF', categoryTag: 'Payroll', isHighlight: true },
        { title: 'Contract Labour (CLRA) Gate Pass', categoryTag: 'Compliance', isHighlight: true },
      ],
      plans: [
        {
          name: 'Plant Workforce',
          code: 'workforce-monthly',
          billingCycle: BillingCycle.MONTHLY,
          priceInr: 9500,
          minSeats: 10,
          maxSeats: 250,
          trialDays: 14,
          featuresSummary: ['Up to 250 Workers', 'Biometric Device Sync', 'PF/ESIC Challan Export'],
        },
        {
          name: 'Enterprise Multi-Site',
          code: 'enterprise-annual',
          billingCycle: BillingCycle.ANNUAL,
          priceInr: 180000,
          minSeats: 25,
          maxSeats: null,
          trialDays: 30,
          featuresSummary: ['Unlimited Sites', 'Contractor Compliance', 'SAP/ERP Cost-Center Export'],
        },
      ],
    },
    {
      vendorId: yantraVendor.id,
      categorySlug: 'b2b-crm',
      name: 'YantraDealer B2B CRM',
      slug: 'yantradealer-b2b-crm',
      tagline: 'OEM RFQ Tracking, Distributor Portals & Field Sales Route Management',
      description:
        'Manage long-cycle industrial OEM RFQs, multi-tier distributor pricing matrices, credit limits, and territory field-sales check-ins from one workspace.',
      deploymentModel: DeploymentModel.CLOUD,
      targetSegment: 'Industrial OEMs & Capital Goods',
      gstCompliant: true,
      vendorCheckoutUrl: 'https://yantraerp.example.in/checkout/crm',
      averageRating: 4.4,
      reviewCount: 0,
      features: [
        { title: 'OEM RFQ & Technical Quote Builder', categoryTag: 'Sales', isHighlight: true },
        { title: 'Distributor Credit Limit Controls', categoryTag: 'Channel', isHighlight: true },
        { title: 'Geo-Tagged Field Visit Logs', categoryTag: 'Field Ops', isHighlight: true },
      ],
      plans: [
        {
          name: 'Channel Growth',
          code: 'crm-growth-annual',
          billingCycle: BillingCycle.ANNUAL,
          priceInr: 60000,
          minSeats: 5,
          maxSeats: 40,
          trialDays: 14,
          featuresSummary: ['RFQ Pipeline', 'Distributor Self-Service', 'WhatsApp Quote Alerts'],
        },
      ],
    },
    {
      vendorId: drishtiVendor.id,
      categorySlug: 'plant-analytics',
      name: 'DrishtiSense OEE & Energy BI',
      slug: 'drishtisense-oee-bi',
      tagline: 'Real-Time Machine OEE, PLC/CNC Telemetry & Power Cost Per Unit Dashboards',
      description:
        'Connect Fanuc, Siemens, and Mitsubishi PLCs via OPC-UA/Modbus to monitor machine availability, performance, quality loss reasons, and kWh per part in real time.',
      deploymentModel: DeploymentModel.HYBRID,
      targetSegment: 'CNC, Injection Molding & Continuous Process',
      gstCompliant: true,
      vendorCheckoutUrl: 'https://drishtisense.example.in/checkout/oee',
      averageRating: 4.9,
      reviewCount: 0,
      features: [
        { title: 'Live Availability, Performance & Quality OEE', categoryTag: 'OEE', isHighlight: true },
        { title: 'OPC-UA / Modbus PLC Connectors', categoryTag: 'IIoT', isHighlight: true },
        { title: 'Energy kWh per Batch Attribution', categoryTag: 'Sustainability', isHighlight: true },
      ],
      plans: [
        {
          name: 'Line Starter (Up to 20 Machines)',
          code: 'oee-20-annual',
          billingCycle: BillingCycle.ANNUAL,
          priceInr: 150000,
          minSeats: 5,
          maxSeats: 25,
          trialDays: 21,
          featuresSummary: ['20 Connected Machines', 'Andon TV Displays', 'Shift Loss Pareto'],
        },
      ],
    },
    {
      vendorId: drishtiVendor.id,
      categorySlug: 'ai-automation',
      name: 'DrishtiVision Defect & Maintenance AI',
      slug: 'drishtivision-ai',
      tagline: 'Computer Vision Surface Defect Inspection & Predictive Bearing/Spindle Failure AI',
      description:
        'Deploy pre-trained industrial vision models for surface crack/burr detection alongside vibration anomaly AI that flags spindle wear 7–14 days before breakdown.',
      deploymentModel: DeploymentModel.ON_PREMISE,
      targetSegment: 'High-Volume Automotive & Precision Engineering',
      gstCompliant: true,
      vendorCheckoutUrl: 'https://drishtisense.example.in/checkout/ai',
      averageRating: 4.8,
      reviewCount: 0,
      features: [
        { title: 'Sub-50ms Edge Camera Defect Inspection', categoryTag: 'Computer Vision', isHighlight: true },
        { title: 'Predictive Vibration & Thermal Anomaly AI', categoryTag: 'Maintenance', isHighlight: true },
        { title: 'Automated Procurement Demand Copilot', categoryTag: 'AI Copilot', isHighlight: true },
      ],
      plans: [
        {
          name: 'Edge AI Cell',
          code: 'ai-cell-annual',
          billingCycle: BillingCycle.ANNUAL,
          priceInr: 240000,
          minSeats: 5,
          maxSeats: 20,
          trialDays: 14,
          featuresSummary: ['2 Camera Inspection Lines', 'Vibration Anomaly Alerts', 'On-Premise Edge Runtime'],
        },
      ],
    },
  ];

  for (const item of catalogSeed) {
    const categoryId = categoryMap.get(item.categorySlug)!;
    const product = await prisma.product.upsert({
      where: { slug: item.slug },
      update: {
        name: item.name,
        tagline: item.tagline,
        description: item.description,
        deploymentModel: item.deploymentModel,
        targetSegment: item.targetSegment,
        gstCompliant: item.gstCompliant,
        status: ProductStatus.PUBLISHED,
        averageRating: item.averageRating,
        reviewCount: item.reviewCount,
      },
      create: {
        vendorId: item.vendorId,
        categoryId,
        name: item.name,
        slug: item.slug,
        tagline: item.tagline,
        description: item.description,
        deploymentModel: item.deploymentModel,
        targetSegment: item.targetSegment,
        gstCompliant: item.gstCompliant,
        status: ProductStatus.PUBLISHED,
        vendorCheckoutUrl: item.vendorCheckoutUrl,
        averageRating: item.averageRating,
        reviewCount: item.reviewCount,
        approvedAt: new Date(),
        approvedByUserId: adminUser.id,
      },
    });

    const existingFeatureCount = await prisma.productFeature.count({
      where: { productId: product.id },
    });
    if (existingFeatureCount === 0) {
      await prisma.productFeature.createMany({
        data: item.features.map((f, index) => ({
          productId: product.id,
          title: f.title,
          categoryTag: f.categoryTag,
          isHighlight: f.isHighlight,
          displayOrder: index + 1,
        })),
      });
    }

    for (let i = 0; i < item.plans.length; i++) {
      const plan = item.plans[i]!;
      await prisma.subscriptionPlan.upsert({
        where: { productId_code: { productId: product.id, code: plan.code } },
        update: {
          name: plan.name,
          priceInr: plan.priceInr,
          billingCycle: plan.billingCycle,
          featuresSummary: plan.featuresSummary,
          isActive: true,
        },
        create: {
          productId: product.id,
          name: plan.name,
          code: plan.code,
          billingCycle: plan.billingCycle,
          priceInr: plan.priceInr,
          currency: 'INR',
          minSeats: plan.minSeats,
          maxSeats: plan.maxSeats,
          trialDays: plan.trialDays,
          featuresSummary: plan.featuresSummary,
          displayOrder: i + 1,
        },
      });
    }

    if (item.review) {
      await prisma.review.upsert({
        where: {
          productId_companyId_authorUserId: {
            productId: product.id,
            companyId: buyerCompany.id,
            authorUserId: buyerUser.id,
          },
        },
        update: {},
        create: {
          productId: product.id,
          companyId: buyerCompany.id,
          authorUserId: buyerUser.id,
          rating: item.review.rating,
          title: item.review.title,
          pros: item.review.pros,
          cons: item.review.cons,
          body: item.review.body,
          isVerifiedBuyer: true,
          status: ReviewStatus.PUBLISHED,
        },
      });
    }
  }

  console.log(
    `Seeded ${INITIAL_CATEGORIES.length} categories, 4 approved vendors, and ${catalogSeed.length} manufacturing SaaS products.`,
  );
}

main()
  .catch((error: unknown) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
