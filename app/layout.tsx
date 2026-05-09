import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "InstaReply AI — Auto-reply to Instagram DMs",
  description: "AI-powered Instagram DM responder for small businesses"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
