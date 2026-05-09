import { prisma } from "@/lib/db/prisma";
import { sendWhatsAppAlert } from "@/lib/notifications/whatsapp";

function hasTwilioConfig(): boolean {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_WHATSAPP_FROM
  );
}

export async function sendCustomerWhatsAppFollowUp(
  leadId: string,
  reason: "LOW_CONFIDENCE" | "ESCALATION_KEYWORD" | "MANUAL" = "MANUAL"
) {
  const lead = await prisma.lead.findUnique({
    where: { id: leadId },
    include: { business: true }
  });
  if (!lead || !lead.phone) return;

  if (lead.whatsappSentAt) return;

  if (!hasTwilioConfig()) {
    await prisma.lead.update({
      where: { id: lead.id },
      data: { whatsappError: "Twilio WhatsApp is not configured." }
    });
    return;
  }

  const reasonText =
    reason === "LOW_CONFIDENCE"
      ? "I wanted to make sure you get the right answer"
      : "our team will help you from here";

  const body = `Hi${lead.name ? ` ${lead.name}` : ""}, this is ${lead.business.name}. ${reasonText}. We received your Instagram message${lead.serviceInterest ? ` about ${lead.serviceInterest}` : ""} and will follow up shortly.`;

  try {
    await sendWhatsAppAlert(lead.phone, body);
    await prisma.lead.update({
      where: { id: lead.id },
      data: { whatsappSentAt: new Date(), whatsappError: null }
    });
  } catch (error) {
    await prisma.lead.update({
      where: { id: lead.id },
      data: {
        whatsappError: error instanceof Error ? error.message.slice(0, 1000) : "WhatsApp send failed"
      }
    });
  }
}
