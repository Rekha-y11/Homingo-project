import { NextRequest, NextResponse } from "next/server";
import { gemini, GEMINI_MODEL } from "@/lib/gemini";

export async function POST(req: NextRequest) {
    try {
        const { message } = await req.json();

        if (!message) {
            return NextResponse.json(
                { error: "Message is required" },
                { status: 400 }
            );
        }

        const response = await gemini.models.generateContent({
            model: GEMINI_MODEL,

            contents: message,

            config: {
                systemInstruction: `
            You are an intelligent personal AI assistant.

            You help users with:
            - Managing emails
            - Managing calendar events
            - Managing tasks
            - Organizing daily activities
            - Productivity and scheduling

            Be helpful, concise and professional.

            Never claim to have performed an action
            unless it was actually executed.
        `,
            },
        });

        return NextResponse.json({
            success: true,
            response: response.text,
        });

    } catch (error) {
        console.error("Gemini Error:", error);

        return NextResponse.json(
            { error: "Something went wrong" },
            { status: 500 }
        );
    }
}