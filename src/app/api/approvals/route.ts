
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
        .select("*")
        .eq("user_id", auth.user.id)
        .eq("status", "pending")
        .order("created_at", { ascending: false });

    if (error) {
        return NextResponse.json(
            { error: error.message },
            { status: 500 }
        );
    }

    return NextResponse.json({ approvals: data });
}
