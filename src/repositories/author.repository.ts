import { prisma } from "../config/database.js";
import { author } from "@prisma/client";

export class AuthorRepository {
  async create(data: { name: string; email?: string }): Promise<author> {
    return prisma.author.create({
      data,
    });
  }

  async findAll(): Promise<author[]> {
    return prisma.author.findMany({
      orderBy: { name: "asc" },
    });
  }

  async findByName(name: string): Promise<author | null> {
    return prisma.author.findUnique({
      where: { name },
    });
  }

  async findByEmail(email: string): Promise<author | null> {
    return prisma.author.findUnique({
      where: { email },
    });
  }

  async findUnverifiedAuthors(limit: number = 10): Promise<author[]> {
    return prisma.author.findMany({
      where: {
        email: { not: null },
        is_email_deliverable: false,
        email_checked_at: null,
      },
      take: limit,
    });
  }

  async updateDeliverabilityStatus(id: number, isDeliverable: boolean, checkedAt: Date): Promise<author> {
    return prisma.author.update({
      where: { id },
      data: {
        is_email_deliverable: isDeliverable,
        email_checked_at: checkedAt,
      },
    });
  }
}
