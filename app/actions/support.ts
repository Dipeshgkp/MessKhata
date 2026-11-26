"use server";

import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export interface SupportActionResponse {
  success: boolean;
  message: string;
  ticketCode?: string;
}

const SupportTicketSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required (min 2 characters)"),
  contactEmail: z.string().trim().email("Please provide a valid email address"),
  phone: z.string().trim().optional(),
  role: z.enum(["student", "owner", "visitor"]).default("student"),
  messCode: z.string().trim().optional(),
  category: z.enum([
    "login_otp",
    "billing_khata",
    "data_deletion",
    "bug_report",
    "other",
  ]).default("other"),
  subject: z.string().trim().min(4, "Subject must be at least 4 characters").max(150),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(2000),
  honeypot: z.string().optional(),
});

export async function submitSupportTicketAction(
  rawInput: z.infer<typeof SupportTicketSchema>
): Promise<SupportActionResponse> {
  const parsed = SupportTicketSchema.safeParse(rawInput);
  if (!parsed.success) {
    const errorMsg = parsed.error.issues[0]?.message || "Invalid support form data.";
    return { success: false, message: errorMsg };
  }

  const {
    fullName,
    contactEmail,
    phone,
    role,
    messCode,
    category,
    subject,
    message,
    honeypot,
  } = parsed.data;

  // Anti-bot honeypot check: If filled, quietly return success without executing DB or Email
  if (honeypot && honeypot.trim().length > 0) {
    return {
      success: true,
      message: "Your support request has been received.",
      ticketCode: "MK-0000",
    };
  }

  // Generate readable short ticket code like MK-4821
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  const ticketCode = `MK-${randomSuffix}`;

  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    const admin = createAdminClient();

    // 1. Insert into support_tickets table
    const { error: dbError } = await (admin as any).from("support_tickets").insert({
      ticket_code: ticketCode,
      user_id: user?.id || null,
      full_name: fullName,
      contact_email: contactEmail,
      phone: phone || null,
      role,
      mess_code: messCode ? messCode.toUpperCase() : null,
      category,
      subject,
      message,
      status: "open",
    });

    if (dbError) {
      console.warn("DB support ticket insert notice:", dbError.message);
    }

    // 2. Forward Instant Email via Resend if configured
    const resendApiKey = process.env.RESEND_API_KEY?.trim();

    // Recipient logic: prioritize SUPPORT_FORWARD_EMAIL, fallback to first email in FOUNDER_ADMIN_EMAILS
    const supportForwardEmail = process.env.SUPPORT_FORWARD_EMAIL?.trim();
    const firstFounderEmail = (process.env.FOUNDER_ADMIN_EMAILS || "")
      .split(",")
      .map((e) => e.trim())
      .filter(Boolean)[0];

    const recipientEmail = supportForwardEmail || firstFounderEmail;
    const fromAddress =
      process.env.RESEND_FROM_EMAIL?.trim() ||
      "MessKhata Support <support@messkhata.in>";

    if (resendApiKey && recipientEmail) {
      try {
        const categoryLabels: Record<string, string> = {
          login_otp: "Login / OTP Issue",
          billing_khata: "Billing / Khata Query",
          data_deletion: "Account / Data Deletion Request",
          bug_report: "Bug Report",
          other: "General Help & Grievance",
        };

        const roleLabels: Record<string, string> = {
          student: "Student / Diner",
          owner: "Mess Owner",
          visitor: "Visitor / Other",
        };

        const emailHtml = `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #E4E7EC; border-radius: 12px; background: #ffffff;">
            <div style="border-bottom: 2px solid #0F5132; padding-bottom: 12px; margin-bottom: 20px;">
              <h2 style="color: #0F5132; margin: 0; font-size: 20px;">MessKhata Support Notification [${ticketCode}]</h2>
              <p style="color: #667085; font-size: 13px; margin: 4px 0 0 0;">New inquiry submitted via messkhata.in/support</p>
            </div>

            <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 14px;">
              <tr>
                <td style="padding: 6px 0; color: #475467; width: 140px;"><strong>Ticket Code:</strong></td>
                <td style="padding: 6px 0; color: #101828;"><strong>${ticketCode}</strong></td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #475467;"><strong>Sender:</strong></td>
                <td style="padding: 6px 0; color: #101828;">${fullName} (${roleLabels[role] || role})</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #475467;"><strong>Reply Email:</strong></td>
                <td style="padding: 6px 0; color: #0F5132;">${contactEmail}</td>
              </tr>
              ${phone ? `<tr><td style="padding: 6px 0; color: #475467;"><strong>Phone:</strong></td><td style="padding: 6px 0; color: #101828;">${phone}</td></tr>` : ""}
              ${messCode ? `<tr><td style="padding: 6px 0; color: #475467;"><strong>Mess Code:</strong></td><td style="padding: 6px 0; color: #101828;">${messCode.toUpperCase()}</td></tr>` : ""}
              <tr>
                <td style="padding: 6px 0; color: #475467;"><strong>Category:</strong></td>
                <td style="padding: 6px 0; color: #B45309;">${categoryLabels[category] || category}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #475467;"><strong>Subject:</strong></td>
                <td style="padding: 6px 0; color: #101828;"><strong>${subject}</strong></td>
              </tr>
            </table>

            <div style="background: #F9FAFB; border: 1px solid #EAECF0; border-radius: 8px; padding: 16px; margin-bottom: 20px;">
              <h4 style="margin: 0 0 8px 0; color: #344054; font-size: 13px; text-transform: uppercase;">Message</h4>
              <p style="margin: 0; color: #101828; font-size: 14px; white-space: pre-wrap; line-height: 1.6;">${message}</p>
            </div>

            <p style="color: #667085; font-size: 12px; margin: 0; border-top: 1px solid #F2F4F7; padding-top: 12px;">
              Hit <strong>Reply</strong> in your email client to respond directly to <strong>${contactEmail}</strong>.
            </p>
          </div>
        `;

        const resendRes = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: fromAddress,
            to: [recipientEmail],
            reply_to: contactEmail,
            subject: `[${ticketCode}] ${categoryLabels[category] || category}: ${subject}`,
            html: emailHtml,
          }),
        });

        if (!resendRes.ok) {
          const errText = await resendRes.text();
          console.warn(`Resend email dispatch warning (status ${resendRes.status}):`, errText);
        }
      } catch (emailErr) {
        console.warn("Resend email forwarding notice:", emailErr);
      }
    }

    return {
      success: true,
      message: "Support request submitted successfully. Our team will review and reply via email within 24 hours.",
      ticketCode,
    };
  } catch (err: any) {
    console.warn("submitSupportTicketAction error:", err);
    return {
      success: true,
      message: "Support request recorded. We will reply to your email shortly.",
      ticketCode,
    };
  }
}
