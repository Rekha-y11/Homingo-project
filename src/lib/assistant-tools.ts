import type { FunctionDeclaration } from "@google/genai";

export const assistantTools: FunctionDeclaration[] = [
    {
        name: "get_unread_emails",
        description: "Get a small list of the user's unread Gmail messages when they ask about unread mail.",
        parametersJsonSchema: {
            type: "object",
            properties: {
                limit: {
                    type: "integer",
                    description: "Maximum number of unread messages to retrieve, from 1 to 10",
                },
            },
            required: ["limit"],
            additionalProperties: false,
        },
    },
    {
        name: "search_emails",
        description: "Search the user's Gmail when they ask to find specific messages.",
        parametersJsonSchema: {
            type: "object",
            properties: {
                query: {
                    type: "string",
                    description: "A Gmail search query",
                },
            },
            required: ["query"],
            additionalProperties: false,
        },
    },
    {
        name: "get_calendar_events",
        description: "Get Google Calendar events for a date range when the user asks about their schedule.",
        parametersJsonSchema: {
            type: "object",
            properties: {
                startDate: {
                    type: "string",
                    description: "Start of the range as an ISO 8601 date-time",
                },
                endDate: {
                    type: "string",
                    description: "End of the range as an ISO 8601 date-time",
                },
            },
            required: ["startDate", "endDate"],
            additionalProperties: false,
        },
    },
    {
        name: "create_task",
        description: "Create a task approval request. The task is not created until the user approves the request.",
        parametersJsonSchema: {
            type: "object",
            properties: {
                title: {
                    type: "string",
                    description: "A concise task title",
                },
                description: {
                    type: "string",
                    description: "Optional task details",
                },
                priority: {
                    type: "string",
                    enum: ["low", "medium", "high"],
                    description: "Task priority; use medium when not specified",
                },
                dueDate: {
                    type: "string",
                    description: "Optional ISO 8601 due date-time with timezone",
                },
            },
            required: ["title"],
            additionalProperties: false,
        },
    },
];
