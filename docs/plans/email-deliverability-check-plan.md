# Email Deliverability Check Implementation Plan

## Overview
Add email deliverability verification functionality for authors using QuickEmailVerification API.

## Decided Specifications

### 1. Environment & API Key Configuration
- Add `QUICK_EMAIL_VERIFICATION_API_KEY` to `.env` (and `.env.example` if applicable).
- `EmailDeliverabilityService` receives the API key via environment/config.
- Authors without an email (`email` is `null`) are excluded from verification calls.

### 2. Database Schema & Re-verification Prevention
- Add `is_email_deliverable Boolean @default(false)` to `author` table in `prisma/schema.prisma`.
- Add `email_checked_at DateTime?` to `author` table to prevent re-verifying undeliverable emails repeatedly.
- Verification query targets `WHERE email IS NOT NULL AND is_email_deliverable = false AND email_checked_at IS NULL LIMIT 10`.

### 3. Service Layer
- Create `EmailDeliverabilityService` in `src/services/email-deliverability.service.ts`.
- Calls `https://api.quickemailverification.com/v1/verify?email={email}&apikey={apikey}`.
- Interpret `result === "valid"` from QuickEmailVerification API response as `is_email_deliverable = true`.
- Per-author error resilience: catch network/API errors per author, log warnings, and skip setting `email_checked_at` for failed requests so they remain eligible for retry.

### 4. Repository & Controller Endpoint
- In `AuthorRepository`:
  - `findUnverifiedAuthors(limit: number)`: queries `WHERE email IS NOT NULL AND is_email_deliverable = false AND email_checked_at IS NULL LIMIT limit`.
  - `updateDeliverability(id: number, isDeliverable: boolean, checkedAt: Date)`: updates author status.
- In `AuthorService`:
  - `verifyAuthorEmails(limit: number)`: retrieves up to `limit` unverified authors, calls `EmailDeliverabilityService`, updates DB, and returns `processedCount`.
- In `AuthorController`:
  - Add `verifyEmails` handler.
- In `AuthorRoutes`:
  - Mount `POST /authors/verify-emails`.
- Exact Response Payload:
  ```json
  {
    "message": "Processed authors for email deliverability",
    "processedCount": 10
  }
  ```

## Verification Plan
1. Run Prisma migration / generate client.
2. Run unit / integration tests to verify database query, service API call mock, and controller endpoint.
3. Test `POST /authors/verify-emails` with mock API / real test email.
