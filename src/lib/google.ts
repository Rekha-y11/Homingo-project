import "server-only";

import { google } from "googleapis";
import type { SupabaseClient } from "@supabase/supabase-js";
import { decryptToken, encryptToken } from "@/lib/token-encryption";

export function createOAuth2Client() {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const redirectUri = process.env.GOOGLE_REDIRECT_URI;

    if (!clientId || !clientSecret || !redirectUri) {
        throw new Error("Google OAuth is not configured");
    }

    return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

export const SCOPES = [
    "https://www.googleapis.com/auth/userinfo.email",
    "https://www.googleapis.com/auth/gmail.modify",
    "https://www.googleapis.com/auth/calendar.events",
];

export class GoogleAccountNotConnectedError extends Error {
    constructor(message = "Connect or reconnect your Google account in settings.") {
        super(message);
        this.name = "GoogleAccountNotConnectedError";
    }
}

export async function getAuthorizedGoogleClient(
    supabase: SupabaseClient,
    userId: string
) {
    const { data: account, error } = await supabase
        .from("connected_accounts")
        .select("id, encrypted_refresh_token")
        .eq("user_id", userId)
        .eq("provider", "google")
        .maybeSingle();

    if (error) {
        throw new Error("Unable to load the connected Google account");
    }

    if (!account?.encrypted_refresh_token) {
        throw new GoogleAccountNotConnectedError("Connect your Google account in settings.");
    }

    const refreshToken = decryptToken(account.encrypted_refresh_token);
    const client = createOAuth2Client();
    client.setCredentials({ refresh_token: refreshToken });

    const { credentials } = await client.refreshAccessToken();
    if (!credentials.access_token) {
        throw new GoogleAccountNotConnectedError();
    }

    const updatedRefreshToken = credentials.refresh_token;
    if (updatedRefreshToken && updatedRefreshToken !== refreshToken) {
        const { error: updateError } = await supabase
            .from("connected_accounts")
            .update({
                encrypted_refresh_token: encryptToken(updatedRefreshToken),
            })
            .eq("id", account.id)
            .eq("user_id", userId);

        if (updateError) {
            throw new Error("Unable to save refreshed Google credentials");
        }
    }

    client.setCredentials({
        ...credentials,
        refresh_token: updatedRefreshToken ?? refreshToken,
    });
    return client;
}