import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { parseDueAt } from "@/lib/task-utils";

type RouteContext = {
    params: Promise<{ id: string }>;
};

const priorities = ["low", "medium", "high"] as const;
type Priority = (typeof priorities)[number];

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseTaskPayload(value: unknown) {
    if (!isRecord(value)) return null;

    const title = typeof value.title === "string" ? value.title.trim() : "";
    const description =
        value.description === null
            ? null
            : typeof value.description === "string"
              ? value.description.trim()
              : null;
    const priority = value.priority ?? "medium";
    const dueAt = value.due_at === undefined ? null : parseDueAt(value.due_at);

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
        return null;
    }

    return { title, description, priority, dueAt };
}

export async function POST(_request: Request, { params }: RouteContext) {
    const auth = await getAuthenticatedUser();
    if (!auth) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const { data: approval, error: loadError } = await auth.supabase
        .from("approvals")
        .select("id, user_id, task_id, action_type, action_payload, status, expires_at")
        .eq("id", id)
        .eq("user_id", auth.user.id)
        .maybeSingle();

    if (loadError) {
        console.error("Failed to load approval:", loadError.message);
        return NextResponse.json({ error: "Unable to approve action" }, { status: 500 });
    }
    if (!approval) {
        return NextResponse.json({ error: "Approval not found" }, { status: 404 });
    }
    if (
        approval.status !== "pending" ||
        (approval.expires_at && Date.parse(approval.expires_at) <= Date.now())
    ) {
        return NextResponse.json(
            { error: "Approval expired or already processed" },
            { status: 409 }
        );
    }

    let taskId: string | null = null;
    if (approval.action_type === "create_task") {
        if (approval.task_id) {
            return NextResponse.json(
                { error: "This approval is already linked to a task" },
                { status: 409 }
            );
        }

        const taskDetails = parseTaskPayload(approval.action_payload);
        if (!taskDetails) {
            return NextResponse.json(
                { error: "The task details in this approval are invalid" },
                { status: 422 }
            );
        }

        const { data: task, error: taskError } = await auth.supabase
            .from("tasks")
            .insert({
                user_id: auth.user.id,
                title: taskDetails.title,
                description: taskDetails.description,
                status: "pending",
                priority: taskDetails.priority,
                due_at: taskDetails.dueAt,
                updated_at: new Date().toISOString(),
            })
            .select("id")
            .single();

        if (taskError || !task) {
            console.error("Failed to create approved task:", taskError?.message);
            return NextResponse.json(
                { error: "Unable to create the approved task" },
                { status: 500 }
            );
        }
        taskId = task.id;
    }

    const now = new Date().toISOString();
    const { data, error } = await auth.supabase
        .from("approvals")
        .update({
            status: "approved",
            approved_at: now,
            ...(taskId ? { task_id: taskId } : {}),
        })
        .eq("id", id)
        .eq("user_id", auth.user.id)
        .eq("status", "pending")
        .or(`expires_at.is.null,expires_at.gt.${now}`)
        .select("id, task_id, action_type, action_payload, status, approved_at, expires_at")
        .maybeSingle();

    if (error || !data) {
        if (taskId) {
            const { error: cleanupError } = await auth.supabase
                .from("tasks")
                .delete()
                .eq("id", taskId)
                .eq("user_id", auth.user.id);
            if (cleanupError) {
                console.error("Failed to clean up task after approval conflict:", cleanupError.message);
            }
        }

        if (error) {
            console.error("Failed to approve action:", error.message);
            return NextResponse.json(
                { error: "Unable to complete this approval" },
                { status: 500 }
            );
        }
        return NextResponse.json(
            { error: "Approval expired or already processed" },
            { status: 409 }
        );
    }

    return NextResponse.json({ success: true, approval: data });
}
