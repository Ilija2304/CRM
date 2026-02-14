import { PrismaClient, DealStatus, MembershipRole } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

async function main() {
  const email = "demo@demo.com";
  const password = "demo1234";
  const passwordHash = await bcrypt.hash(password, 10);

  const existing = await db.user.findUnique({ where: { email } });

  const user =
    existing ??
    (await db.user.create({
      data: {
        name: "Demo User",
        email,
        passwordHash,
      },
    }));

  // Create demo org + membership if missing
  let org = await db.organization.findFirst({
    where: { ownerId: user.id, name: "Demo Org" },
  });

  if (!org) {
    org = await db.organization.create({
      data: { name: "Demo Org", ownerId: user.id },
    });

    await db.membership.create({
      data: {
        userId: user.id,
        organizationId: org.id,
        role: MembershipRole.OWNER,
      },
    });
  }

  // Pipeline
  let pipeline = await db.pipeline.findFirst({
    where: { organizationId: org.id },
  });

  if (!pipeline) {
    pipeline = await db.pipeline.create({
      data: {
        organizationId: org.id,
        name: "Sales Pipeline",
      },
    });

    const stageNames = [
      "Incoming Leads",
      "Qualified",
      "Demo Scheduled",
      "Proposal",
      "Negotiation",
      "Closing",
    ];

    for (let i = 0; i < stageNames.length; i++) {
      await db.stage.create({
        data: { pipelineId: pipeline.id, name: stageNames[i], order: i },
      });
    }
  }

  const stages = await db.stage.findMany({
    where: { pipelineId: pipeline.id },
    orderBy: { order: "asc" },
  });

  // People + Company
  const person =
    (await db.person.findFirst({
      where: { organizationId: org.id, email: "taylor@example.com" },
    })) ??
    (await db.person.create({
      data: {
        organizationId: org.id,
        name: "Taylor Jordan",
        email: "taylor@example.com",
        phone: "+49 30 123456",
      },
    }));

  const company =
    (await db.company.findFirst({
      where: { organizationId: org.id, name: "Acme GmbH" },
    })) ??
    (await db.company.create({
      data: {
        organizationId: org.id,
        name: "Acme GmbH",
        website: "https://example.com",
      },
    }));

  // Deals
  const existingDeal = await db.deal.findFirst({
    where: { organizationId: org.id, title: "Starter subscription" },
  });

  if (!existingDeal) {
    await db.deal.createMany({
      data: [
        {
          organizationId: org.id,
          title: "Starter subscription",
          value: 12000,
          currency: "EUR",
          status: DealStatus.OPEN,
          stageId: stages[0].id,
          sortOrder: 0,
          personId: person.id,
          companyId: company.id,
        },
        {
          organizationId: org.id,
          title: "Enterprise rollout",
          value: 55000,
          currency: "EUR",
          status: DealStatus.OPEN,
          stageId: stages[2].id,
          sortOrder: 0,
          personId: person.id,
          companyId: company.id,
        },
      ],
    });
  }

  console.log("Seed complete.");
  console.log("Demo login:");
  console.log("  email:", email);
  console.log("  password:", password);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
