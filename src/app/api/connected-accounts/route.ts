
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { createOAuth2Client } from "@/lib/google";
import { decryptToken } from "@/lib/token-encryption";

export async function GET() {
    const auth = await getAuthenticatedUser();

    if (!auth) {
        return NextResponse.json(
            { error: "Unauthorized" },
            { status: 401 }
        );
    }

    const { data, error } = await auth.supabase
        .from("connected_accounts")
        .select("id, provider, email, scopes, created_at")
        .eq("user_id", auth.user.id);

    if (error) {
        return NextResponse.json(
            { error: error.message },
            { status: 500 }
        );
    }

    return NextResponse.json({ accounts: data });
}

export async function DELETE() {
    const auth = await getAuthenticatedUser();

    if (!auth) {
        return NextResponse.json(
            { error: "Unauthorized" },
            { status: 401 }
        );
    }

    const { data: account, error: accountError } = await auth.supabase
        .from("connected_accounts")
        .select("encrypted_refresh_token")
        .eq("user_id", auth.user.id)
        .eq("provider", "google")
        .maybeSingle();

    if (accountError) {
        return NextResponse.json(
            { error: "Unable to load Google account credentials" },
            { status: 500 }
        );
    }

    const { error: deleteError } = await auth.supabase
        .from("connected_accounts")
        .delete()
        .eq("user_id", auth.user.id)
        .eq("provider", "google");

    if (deleteError) {
        return NextResponse.json(
            { error: "Unable to disconnect Google account" },
            { status: 500 }
        );
    }

    if (!account?.encrypted_refresh_token) {
        return NextResponse.json({ success: true });
    }

    try {
        const token = decryptToken(account.encrypted_refresh_token);
        await createOAuth2Client().revokeToken(token);
        return NextResponse.json({ success: true });
    } catch (error) {
        console.error(
            "Google credentials were removed locally but revocation failed:",
            error instanceof Error ? error.message : "Unknown error"
        );
        return NextResponse.json({
            success: true,
            warning: "Google access was removed from RUUP, but could not be revoked at Google. You can also revoke access in your Google account settings.",
        });
    }
}
