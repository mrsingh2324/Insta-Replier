import { prisma } from "@/lib/db/prisma";
import { sendReply } from "./sender";
import { saveMessage } from "./conversations";
import { getOrCreateLead, setLeadCaptureState } from "@/lib/leads/capture";
import { sendCustomerWhatsAppFollowUp } from "@/lib/leads/customer-whatsapp";
import type { Business, Conversation } from "@prisma/client";

const HANDOFF_MSG =
  "I'll connect you with our team right away. They'll reach out to you shortly!";

export async function handleHandoff(
  conversation: Conversation,
  business: Business,
  senderId: string,
  reason: "ESCALATION_KEYWORD" | "LOW_CONFIDENCE"
) {
  const lead = await getOrCreateLead(conversation.id, business.id);
  const promptForPhone = lead.phone
    ? HANDOFF_MSG
    : `${HANDOFF_MSG} Please share your WhatsApp number here so we can follow up.`;

  await sendReply(senderId, promptForPhone, business.accessToken);
  await saveMessage(conversation.id, "OUTBOUND", promptForPhone, "HANDOFF");

  await prisma.conversation.update({
    where: { id: conversation.id },
    data: { status: "WAITING_HUMAN", handoffAt: new Date() }
  });

  const updatedLead = await prisma.lead.update({
    where: { id: lead.id },
    data: { status: "ESCALATED" }
  });

  if (updatedLead.phone) {
    await sendCustomerWhatsAppFollowUp(updatedLead.id, reason);
  } else {
    await setLeadCaptureState(conversation.id, "AWAITING_HANDOFF_PHONE");
  }

  const { fireStaffNotification } = await import("@/lib/notifications/dispatch");
  await fireStaffNotification(updatedLead.id, "ESCALATED", reason);
}
