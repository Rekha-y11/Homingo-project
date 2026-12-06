import "server-only";

import { google } from "googleapis";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getAuthorizedGoogleClient } from "./google";

export type CalendarEvent = {
    id: string;
    title: string;
    start: string;
    end: string;
    allDay: boolean;
    location: string;
};

export async function getCalendarClient(
    supabase: SupabaseClient,
    userId: string
) {
    const auth = await getAuthorizedGoogleClient(supabase, userId);
    return google.calendar({ version: "v3", auth });
}

function normalizeEvent(event: {
    id?: string | null;
    summary?: string | null;
    start?: { dateTime?: string | null; date?: string | null } | null;
    end?: { dateTime?: string | null; date?: string | null } | null;
    location?: string | null;
    hangoutLink?: string | null;
}): CalendarEvent | null {
    const start = event.start?.dateTime ?? event.start?.date;
    const end = event.end?.dateTime ?? event.end?.date;

    if (!event.id || !start || !end) return null;

    return {
        id: event.id,
        title: event.summary || "(untitled event)",
        start,
        end,
        allDay: Boolean(event.start?.date),
        location: event.location || event.hangoutLink || "Google Calendar",
    };
}

export async function getCalendarEvents(
    supabase: SupabaseClient,
    userId: string,
    startDate: string,
    endDate: string
): Promise<{ events: CalendarEvent[] }> {
    const calendar = await getCalendarClient(supabase, userId);
    const { data } = await calendar.events.list({
        calendarId: "primary",
        timeMin: startDate,
        timeMax: endDate,
        singleEvents: true,
        orderBy: "startTime",
        maxResults: 250,
    });

    return {
        events: (data.items ?? [])
            .map(event => normalizeEvent(event))
            .filter((event): event is CalendarEvent => event !== null),
    };
}

export async function createCalendarEvent(
    supabase: SupabaseClient,
    userId: string,
    event: {
        title: string;
        start: string;
        end: string;
        timeZone: string;
    }
): Promise<CalendarEvent> {
    const calendar = await getCalendarClient(supabase, userId);
    const { data } = await calendar.events.insert({
        calendarId: "primary",
        requestBody: {
            summary: event.title,
            start: { dateTime: event.start, timeZone: event.timeZone },
            end: { dateTime: event.end, timeZone: event.timeZone },
        },
    });
    const createdEvent = normalizeEvent(data);

    if (!createdEvent) {
        throw new Error("Google Calendar returned an incomplete event");
    }

    return createdEvent;
}

export async function deleteCalendarEvent(
    supabase: SupabaseClient,
    userId: string,
    eventId: string
) {
    const calendar = await getCalendarClient(supabase, userId);
    await calendar.events.delete({ calendarId: "primary", eventId });
}
