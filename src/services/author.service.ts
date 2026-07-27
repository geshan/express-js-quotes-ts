import { AuthorRepository } from "../repositories/author.repository.js";
import { EmailDeliverabilityService } from "./email-deliverability.service.js";
import { author } from "@prisma/client";

export class AuthorService {
  constructor(
    private authorRepository: AuthorRepository,
    private emailDeliverabilityService: EmailDeliverabilityService = new EmailDeliverabilityService()
  ) {}

  async createAuthor(data: { name: string; email?: string }): Promise<author> {
    if (!data.name || data.name.trim() === "") {
      throw new Error("Author name is required");
    }

    const existingByName = await this.authorRepository.findByName(data.name);
    if (existingByName) {
      throw new Error("Author name or email already exists");
    }

    if (data.email) {
      const existingByEmail = await this.authorRepository.findByEmail(data.email);
      if (existingByEmail) {
        throw new Error("Author name or email already exists");
      }
    }

    return this.authorRepository.create({
      name: data.name.trim(),
      email: data.email?.trim() || undefined,
    });
  }

  async getAllAuthors(): Promise<author[]> {
    return this.authorRepository.findAll();
  }

  async verifyAuthorEmails(limit: number = 10): Promise<{ processedCount: number }> {
    const unverifiedAuthors = await this.authorRepository.findUnverifiedAuthors(limit);
    let processedCount = 0;

    for (const authorRecord of unverifiedAuthors) {
      if (!authorRecord.email) {
        continue;
      }

      try {
        const isDeliverable = await this.emailDeliverabilityService.verifyEmail(authorRecord.email);
        await this.authorRepository.updateDeliverabilityStatus(authorRecord.id, isDeliverable, new Date());
        processedCount++;
      } catch (error) {
        // Per Option B decision: Catch error per author, skip setting email_checked_at so it can be retried
      }
    }

    return { processedCount };
  }
}
