import "server-only";

import { google } from "googleapis";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getAuthorizedGoogleClient } from "./google";

export async function getGmailClient(
    supabase: SupabaseClient,
    userId: string
) {
    const oauth2Client = await getAuthorizedGoogleClient(supabase, userId);
    return google.gmail({
        version: "v1",
        auth: oauth2Client,
    });
}

export type GmailMessage = {
    id: string;
    threadId: string;
    sender: string;
    address: string;
    subject: string;
    preview: string;
    body: string;
    internalDate: string | null;
    unread: boolean;
    starred: boolean;
};

function decodeBody(data: string | undefined) {
    return data ? Buffer.from(data, "base64url").toString("utf8") : "";
}

function findPlainText(parts: Array<{
    mimeType?: string | null;
    body?: { data?: string | null } | null;
    parts?: unknown[] | null;
}>): string {
    for (const part of parts) {
        if (part.mimeType === "text/plain" && part.body?.data) {
            return decodeBody(part.body.data);
        }

        if (Array.isArray(part.parts)) {
            const nestedBody = findPlainText(part.parts as typeof parts);
            if (nestedBody) return nestedBody;
        }
    }

    return "";
}

function getMessageBody(payload: {
    mimeType?: string | null;
    body?: { data?: string | null } | null;
    parts?: unknown[] | null;
} | null | undefined) {
    if (!payload) return "";
    if (payload.mimeType === "text/plain" && payload.body?.data) {
        return decodeBody(payload.body.data);
    }
    return Array.isArray(payload.parts)
        ? findPlainText(payload.parts as Parameters<typeof findPlainText>[0])
        : "";
}

export async function searchEmails(
    supabase: SupabaseClient,
    userId: string,
    query: string,
    limit = 30
): Promise<GmailMessage[]> {
    const gmail = await getGmailClient(supabase, userId);
    const { data } = await gmail.users.messages.list({
        userId: "me",
        q: query || "in:inbox",
        maxResults: Math.max(1, Math.min(limit, 50)),
    });

    const messages = await Promise.all(
        (data.messages ?? []).flatMap(message =>
            message.id ? [gmail.users.messages.get({
                userId: "me",
                id: message.id,
                format: "full",
            })] : []
        )
    );

    return messages.map(({ data: message }) => {
        const headers = message.payload?.headers ?? [];
        const header = (name: string) =>
            headers.find(item => item.name?.toLowerCase() === name)?.value ?? "";
        const from = header("from");
        const emailMatch = from.match(/<([^>]+)>/);
        const address = emailMatch?.[1] ?? from;
        const sender = from.replace(/<[^>]+>/, "").replace(/^"|"$/g, "").trim() || address;
        const labels = message.labelIds ?? [];

        return {
            id: message.id ?? "",
            threadId: message.threadId ?? "",
            sender,
            address,
            subject: header("subject") || "(no subject)",
            preview: message.snippet ?? "",
            body: getMessageBody(message.payload),
            internalDate: message.internalDate ?? null,
            unread: labels.includes("UNREAD"),
            starred: labels.includes("STARRED"),
        };
    }).filter(message => message.id);
}

export async function getUnreadEmails(
    supabase: SupabaseClient,
    userId: string,
    limit: number
) {
    return {
        emails: await searchEmails(supabase, userId, "is:unread in:inbox", limit),
    };
}