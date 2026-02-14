import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { MembershipRole } from "@prisma/client";

const schema = z.object({
  name: z.string().min(1),
  orgName: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input." },
      { status: 400 }
    );
  }

  const { name, orgName, email, password } = parsed.data;

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json(
      { error: "An account with this email already exists." },
      { status: 409 }
    );
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const result = await db.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: { name, email, passwordHash },
    });

    const org = await tx.organization.create({
      data: { name: orgName, ownerId: user.id },
    });

    await tx.membership.create({
      data: {
        userId: user.id,
        organizationId: org.id,
        role: MembershipRole.OWNER,
      },
    });

    const pipeline = await tx.pipeline.create({
      data: { organizationId: org.id, name: "Sales Pipeline" },
    });

    const stageNames = [
      "Incoming Leads",
      "Qualified",
      "Demo Scheduled",
      "Proposal",
      "Negotiation",
      "Closing",
    ];

    const stages = [];
    for (let i = 0; i < stageNames.length; i++) {
      stages.push(
        await tx.stage.create({
          data: { pipelineId: pipeline.id, name: stageNames[i], order: i },
        })
      );
    }

    // Sample data
    const person = await tx.person.create({
      data: {
        organizationId: org.id,
        name: "Taylor Jordan",
        email: "taylor@example.com",
        phone: "+49 30 123456",
      },
    });

    const company = await tx.company.create({
      data: {
        organizationId: org.id,
        name: "Acme GmbH",
        website: "https://example.com",
      },
    });

    await tx.deal.create({
      data: {
        organizationId: org.id,
        title: "Starter subscription",
        value: 12000,
        currency: "EUR",
        stageId: stages[0].id,
        sortOrder: 0,
        personId: person.id,
        companyId: company.id,
      },
    });

    return { userId: user.id, orgId: org.id, pipelineId: pipeline.id };
  });

  return NextResponse.json({ ok: true, ...result });
}
