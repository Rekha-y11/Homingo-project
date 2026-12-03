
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
        .from("tasks")
        .select("*")
        .eq("user_id", auth.user.id)
        .order("created_at", { ascending: false });

    if (error) {
        return NextResponse.json(
            { error: error.message },
            { status: 500 }
        );
    }

    return NextResponse.json({ tasks: data });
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

    if (
        typeof body.title !== "string" ||
        !body.title.trim() ||
        body.title.length > 200
    ) {
        return NextResponse.json(
            { error: "Invalid task title" },
            { status: 400 }
        );
    }

    const { data, error } = await auth.supabase
        .from("tasks")
        .insert({
            user_id: auth.user.id,
            title: body.title.trim(),
            description: body.description ?? null,
            priority: ["low", "medium", "high"].includes(body.priority)
                ? body.priority
                : "medium",
            due_at: body.dueAt ?? null,
        })
        .select()
        .single();

    if (error) {
        return NextResponse.json(
            { error: error.message },
            { status: 500 }
        );
    }

    return NextResponse.json({ task: data }, { status: 201 });
}
