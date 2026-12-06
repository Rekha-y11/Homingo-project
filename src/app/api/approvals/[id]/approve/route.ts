import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";

type RouteContext = {
    params: Promise<{ id: string }>;
};

export async function POST(_request: Request, { params }: RouteContext) {
    const auth = await getAuthenticatedUser();
    if (!auth) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const now = new Date().toISOString();
    const { data, error } = await auth.supabase
        .from("approvals")
        .update({ status: "approved", approved_at: now })
        .eq("id", id)
        .eq("user_id", auth.user.id)
        .eq("status", "pending")
        .or(`expires_at.is.null,expires_at.gt.${now}`)
        .select("id, task_id, action_type, action_payload, status, approved_at, expires_at")
        .maybeSingle();

    if (error) {
        console.error("Failed to approve action:", error.message);
        return NextResponse.json({ error: "Unable to approve action" }, { status: 500 });
    }

    if (!data) {
        return NextResponse.json(
            { error: "Approval not found, expired, or already processed" },
            { status: 409 }
        );
    }

    return NextResponse.json({ success: true, approval: data });
}
