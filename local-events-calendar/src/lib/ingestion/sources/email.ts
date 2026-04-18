import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";
import type { ContentSource, RawContentItem } from "./base";

export class EmailSource implements ContentSource {
  type = "email" as const;

  async fetch(config: Record<string, string>): Promise<RawContentItem[]> {
    const host = process.env.IMAP_HOST || "imap.gmail.com";
    const port = parseInt(process.env.IMAP_PORT || "993");
    const user = process.env.IMAP_USER;
    const pass = process.env.IMAP_PASSWORD;

    if (!user || !pass) {
      throw new Error("IMAP_USER and IMAP_PASSWORD are required");
    }

    const client = new ImapFlow({
      host,
      port,
      secure: true,
      auth: { user, pass },
      logger: false,
    });

    const items: RawContentItem[] = [];

    try {
      await client.connect();
      const lock = await client.getMailboxLock("INBOX");

      try {
        const since = new Date();
        since.setDate(since.getDate() - 7);

        const messages = client.fetch(
          {
            from: config.senderAddress,
            since,
          },
          {
            source: true,
            envelope: true,
          }
        );

        for await (const msg of messages) {
          if (!msg.source) continue;

          const parsed = await simpleParser(msg.source);
          const textContent =
            parsed.text || (typeof parsed.html === "string" ? parsed.html.replace(/<[^>]*>/g, " ") : "");

          items.push({
            externalId: parsed.messageId || msg.uid.toString(),
            content: textContent.slice(0, 50000),
            contentMetadata: {
              subject: parsed.subject,
              from: parsed.from?.text,
              date: parsed.date?.toISOString(),
              html: parsed.html ? true : false,
            },
            fetchedAt: new Date(),
          });
        }
      } finally {
        lock.release();
      }

      await client.logout();
    } catch (err) {
      await client.logout().catch(() => {});
      throw err;
    }

    return items;
  }
}
