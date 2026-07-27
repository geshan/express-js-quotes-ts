# 1. Email Deliverability Verification Architecture

- Status: Accepted
- Date: 2026-07-27

## Context
We need to verify whether an author's email address is deliverable using the QuickEmailVerification API.
Because `is_email_deliverable` defaults to `false`, querying `WHERE is_email_deliverable = false` directly would repeatedly select already-verified undeliverable authors on every batch run, causing an infinite loop of redundant API requests and consuming quota.

## Decision
1. Add `is_email_deliverable Boolean @default(false)` and `email_checked_at DateTime?` to the `author` model.
2. Query target unverified authors using `WHERE email IS NOT NULL AND is_email_deliverable = false AND email_checked_at IS NULL LIMIT 10`.
3. Create `EmailDeliverabilityService` to call QuickEmailVerification API (`result === "valid"` means deliverable).
4. Implement per-author error handling: if an API call fails for a single author, log a warning and skip setting `email_checked_at` for that author so it can be retried later, without failing the entire batch.
5. Expose endpoint `POST /authors/verify-emails` returning:
   ```json
   {
     "message": "Processed authors for email deliverability",
     "processedCount": 10
   }
   ```

## Consequences
- Unverified authors are processed cleanly in 10-item batches.
- Invalid emails are checked once and marked with `email_checked_at`, preventing quota drain on subsequent runs.
- Isolated API failures do not block processing of remaining authors in a batch.
