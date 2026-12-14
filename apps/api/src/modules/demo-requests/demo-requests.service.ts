import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ApprovalStatus, ProductStatus } from '@prisma/client';
import { AuthenticatedPrincipal, DemoRequestItem, DemoRequestStatus } from '@softmart/contracts';
import { PrismaService } from '../../database/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateDemoRequestDto } from './dto/demo-requests.dto';

@Injectable()
export class DemoRequestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async createDemoRequest(
    principal: AuthenticatedPrincipal,
    dto: CreateDemoRequestDto,
  ): Promise<DemoRequestItem> {
    if (!principal.companyId) {
      throw new ForbiddenException(
        'Please complete manufacturing buyer company registration before requesting a demo.',
      );
    }

    const product = await this.prisma.product.findFirst({
      where: {
        id: dto.productId,
        status: ProductStatus.PUBLISHED,
        vendor: { approvalStatus: ApprovalStatus.APPROVED },
      },
      include: {
        vendor: { select: { id: true, displayName: true } },
      },
    });

    if (!product) {
      throw new NotFoundException('Published product not found.');
    }

    const demoRequest = await this.prisma.demoRequest.create({
      data: {
        companyId: principal.companyId,
        requestedByUserId: principal.userId,
        productId: product.id,
        vendorId: product.vendorId,
        contactName: dto.contactName,
        contactEmail: dto.contactEmail.toLowerCase(),
        contactPhone: dto.contactPhone,
        plantCount: dto.plantCount,
        preferredSlot: dto.preferredSlot,
        requirements: dto.requirements,
      },
    });

    await this.auditService.record({
      actorUserId: principal.userId,
      action: 'DEMO_REQUEST_CREATED',
      entityType: 'demo_request',
      entityId: demoRequest.id,
      metadata: {
        companyId: principal.companyId,
        productId: product.id,
        vendorId: product.vendorId,
      },
    });

    return {
      id: demoRequest.id,
      productId: product.id,
      productName: product.name,
      productSlug: product.slug,
      vendorId: product.vendorId,
      vendorName: product.vendor.displayName,
      contactName: demoRequest.contactName,
      contactEmail: demoRequest.contactEmail,
      contactPhone: demoRequest.contactPhone,
      plantCount: demoRequest.plantCount,
      preferredSlot: demoRequest.preferredSlot,
      requirements: demoRequest.requirements,
      status: demoRequest.status as unknown as DemoRequestStatus,
      createdAt: demoRequest.createdAt.toISOString(),
    };
  }

  async listMyCompanyDemoRequests(principal: AuthenticatedPrincipal): Promise<DemoRequestItem[]> {
    if (!principal.companyId) {
      throw new ForbiddenException('No manufacturing buyer company linked to this account.');
    }

    const records = await this.prisma.demoRequest.findMany({
      where: { companyId: principal.companyId },
      orderBy: { createdAt: 'desc' },
      include: {
        product: { select: { name: true, slug: true } },
        vendor: { select: { displayName: true } },
      },
    });

    return records.map((r) => ({
      id: r.id,
      productId: r.productId,
      productName: r.product.name,
      productSlug: r.product.slug,
      vendorId: r.vendorId,
      vendorName: r.vendor.displayName,
      contactName: r.contactName,
      contactEmail: r.contactEmail,
      contactPhone: r.contactPhone,
      plantCount: r.plantCount,
      preferredSlot: r.preferredSlot,
      requirements: r.requirements,
      status: r.status as unknown as DemoRequestStatus,
      createdAt: r.createdAt.toISOString(),
    }));
  }
}
