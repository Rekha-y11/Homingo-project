import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { parseDueAt } from "@/lib/task-utils";

const priorities = ["low", "medium", "high"] as const;
type Priority = (typeof priorities)[number];

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function GET() {
    const auth = await getAuthenticatedUser();

    if (!auth) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data, error } = await auth.supabase
        .from("tasks")
        .select("id, user_id, title, description, status, priority, due_at, created_at, updated_at")
        .eq("user_id", auth.user.id)
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Failed to load tasks:", error.message);
        return NextResponse.json({ error: "Unable to load tasks" }, { status: 500 });
    }

    return NextResponse.json({ tasks: data });
}

export async function POST(request: Request) {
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
        return NextResponse.json({ error: "Invalid task details" }, { status: 400 });
    }

    const title = typeof value.title === "string" ? value.title.trim() : "";
    const description =
        value.description === null
            ? null
            : typeof value.description === "string"
              ? value.description.trim()
              : null;
    const priority = value.priority ?? "medium";
    const dueAt = value.dueAt === undefined ? null : parseDueAt(value.dueAt);

    if (
        !title ||
        title.length > 200 ||
        (value.description !== undefined &&
            value.description !== null &&
            typeof value.description !== "string") ||
        (typeof description === "string" && description.length > 5000) ||
        typeof priority !== "string" ||
        !priorities.includes(priority as Priority) ||
        dueAt === undefined
    ) {
        return NextResponse.json({ error: "Invalid task details" }, { status: 400 });
    }

    const now = new Date().toISOString();
    const { data, error } = await auth.supabase
        .from("tasks")
        .insert({
            user_id: auth.user.id,
            title,
            description,
            status: "pending",
            priority,
            due_at: dueAt,
            updated_at: now,
        })
        .select("id, user_id, title, description, status, priority, due_at, created_at, updated_at")
        .single();

    if (error) {
        console.error("Failed to create task:", error.message);
        return NextResponse.json({ error: "Unable to create task" }, { status: 500 });
    }

    return NextResponse.json({ task: data }, { status: 201 });
}
