import "dotenv/config";
import { redis } from "@/lib/redis/client";
import { prisma } from "@/lib/db/prisma";
import { matchFAQ, incrementFAQMatchCount } from "@/lib/rules/matcher";
import { getAIReply } from "@/lib/ai/claude";
import { sendReply, trackInbound } from "@/lib/instagram/sender";
import {
  getOrCreateConversation,
  saveMessage
} from "@/lib/instagram/conversations";
import { runLeadCaptureIfNeeded } from "@/lib/leads/capture";
import { updateLeadTag } from "@/lib/rules/tagger";
import { handleHandoff } from "@/lib/instagram/handoff";
import type { QueueEvent, BusinessHours } from "@/types";

const CONFIDENCE_THRESHOLD = 0.6;

function isWithinBusinessHours(hours: BusinessHours | null): boolean {
  if (!hours) return true;
  const now = new Date();
  const days = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;
  const today = days[now.getDay()];
  const range = hours[today];
  if (!range || range === "closed") return false;

  const [open, close] = range.split("-").map((s: string) => s.trim());
  const [oh, om = "0"] = open.split(":");
  const [ch, cm = "0"] = close.split(":");
  const minutes = now.getHours() * 60 + now.getMinutes();
  return minutes >= +oh * 60 + +om && minutes < +ch * 60 + +cm;
}

async function processOne(raw: string) {
  const event: QueueEvent = JSON.parse(raw);
  if (!event.messageText || !event.senderId || !event.recipientId) return;

  const business = await prisma.business.findUnique({
    where: { instagramPageId: event.recipientId }
  });
  if (!business) {
    console.warn(`No business found for pageId: ${event.recipientId}`);
    return;
  }

  await trackInbound(event.senderId);

  const convo = await getOrCreateConversation(business.id, event.senderId);

  if (convo.status === "WAITING_HUMAN") {
    console.log(`Conversation ${convo.id} waiting for human, skipping`);
    return;
  }

  await saveMessage(convo.id, "INBOUND", event.messageText);

  if (!isWithinBusinessHours(business.hours as BusinessHours)) {
    await sendReply(event.senderId, business.offHoursMessage, business.accessToken);
    await saveMessage(convo.id, "OUTBOUND", business.offHoursMessage);
    return;
  }

  const isEscalation = business.escalationKeywords.some((k) =>
    event.messageText.toLowerCase().includes(k.toLowerCase())
  );
  if (isEscalation) {
    await handleHandoff(convo, business, event.senderId, "ESCALATION_KEYWORD");
    await updateLeadTag(convo.id, event.messageText, { escalationKeywordMatched: true });
    return;
  }

  const faq = await matchFAQ(event.messageText, business.id);
  if (faq) {
    await sendReply(event.senderId, faq.answer, business.accessToken);
    await saveMessage(convo.id, "OUTBOUND", faq.answer, "FAQ_MATCH");
    await incrementFAQMatchCount(faq.id);
  } else {
    const ai = await getAIReply(event.messageText, business, convo.id);
    if (ai.confidence < CONFIDENCE_THRESHOLD) {
      await handleHandoff(convo, business, event.senderId, "LOW_CONFIDENCE");
      await updateLeadTag(convo.id, event.messageText, { lowConfidence: true });
      return;
    }
    await sendReply(event.senderId, ai.text, business.accessToken);
    await saveMessage(convo.id, "OUTBOUND", ai.text, "AI_REPLY", ai.confidence);
  }

  await runLeadCaptureIfNeeded(
    convo,
    business,
    event.senderId,
    event.messageText,
    business.accessToken
  );

  await updateLeadTag(convo.id, event.messageText);
}

async function main() {
  console.log("✅ Worker started, listening on dm:queue");

  while (true) {
    try {
      const item = await redis.brpop("dm:queue", 0);
      if (!item) continue;

      await processOne(item[1]).catch((e) => {
        console.error("Process failed:", e);
      });
    } catch (e) {
      console.error("Worker loop error:", e);
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
}

main();
