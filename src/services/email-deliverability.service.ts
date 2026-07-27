import { logger } from "../utils/logger.js";

export interface QuickEmailVerificationResponse {
  result?: string;
  reason?: string;
  disposable?: string;
  accept_all?: string;
  role?: string;
  email?: string;
  user?: string;
  domain?: string;
  mx_record?: string;
  mx_domain?: string;
  safe_to_send?: string;
  did_you_mean?: string;
  success?: string | boolean;
  message?: string;
}

export class EmailDeliverabilityService {
  private apiKey: string;

  constructor(apiKey?: string) {
    this.apiKey = apiKey || process.env.QUICK_EMAIL_VERIFICATION_API_KEY || "";
  }

  async verifyEmail(email: string): Promise<boolean> {
    if (!this.apiKey) {
      logger.warn("QuickEmailVerification API key is missing");
      throw new Error("QuickEmailVerification API key is not configured");
    }

    const url = `https://api.quickemailverification.com/v1/verify?email=${encodeURIComponent(email)}&apikey=${encodeURIComponent(this.apiKey)}`;

    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`QuickEmailVerification API responded with status ${response.status}`);
      }

      const data = (await response.json()) as QuickEmailVerificationResponse;
      logger.info(`QuickEmailVerification response: result=${data.result}`);
      return data.result === "valid";
    } catch (err: any) {
      logger.warn(`Failed to verify email deliverability: ${err.message}`);
      throw err;
    }
  }
}
