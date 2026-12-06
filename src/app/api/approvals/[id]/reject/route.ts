
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";

type Context = {
    params: Promise<{ id: string }>;
};

export async function POST(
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
        .from("approvals")
        .update({ status: "rejected" })
        .eq("id", id)
        .eq("user_id", auth.user.id)
        .eq("status", "pending")
        .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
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
            { error: "Approval not found, expired or already processed" },
            { status: 409 }
        );
    }

    return NextResponse.json({
        success: true,
        status: "rejected"
    });
}
