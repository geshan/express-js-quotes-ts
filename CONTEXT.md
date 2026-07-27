# Domain Context & Glossary

## Email Verification Context

### Terms

- **Email Deliverability**: The status indicating whether an author's email address is valid and capable of receiving email, determined via external QuickEmailVerification API.
- **Deliverable Author**: An author with `is_email_deliverable = true`.
- **Unchecked Author**: An author whose email has not yet been verified by QuickEmailVerification service (`email_checked_at` is `null`).
