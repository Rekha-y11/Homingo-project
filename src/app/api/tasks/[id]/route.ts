
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";

type Context = {
    params: Promise<{ id: string }>;
};

export async function PATCH(
    request: Request,
    { params }: Context
) {
    const auth = await getAuthenticatedUser();

    if (!auth) {
        return NextResponse.json(
            { error: "Unauthorized" },
            { status: 401 }
        );
    }

    const { id } = await params;
    const body = await request.json();

    const updates: Record<string, unknown> = {};

    if (typeof body.title === "string") {
        updates.title = body.title.trim();
    }

    if (
        ["pending", "in_progress", "completed", "cancelled"]
            .includes(body.status)
    ) {
        updates.status = body.status;
    }

    if (
        ["low", "medium", "high"].includes(body.priority)
    ) {
        updates.priority = body.priority;
    }

    if (body.dueAt === null || typeof body.dueAt === "string") {
        updates.due_at = body.dueAt;
    }

    updates.updated_at = new Date().toISOString();

    const { data, error } = await auth.supabase
        .from("tasks")
        .update(updates)
        .eq("id", id)
        .eq("user_id", auth.user.id)
        .select()
        .maybeSingle();

    if (error) {
        return NextResponse.json(
            { error: error.message },
            { status: 500 }
        );
    }

    if (!data) {
        return NextResponse.json(
            { error: "Task not found" },
            { status: 404 }
        );
    }

    return NextResponse.json({ task: data });
}

export async function DELETE(
    request: Request,
    { params }: Context
) {
    const auth = await getAuthenticatedUser();

    if (!auth) {
        return NextResponse.json(
            { error: "Unauthorized" },
            { status: 401 }
        );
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
        return NextResponse.json(
            { error: error.message },
            { status: 500 }
        );
    }

    if (!data) {
        return NextResponse.json(
            { error: "Task not found" },
            { status: 404 }
        );
    }

    return NextResponse.json({ success: true });
}
