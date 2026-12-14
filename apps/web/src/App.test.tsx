import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import App from './App';

describe('SoftMart Web App', () => {
  it('renders the SoftMart marketplace homepage with categories and featured products', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((input: string | URL) => {
        const url = String(input);
        if (url.includes('/categories')) {
          return Promise.resolve({
            ok: true,
            json: async () => ({
              success: true,
              timestamp: new Date().toISOString(),
              data: [
                {
                  id: 'cat-1',
                  name: 'Manufacturing ERP',
                  slug: 'manufacturing-erp',
                  description: 'BOM and GST ERP',
                  displayOrder: 1,
                  productCount: 1,
                },
              ],
            }),
          });
        }
        if (url.includes('/products')) {
          return Promise.resolve({
            ok: true,
            json: async () => ({
              success: true,
              timestamp: new Date().toISOString(),
              data: {
                items: [
                  {
                    id: 'prod-1',
                    name: 'Yantra ShopFloor ERP',
                    slug: 'yantra-shopfloor-erp',
                    tagline: 'Multi-plant BOM & GST ERP',
                    deploymentModel: 'CLOUD',
                    targetSegment: 'MSME',
                    gstCompliant: true,
                    status: 'PUBLISHED',
                    averageRating: 4.8,
                    reviewCount: 1,
                    startingPriceInr: 72000,
                    startingBillingCycle: 'ANNUAL',
                    category: { id: 'cat-1', name: 'Manufacturing ERP', slug: 'manufacturing-erp' },
                    vendor: {
                      id: 'vend-1',
                      displayName: 'YantraERP',
                      slug: 'yantra-erp-solutions',
                      headquartersCity: 'Bengaluru',
                      headquartersState: 'Karnataka',
                    },
                    highlights: ['Multi-level BOM & Routing'],
                  },
                ],
                meta: { page: 1, limit: 3, totalItems: 1, totalPages: 1 },
              },
            }),
          });
        }
        return Promise.resolve({
          ok: true,
          json: async () => ({
            success: true,
            timestamp: new Date().toISOString(),
            data: {
              status: 'ok',
              service: 'softmart-api',
              version: '0.1.0',
              environment: 'test',
              uptimeSeconds: 1,
              timestamp: new Date().toISOString(),
              checks: {
                database: { status: 'up', latencyMs: 2 },
                firebase: { configured: false, mode: 'unconfigured' },
              },
            },
          }),
        });
      }),
    );

    render(<App />);

    expect(screen.getByText('SoftMart')).toBeInTheDocument();
    expect(
      screen.getByText(/Discover Verified B2B Software for Indian Factories/i),
    ).toBeInTheDocument();
    expect(await screen.findByText('Yantra ShopFloor ERP')).toBeInTheDocument();
    expect(await screen.findByText(/API 0\.1\.0/i)).toBeInTheDocument();
  });
});
