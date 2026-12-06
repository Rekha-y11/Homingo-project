import { NextResponse } from "next/server";
import { GoogleAccountNotConnectedError } from "@/lib/google";
import { getAuthenticatedUser } from "@/lib/auth";
import { getGmailClient, searchEmails } from "@/lib/gmail";

function googleErrorResponse(error: unknown, message: string) {
    if (error instanceof GoogleAccountNotConnectedError) {
        return NextResponse.json({ error: error.message }, { status: 409 });
    }

    console.error(message, error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: message }, { status: 502 });
}

export async function GET(request: Request) {
    const auth = await getAuthenticatedUser();
    if (!auth) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get("query")?.trim() ?? "";
    if (query.length > 200) {
        return NextResponse.json({ error: "Search query is too long" }, { status: 400 });
    }

    const filter = searchParams.get("filter");
    const gmailQuery = [
        "in:inbox",
        filter === "unread" ? "is:unread" : "",
        filter === "starred" ? "is:starred" : "",
        query,
    ].filter(Boolean).join(" ");

    try {
        const emails = await searchEmails(auth.supabase, auth.user.id, gmailQuery, 40);
        return NextResponse.json({ emails });
    } catch (error) {
        return googleErrorResponse(error, "Unable to load Gmail messages.");
    }
}

export async function PATCH(request: Request) {
    const auth = await getAuthenticatedUser();
    if (!auth) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let body: { messageId?: unknown; action?: unknown };
    try {
        body = await request.json();
    } catch {
        return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }

    if (
        typeof body.messageId !== "string" ||
        !body.messageId ||
        !["read", "unread", "star", "unstar", "archive"].includes(String(body.action))
    ) {
        return NextResponse.json({ error: "Invalid Gmail action" }, { status: 400 });
    }

    try {
        const gmail = await getGmailClient(auth.supabase, auth.user.id);
        const action = body.action as "read" | "unread" | "star" | "unstar" | "archive";
        const addLabelIds: string[] = [];
        const removeLabelIds: string[] = [];

        if (action === "read") removeLabelIds.push("UNREAD");
        if (action === "unread") addLabelIds.push("UNREAD");
        if (action === "star") addLabelIds.push("STARRED");
        if (action === "unstar") removeLabelIds.push("STARRED");
        if (action === "archive") removeLabelIds.push("INBOX");

        await gmail.users.messages.modify({
            userId: "me",
            id: body.messageId,
            requestBody: { addLabelIds, removeLabelIds },
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        return googleErrorResponse(error, "Unable to update the Gmail message.");
    }
}
