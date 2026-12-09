// Cloudflare Pages Function: POST /api/inquiries/notify (the contact form).
// The logic and its required settings are in src/utils/inquiryHandler.ts.
import { handleInquiry, type InquiryEnv } from '../../../src/utils/inquiryHandler';

export const onRequest = ({ request, env }: { request: Request; env: InquiryEnv }) =>
  handleInquiry(request, env);
