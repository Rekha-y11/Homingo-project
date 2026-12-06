import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";

type RouteContext = {
    params: Promise<{ id: string }>;
};

export async function GET(_request: Request, { params }: RouteContext) {
    const auth = await getAuthenticatedUser();
    if (!auth) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const { data, error } = await auth.supabase
        .from("approvals")
        .select("id, user_id, task_id, action_type, action_payload, status, approved_at, expires_at, created_at")
        .eq("id", id)
        .eq("user_id", auth.user.id)
        .maybeSingle();

    if (error) {
        console.error("Failed to load approval:", error.message);
        return NextResponse.json({ error: "Unable to load approval" }, { status: 500 });
    }

    if (!data) {
        return NextResponse.json({ error: "Approval not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, approval: data });
}

export async function PATCH(_request: Request, { params }: RouteContext) {
    const auth = await getAuthenticatedUser();
    if (!auth) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const now = new Date().toISOString();
    const { data, error } = await auth.supabase
        .from("approvals")
        .update({ status: "rejected" })
        .eq("id", id)
        .eq("user_id", auth.user.id)
        .eq("status", "pending")
        .or(`expires_at.is.null,expires_at.gt.${now}`)
        .select("id, task_id, action_type, action_payload, status, approved_at, expires_at")
        .maybeSingle();

    if (error) {
        console.error("Failed to reject action:", error.message);
        return NextResponse.json({ error: "Unable to reject action" }, { status: 500 });
    }

    if (!data) {
        return NextResponse.json(
            { error: "Approval not found, expired, or already processed" },
            { status: 409 }
        );
    }

    return NextResponse.json({ success: true, approval: data });
}
