import "server-only";

import { getCalendarEvents as fetchCalendarEvents } from "@/lib/calendar";
import { getUnreadEmails as fetchUnreadEmails } from "@/lib/gmail";
import { createClient } from "@/lib/supabase/server";

async function getCurrentUserId(expectedUserId: string) {
    const supabase = await createClient();
    const {
        data: { user },
        error,
    } = await supabase.auth.getUser();

    if (error || !user || user.id !== expectedUserId) {
        throw new Error("Unauthorized");
    }

    return { supabase, userId: user.id };
}

export async function getUnreadEmails(userId: string, limit = 20) {
    const { supabase, userId: authenticatedUserId } = await getCurrentUserId(userId);
    return fetchUnreadEmails(supabase, authenticatedUserId, limit);
}

export async function getCalendarEvents(
    userId: string,
    startDate: string,
    endDate: string
) {
    const { supabase, userId: authenticatedUserId } = await getCurrentUserId(userId);
    return fetchCalendarEvents(supabase, authenticatedUserId, startDate, endDate);
}