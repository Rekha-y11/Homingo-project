import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { parseDueAt } from "@/lib/task-utils";

type RouteContext = {
    params: Promise<{ id: string }>;
};

const statuses = ["pending", "in_progress", "completed", "cancelled"] as const;
const priorities = ["low", "medium", "high"] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function PATCH(request: Request, { params }: RouteContext) {
    const auth = await getAuthenticatedUser();
    if (!auth) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let value: unknown;
    try {
        value = await request.json();
    } catch {
        return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }

    if (!isRecord(value)) {
        return NextResponse.json({ error: "Invalid task updates" }, { status: 400 });
    }

    const updates: Record<string, string | null> = {};

    if (value.title !== undefined) {
        if (typeof value.title !== "string" || !value.title.trim() || value.title.trim().length > 200) {
            return NextResponse.json({ error: "Task title must be between 1 and 200 characters" }, { status: 400 });
        }
        updates.title = value.title.trim();
    }

    if (value.description !== undefined) {
        if (
            value.description !== null &&
            (typeof value.description !== "string" || value.description.length > 5000)
        ) {
            return NextResponse.json({ error: "Task description is invalid" }, { status: 400 });
        }
        updates.description =
            typeof value.description === "string" ? value.description.trim() : null;
    }

    if (value.status !== undefined) {
        if (typeof value.status !== "string" || !statuses.includes(value.status as (typeof statuses)[number])) {
            return NextResponse.json({ error: "Invalid task status" }, { status: 400 });
        }
        updates.status = value.status;
    }

    if (value.priority !== undefined) {
        if (typeof value.priority !== "string" || !priorities.includes(value.priority as (typeof priorities)[number])) {
            return NextResponse.json({ error: "Invalid task priority" }, { status: 400 });
        }
        updates.priority = value.priority;
    }

    if (value.dueAt !== undefined) {
        const dueAt = parseDueAt(value.dueAt);
        if (dueAt === undefined) {
            return NextResponse.json({ error: "Invalid task due date" }, { status: 400 });
        }
        updates.due_at = dueAt;
    }

    if (Object.keys(updates).length === 0) {
        return NextResponse.json({ error: "No valid task updates supplied" }, { status: 400 });
    }

    updates.updated_at = new Date().toISOString();
    const { id } = await params;
    const { data, error } = await auth.supabase
        .from("tasks")
        .update(updates)
        .eq("id", id)
        .eq("user_id", auth.user.id)
        .select("id, user_id, title, description, status, priority, due_at, created_at, updated_at")
        .maybeSingle();

    if (error) {
        console.error("Failed to update task:", error.message);
        return NextResponse.json({ error: "Unable to update task" }, { status: 500 });
    }

    if (!data) {
        return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    return NextResponse.json({ task: data });
}

export async function DELETE(_request: Request, { params }: RouteContext) {
    const auth = await getAuthenticatedUser();
    if (!auth) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const { data, error } = await auth.supabase
        .from("tasks")
        .delete()
        .eq("id", id)
        .eq("user_id", auth.user.id)
        .select("id")
        .maybeSingle();

    if (error) {
        console.error("Failed to delete task:", error.message);
        return NextResponse.json({ error: "Unable to delete task" }, { status: 500 });
    }

    if (!data) {
        return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
}
