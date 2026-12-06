import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { oauth2Client, SCOPES } from "@/lib/google";
import { createClient } from "@/lib/supabase/server";
import { encryptToken } from "@/lib/token-encryption";

export async function GET(request: NextRequest) {
    const supabase = await createClient();
    const cookieStore = await cookies();

    // Verify current Supabase user
    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        return NextResponse.redirect(
            new URL("/login", request.url)
        );
    }

    const { searchParams } = new URL(request.url);

    const code = searchParams.get("code");
    const state = searchParams.get("state");

    const savedState = cookieStore.get(
        "google_oauth_state"
    )?.value;

    // Verify OAuth state
    if (!state || !savedState || state !== savedState) {
        return NextResponse.json(
            { error: "Invalid OAuth state" },
            { status: 400 }
        );
    }

    cookieStore.delete("google_oauth_state");

    if (!code) {
        return NextResponse.json(
            { error: "Authorization code missing" },
            { status: 400 }
        );
    }

    try {
        // Exchange authorization code
        const { tokens } = await oauth2Client.getToken(code);

        if (!tokens.access_token) {
            return NextResponse.json(
                { error: "Google did not return an access token" },
                { status: 400 }
            );
        }

        // Get Google account information
        oauth2Client.setCredentials(tokens);

        const oauth2 = await import("googleapis").then(
            ({ google }) => google.oauth2("v2")
        );

        const { data: googleUser } = await oauth2.userinfo.get({
            auth: oauth2Client,
        });

        if (!googleUser.email) {
            return NextResponse.json(
                { error: "Google account email missing" },
                { status: 400 }
            );
        }

        const connectedAccount: Record<string, unknown> = {
            user_id: user.id,
            provider: "google",
            email: googleUser.email,
            scopes: SCOPES,
            access_token: encryptToken(tokens.access_token),
            expires_at: tokens.expiry_date
                ? new Date(tokens.expiry_date).toISOString()
                : null,
        };

        if (tokens.refresh_token) {
            connectedAccount.refresh_token = encryptToken(
                tokens.refresh_token
            );
        }

        const { error } = await supabase
            .from("connected_accounts")
            .upsert(connectedAccount, {
                onConflict: "user_id,provider",
            });

        if (error) {
            console.error("Failed to save Google connected account:", error);
            return NextResponse.json(
                { error: "Failed to save connected Google account" },
                { status: 500 }
            );
        }
    } catch (error) {
        console.error("Google OAuth callback failed:", error);
        return NextResponse.json(
            { error: "Failed to complete Google OAuth" },
            { status: 500 }
        );
    }

    return NextResponse.redirect(
        new URL("/inbox?gmail=connected", request.url)
    );
}