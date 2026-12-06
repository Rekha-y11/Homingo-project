import "server-only";

import { getCalendarEvents as fetchCalendarEvents } from "@/lib/calendar";
import {
    getUnreadEmails as fetchUnreadEmails,
    searchEmails as fetchSearchEmails,
    type GmailMessage,
} from "@/lib/gmail";
import { createClient } from "@/lib/supabase/server";
import { parseDueAt } from "@/lib/task-utils";

async function getCurrentUserId(expectedUserId: string) {
    const supabase = await createClient();
    const {
        data: { user },
        error,
    } = await supabase.auth.getUser();

    if (error || !user || user.id !== expectedUserId) {
        throw new Error("Unauthorized");
    }

    return { supabase, userId: user.id };
}

function limitEmailContent(emails: GmailMessage[]) {
    return {
        emails: emails.slice(0, 10).map(email => ({
            ...email,
            body: email.body.slice(0, 3000),
            preview: email.preview.slice(0, 500),
        })),
    };
}

export async function getUnreadEmails(userId: string, limit = 20) {
    const { supabase, userId: authenticatedUserId } = await getCurrentUserId(userId);
    const result = await fetchUnreadEmails(
        supabase,
        authenticatedUserId,
        Math.max(1, Math.min(limit, 10))
    );
    return limitEmailContent(result.emails);
}

export async function searchEmails(userId: string, query: string, limit = 20) {
    const { supabase, userId: authenticatedUserId } = await getCurrentUserId(userId);
    const result = await fetchSearchEmails(
        supabase,
        authenticatedUserId,
        query,
        Math.max(1, Math.min(limit, 10))
    );
    return limitEmailContent(result);
}

export async function getCalendarEvents(
    userId: string,
    startDate: string,
    endDate: string
) {
    const { supabase, userId: authenticatedUserId } = await getCurrentUserId(userId);
    return fetchCalendarEvents(supabase, authenticatedUserId, startDate, endDate);
}

export async function createTaskApproval(
    userId: string,
    args: Record<string, unknown>
) {
    const { supabase, userId: authenticatedUserId } = await getCurrentUserId(userId);
    const title = typeof args.title === "string" ? args.title.trim() : "";
    const description =
        typeof args.description === "string" ? args.description.trim() : "";
    const hasInvalidDescription =
        args.description !== undefined &&
        args.description !== null &&
        typeof args.description !== "string";
    const priority = args.priority ?? "medium";
    const dueAt = args.dueDate === undefined ? null : parseDueAt(args.dueDate);

    if (
        !title ||
        title.length > 200 ||
        hasInvalidDescription ||
        description.length > 5000 ||
        typeof priority !== "string" ||
        !["low", "medium", "high"].includes(priority) ||
        dueAt === undefined
    ) {
        throw new Error("The requested task details are invalid.");
    }

    const now = new Date();
    const { data, error } = await supabase
        .from("approvals")
        .insert({
            user_id: authenticatedUserId,
            task_id: null,
            action_type: "create_task",
            action_payload: {
                title,
                description: description || null,
                priority,
                due_at: dueAt,
            },
            status: "pending",
            expires_at: new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString(),
        })
        .select("id, action_type, action_payload, status, expires_at, created_at")
        .single();

    if (error) {
        console.error("Failed to create task approval:", error.message);
        throw new Error("Unable to create an approval request for this task.");
    }

    return {
        approvalId: data.id,
        actionType: data.action_type,
        status: data.status,
        expiresAt: data.expires_at,
        title,
        message: "Approval request created. The task will only be created if the user approves it.",
    };
}

export async function executeAssistantFunction(
    userId: string,
    name: string,
    args: Record<string, unknown>
) {
    switch (name) {
        case "get_unread_emails": {
            const requestedLimit =
                args.limit === undefined
                    ? 10
                    : typeof args.limit === "number" && Number.isFinite(args.limit)
                      ? Math.floor(args.limit)
                      : null;
            if (requestedLimit === null) {
                throw new Error("Provide a numeric unread message limit.");
            }
            return getUnreadEmails(userId, Math.max(1, Math.min(requestedLimit, 20)));
        }
        case "search_emails": {
            if (
                typeof args.query !== "string" ||
                !args.query.trim() ||
                args.query.trim().length > 200
            ) {
                throw new Error("Provide an email search query under 200 characters.");
            }
            return searchEmails(userId, args.query.trim(), 10);
        }
        case "get_calendar_events": {
            if (
                typeof args.startDate !== "string" ||
                typeof args.endDate !== "string" ||
                !Number.isFinite(Date.parse(args.startDate)) ||
                !Number.isFinite(Date.parse(args.endDate)) ||
                Date.parse(args.endDate) <= Date.parse(args.startDate) ||
                Date.parse(args.endDate) - Date.parse(args.startDate) >
                    90 * 24 * 60 * 60 * 1000
            ) {
                throw new Error("Provide a valid calendar date range of 90 days or less.");
            }
            const result = await getCalendarEvents(userId, args.startDate, args.endDate);
            return { events: result.events.slice(0, 100) };
        }
        case "create_task":
            return createTaskApproval(userId, args);
        default:
            throw new Error(`Unsupported assistant tool: ${name}`);
    }
}