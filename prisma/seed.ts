import { PrismaClient, ProductStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === 'production') {
    console.log('Skipping seed in production environment.');
    return;
  }

  const products = [
    {
      name: 'Ultrabook Pro 14',
      category: 'Laptops',
      description: '14-inch ultrabook with Intel Core i7, 16GB RAM, 1TB NVMe SSD.',
      price: 1799.99,
      status: ProductStatus.ACTIVE,
    },
    {
      name: 'PixelWave X',
      category: 'Smartphones',
      description: '6.7" AMOLED, 256GB storage, flagship camera system.',
      price: 1099.0,
      status: ProductStatus.ACTIVE,
    },
    {
      name: 'AeroBuds ANC',
      category: 'Audio',
      description: 'Wireless earbuds with adaptive noise cancellation and 30h battery.',
      price: 199.0,
      status: ProductStatus.ACTIVE,
    },
    {
      name: 'MechaKey TKL',
      category: 'Peripherals',
      description: 'Tenkeyless mechanical keyboard, hot-swappable, PBT keycaps.',
      price: 149.99,
      status: ProductStatus.ACTIVE,
    },
    {
      name: 'VisionDisplay 27 4K',
      category: 'Monitors',
      description: '27-inch 4K IPS monitor, 99% sRGB, HDR400.',
      price: 429.0,
      status: ProductStatus.OUT_OF_STOCK,
    },
    {
      name: 'GlideMouse Pro',
      category: 'Peripherals',
      description: 'Ergonomic wireless mouse with 8 programmable buttons.',
      price: 89.99,
      status: ProductStatus.ACTIVE,
    },
    {
      name: 'FlashDrive SSD 2TB',
      category: 'Storage',
      description: 'Portable USB-C NVMe SSD with 2TB capacity, 1050MB/s.',
      price: 219.5,
      status: ProductStatus.ACTIVE,
    },
    {
      name: 'TimeBand 7',
      category: 'Wearables',
      description: 'Smartwatch with GPS, ECG, and 5-day battery life.',
      price: 299.0,
      status: ProductStatus.INACTIVE,
    },
    {
      name: 'UniHub 9-in-1',
      category: 'Accessories',
      description: 'USB-C hub with HDMI 4K60, PD 100W, Ethernet, SD/TF.',
      price: 79.0,
      status: ProductStatus.ACTIVE,
    },
    {
      name: 'StreamRouter AX6000',
      category: 'Networking',
      description: 'Wi‑Fi 6 router with MU-MIMO and advanced QoS.',
      price: 329.0,
      status: ProductStatus.ACTIVE,
    },
  ];

  for (const product of products) {
    await prisma.product.upsert({
      where: { name: product.name },
      update: product,
      create: product,
    });
  }

  console.log('Seed completed.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });


