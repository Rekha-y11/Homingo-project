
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
        .from("conversations")
        .select("*")
        .eq("user_id", auth.user.id)
        .order("created_at", { ascending: false });

    if (error) {
        return NextResponse.json(
            { error: error.message },
            { status: 500 }
        );
    }

    return NextResponse.json({ conversations: data });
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

    const title =
        typeof body.title === "string"
            ? body.title.trim()
            : "";

    if (!title || title.length > 150) {
        return NextResponse.json(
            { error: "Invalid conversation title" },
            { status: 400 }
        );
    }

    const { data, error } = await auth.supabase
        .from("conversations")
        .insert({
            user_id: auth.user.id,
            title,
        })
        .select()
        .single();

    if (error) {
        return NextResponse.json(
            { error: error.message },
            { status: 500 }
        );
    }

    return NextResponse.json(
        { conversation: data },
        { status: 201 }
    );
}
