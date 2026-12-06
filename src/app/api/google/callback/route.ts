import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { google } from "googleapis";
import { createOAuth2Client, SCOPES } from "@/lib/google";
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
    const oauthError = searchParams.get("error");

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

    if (oauthError) {
        return NextResponse.redirect(
            new URL("/settings?google=cancelled", request.url)
        );
    }

    if (!code) {
        return NextResponse.json(
            { error: "Authorization code missing" },
            { status: 400 }
        );
    }

    try {
        const oauth2Client = createOAuth2Client();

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

        const oauth2 = google.oauth2("v2");

        const { data: googleUser } = await oauth2.userinfo.get({
            auth: oauth2Client,
        });

        if (!googleUser.email) {
            return NextResponse.json(
                { error: "Google account email missing" },
                { status: 400 }
            );
        }

        const { data: existingAccount, error: existingAccountError } =
            await supabase
                .from("connected_accounts")
                .select("id, encrypted_refresh_token")
                .eq("user_id", user.id)
                .eq("provider", "google")
                .maybeSingle();

        if (existingAccountError) {
            console.error("Failed to load existing Google account");
            return NextResponse.json(
                { error: "Failed to save connected Google account" },
                { status: 500 }
            );
        }

        const encryptedRefreshToken = tokens.refresh_token
            ? encryptToken(tokens.refresh_token)
            : existingAccount?.encrypted_refresh_token;

        if (!encryptedRefreshToken) {
            return NextResponse.redirect(
                new URL("/settings?google=missing_refresh_token", request.url)
            );
        }

        const connectedAccount = {
            user_id: user.id,
            provider: "google",
            email: googleUser.email,
            scopes: tokens.scope?.split(" ") ?? SCOPES,
            encrypted_refresh_token: encryptedRefreshToken,
        };
        const { error } = existingAccount
            ? await supabase
                  .from("connected_accounts")
                  .update(connectedAccount)
                  .eq("id", existingAccount.id)
                  .eq("user_id", user.id)
            : await supabase.from("connected_accounts").insert(connectedAccount);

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
        new URL("/settings?google=connected", request.url)
    );
}