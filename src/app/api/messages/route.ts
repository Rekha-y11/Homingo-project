
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";

export async function GET(request: Request) {
    const auth = await getAuthenticatedUser();

    if (!auth) {
        return NextResponse.json(
            { error: "Unauthorized" },
            { status: 401 }
        );
    }

    const { searchParams } = new URL(request.url);
    const conversationId = searchParams.get("conversationId");

    if (!conversationId) {
        return NextResponse.json(
            { error: "conversationId is required" },
            { status: 400 }
        );
    }

    const { data, error } = await auth.supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true });

    if (error) {
        return NextResponse.json(
            { error: error.message },
            { status: 500 }
        );
    }

    return NextResponse.json({ messages: data });
}

export async function POST(request: Request) {
    const auth = await getAuthenticatedUser();

    if (!auth) {
        return NextResponse.json(
            { error: "Unauthorized" },
            { status: 401 }
        );
    }

    const body = await request.json();

    const conversationId = body.conversationId;
    const content =
        typeof body.content === "string"
            ? body.content.trim()
            : "";

    if (
        typeof conversationId !== "string" ||
        !content ||
        content.length > 20000 ||
        !["user", "assistant"].includes(body.role)
    ) {
        return NextResponse.json(
            { error: "Invalid message data" },
            { status: 400 }
        );
    }

    // Verify conversation ownership
    const { data: conversation } = await auth.supabase
        .from("conversations")
        .select("id")
        .eq("id", conversationId)
        .eq("user_id", auth.user.id)
        .maybeSingle();

    if (!conversation) {
        return NextResponse.json(
            { error: "Conversation not found" },
            { status: 404 }
        );
    }

    const { data, error } = await auth.supabase
        .from("messages")
        .insert({
            conversation_id: conversationId,
            role: body.role,
            content,
        })
        .select()
        .single();

    if (error) {
        return NextResponse.json(
            { error: error.message },
            { status: 500 }
        );
    }

    return NextResponse.json({ message: data }, { status: 201 });
}
