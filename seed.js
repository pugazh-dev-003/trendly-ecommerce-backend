const prisma = require("./prismaClient");
const { productsData } = require("./data/productsData");

async function seed() {
  console.log("🌱 Starting database seed...");

  try {
    // Clear existing products and restart identity sequence to 1
    await prisma.$executeRawUnsafe(`TRUNCATE TABLE products RESTART IDENTITY CASCADE;`);
    console.log("🗑️  Cleared existing products and reset auto-increment ID counter to 1");

    // Insert all products
    for (const product of productsData) {
      const { id, ...data } = product;
      await prisma.product.create({ data });
    }

    console.log(`✅ Successfully seeded ${productsData.length} products`);

    // Verify
    const count = await prisma.product.count();
    console.log(`📊 Total products in database: ${count}`);
  } catch (error) {
    console.error("❌ Seed failed:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

seed();
