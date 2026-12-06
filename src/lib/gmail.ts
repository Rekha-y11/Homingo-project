import { google } from "googleapis";
import { oauth2Client } from "./google";

export async function getGmailClient(
    accessToken: string,
    refreshToken: string
) {
    oauth2Client.setCredentials({
        access_token: accessToken,
        refresh_token: refreshToken,
    });

    return google.gmail({
        version: "v1",
        auth: oauth2Client,
    });
}