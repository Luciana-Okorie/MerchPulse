import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { monthlyPnl, products } from "../src/lib/finance";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is required to seed the database.");
const adapter = new PrismaPg({ connectionString: databaseUrl });
const prisma = new PrismaClient({ adapter });

async function main() {
  const organization = await prisma.organization.upsert({
    where: { id: "demo-org" },
    update: { name: "Studio Goods" },
    create: { id: "demo-org", name: "Studio Goods" },
  });

  for (const [monthIndex, month] of monthlyPnl.entries()) {
    const date = new Date(Date.UTC(2026, monthIndex, 15));
    const records = [
      ["revenue", month.grossRevenue],
      ["discount", -month.discounts],
      ["refund", -month.refunds],
      ["cogs", -month.cogs],
      ["shipping", -month.shipping],
      ["transaction_fee", -month.transactionFees],
      ["advertising", -month.advertising],
      ["operating_expense", -month.operatingExpenses],
    ] as const;

    for (const [kind, amount] of records) {
      const externalId = `2026-${String(monthIndex + 1).padStart(2, "0")}-${kind}`;
      await prisma.financialRecord.upsert({
        where: {
          organizationId_source_externalId: {
            organizationId: organization.id,
            source: "merchpulse-demo",
            externalId,
          },
        },
        update: { kind, occurredAt: date, amountCents: amount * 100 },
        create: {
          organizationId: organization.id,
          source: "merchpulse-demo",
          externalId,
          kind,
          occurredAt: date,
          amountCents: amount * 100,
        },
      });
    }
  }

  for (const product of products) {
    await prisma.product.upsert({
      where: { organizationId_sku: { organizationId: organization.id, sku: product.sku } },
      update: { name: product.name, unitCostCents: Math.round((product.cogs / product.units) * 100) },
      create: {
        organizationId: organization.id,
        sku: product.sku,
        name: product.name,
        unitCostCents: Math.round((product.cogs / product.units) * 100),
      },
    });
  }

  console.log(`Seeded ${monthlyPnl.length} months and ${products.length} products for ${organization.name}.`);
}

main()
  .catch((error: unknown) => {
    console.error("Demo seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
