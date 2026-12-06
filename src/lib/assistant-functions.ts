export async function getUnreadEmails(
    userId: string,
    limit: number
) {
    // 1. Get user's Google OAuth tokens from Supabase.
    // 2. Refresh access token if necessary.
    // 3. Call Gmail API.
    // 4. Retrieve unread emails.
    // 5. Return email data.

    return {
        emails: []
    };
}

export async function getCalendarEvents(
    userId: string,
    startDate: string,
    endDate: string
) {
    // 1. Get user's Google OAuth tokens.
    // 2. Call Google Calendar API.
    // 3. Retrieve events.
    // 4. Return events.

    return {
        events: []
    };
}