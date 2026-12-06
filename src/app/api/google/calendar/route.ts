import { NextResponse } from "next/server";
import { GoogleAccountNotConnectedError } from "@/lib/google";
import { getAuthenticatedUser } from "@/lib/auth";
import {
    createCalendarEvent,
    deleteCalendarEvent,
    getCalendarEvents,
} from "@/lib/calendar";

function googleErrorResponse(error: unknown, message: string) {
    if (error instanceof GoogleAccountNotConnectedError) {
        return NextResponse.json({ error: error.message }, { status: 409 });
    }

    console.error(message, error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: message }, { status: 502 });
}

export async function GET(request: Request) {
    const auth = await getAuthenticatedUser();
    if (!auth) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const start = searchParams.get("start");
    const end = searchParams.get("end");
    if (
        !start ||
        !end ||
        !Number.isFinite(Date.parse(start)) ||
        !Number.isFinite(Date.parse(end)) ||
        Date.parse(end) <= Date.parse(start)
    ) {
        return NextResponse.json(
            { error: "A valid start and end date range is required" },
            { status: 400 }
        );
    }

    try {
        const result = await getCalendarEvents(auth.supabase, auth.user.id, start, end);
        return NextResponse.json(result);
    } catch (error) {
        return googleErrorResponse(error, "Unable to load Google Calendar events.");
    }
}

export async function POST(request: Request) {
    const auth = await getAuthenticatedUser();
    if (!auth) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let body: {
        title?: unknown;
        start?: unknown;
        end?: unknown;
        timeZone?: unknown;
    };
    try {
        body = await request.json();
    } catch {
        return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }

    const title = typeof body.title === "string" ? body.title.trim() : "";
    if (
        !title ||
        title.length > 200 ||
        typeof body.start !== "string" ||
        typeof body.end !== "string" ||
        !Number.isFinite(Date.parse(body.start)) ||
        !Number.isFinite(Date.parse(body.end)) ||
        Date.parse(body.end) <= Date.parse(body.start) ||
        typeof body.timeZone !== "string" ||
        !body.timeZone ||
        body.timeZone.length > 100
    ) {
        return NextResponse.json({ error: "Invalid calendar event details" }, { status: 400 });
    }

    try {
        const event = await createCalendarEvent(auth.supabase, auth.user.id, {
            title,
            start: body.start,
            end: body.end,
            timeZone: body.timeZone,
        });
        return NextResponse.json({ event }, { status: 201 });
    } catch (error) {
        return googleErrorResponse(error, "Unable to create the Google Calendar event.");
    }
}

export async function DELETE(request: Request) {
    const auth = await getAuthenticatedUser();
    if (!auth) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const eventId = new URL(request.url).searchParams.get("eventId");
    if (!eventId || eventId.length > 1024) {
        return NextResponse.json({ error: "A valid eventId is required" }, { status: 400 });
    }

    try {
        await deleteCalendarEvent(auth.supabase, auth.user.id, eventId);
        return NextResponse.json({ success: true });
    } catch (error) {
        return googleErrorResponse(error, "Unable to delete the Google Calendar event.");
    }
}
