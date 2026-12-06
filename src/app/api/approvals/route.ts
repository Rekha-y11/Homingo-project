
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";

export async function GET() {
    const auth = await getAuthenticatedUser();

    if (!auth) {
        return NextResponse.json(
            { error: "Unauthorized" },
            { status: 401 }
        );
    }

    const { data, error } = await auth.supabase
        .from("approvals")
        .select("id, user_id, task_id, action_type, action_payload, status, approved_at, expires_at, created_at")
        .eq("user_id", auth.user.id)
        .order("created_at", { ascending: false })
        .limit(100);

    if (error) {
        console.error("Failed to load approvals:", error.message);
        return NextResponse.json(
            { error: "Unable to load approvals" },
            { status: 500 }
        );
    }

    return NextResponse.json({ approvals: data });
}
