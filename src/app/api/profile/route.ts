import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function GET() {
    const auth = await getAuthenticatedUser();
    if (!auth) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    return NextResponse.json({
        profile: {
            name:
                typeof auth.user.user_metadata.full_name === "string"
                    ? auth.user.user_metadata.full_name
                    : typeof auth.user.user_metadata.name === "string"
                      ? auth.user.user_metadata.name
                      : "",
            email: auth.user.email ?? "",
        },
    });
}

export async function PATCH(request: Request) {
    const auth = await getAuthenticatedUser();
    if (!auth) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let value: unknown;
    try {
        value = await request.json();
    } catch {
        return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }

    if (!isRecord(value) || typeof value.name !== "string") {
        return NextResponse.json({ error: "Invalid profile details" }, { status: 400 });
    }

    const name = value.name.trim();
    if (!name || name.length > 100) {
        return NextResponse.json({ error: "Enter a valid full name" }, { status: 400 });
    }

    const { data, error } = await auth.supabase.auth.updateUser({
        data: { full_name: name },
    });

    if (error) {
        return NextResponse.json({ error: "Unable to save profile" }, { status: 500 });
    }

    return NextResponse.json({
        profile: {
            name,
            email: data.user.email ?? auth.user.email ?? "",
        },
    });
}
