import { test } from "node:test";
import assert from "node:assert";
import { EmailDeliverabilityService } from "../src/services/email-deliverability.service.js";
import { AuthorService } from "../src/services/author.service.js";
import { author } from "@prisma/client";

class MockAuthorRepository {
  public authors: any[] = [];

  async findUnverifiedAuthors(limit: number = 10): Promise<any[]> {
    return this.authors
      .filter((a) => a.email !== null && !a.is_email_deliverable && a.email_checked_at === null)
      .slice(0, limit);
  }

  async updateDeliverabilityStatus(id: number, isDeliverable: boolean, checkedAt: Date): Promise<any> {
    const authorRecord = this.authors.find((a) => a.id === id);
    if (authorRecord) {
      authorRecord.is_email_deliverable = isDeliverable;
      authorRecord.email_checked_at = checkedAt;
    }
    return authorRecord;
  }
}

class MockEmailDeliverabilityService extends EmailDeliverabilityService {
  constructor(private mockResponses: Record<string, boolean>) {
    super("dummy-key");
  }

  override async verifyEmail(email: string): Promise<boolean> {
    if (email in this.mockResponses) {
      return this.mockResponses[email];
    }
    throw new Error(`API error for ${email}`);
  }
}

test("EmailDeliverabilityService - verify valid vs invalid email response", async () => {
  const service = new MockEmailDeliverabilityService({
    "valid@example.com": true,
    "invalid@example.com": false,
  });

  const validResult = await service.verifyEmail("valid@example.com");
  assert.strictEqual(validResult, true);

  const invalidResult = await service.verifyEmail("invalid@example.com");
  assert.strictEqual(invalidResult, false);
});

test("AuthorService - verifyAuthorEmails processes max 10 unverified authors and updates DB status", async () => {
  const mockRepo = new MockAuthorRepository();
  for (let i = 1; i <= 15; i++) {
    mockRepo.authors.push({
      id: i,
      name: `Author ${i}`,
      email: `author${i}@example.com`,
      is_email_deliverable: false,
      email_checked_at: null,
    });
  }

  const mockDeliverability = new MockEmailDeliverabilityService({
    "author1@example.com": true,
    "author2@example.com": false,
    "author3@example.com": true,
    // author4 will fail API call (not in dictionary)
    "author5@example.com": true,
    "author6@example.com": true,
    "author7@example.com": true,
    "author8@example.com": true,
    "author9@example.com": true,
    "author10@example.com": true,
  });

  const authorService = new AuthorService(mockRepo as any, mockDeliverability);
  const result = await authorService.verifyAuthorEmails(10);

  // 9 succeed, 1 fails (skipped email_checked_at set per Option B)
  assert.strictEqual(result.processedCount, 9);

  // Author 1 was deliverable
  assert.strictEqual(mockRepo.authors[0].is_email_deliverable, true);
  assert.notStrictEqual(mockRepo.authors[0].email_checked_at, null);

  // Author 2 was undeliverable
  assert.strictEqual(mockRepo.authors[1].is_email_deliverable, false);
  assert.notStrictEqual(mockRepo.authors[1].email_checked_at, null);

  // Author 4 failed API call, email_checked_at remains null for retry
  assert.strictEqual(mockRepo.authors[3].email_checked_at, null);

  // Unprocessed authors (11..15) remain unchecked
  assert.strictEqual(mockRepo.authors[10].email_checked_at, null);
});
