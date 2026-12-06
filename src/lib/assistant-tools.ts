export const assistantTools = [
    {
        name: "get_unread_emails",

        description: "Get the user's unread Gmail messages.",

        parametersJsonSchema: {
            type: "object",
            properties: {
                limit: {
                    type: "number",
                    description: "Maximum number of emails"
                }
            },
            required: ["limit"]
        }
    },

    {
        name: "search_emails",

        description: "Search emails using a search query.",

        parametersJsonSchema: {
            type: "object",
            properties: {
                query: {
                    type: "string",
                    description: "Gmail search query"
                }
            },
            required: ["query"]
        }
    },

    {
        name: "get_calendar_events",

        description: "Get calendar events within a date range.",

        parametersJsonSchema: {
            type: "object",
            properties: {
                startDate: {
                    type: "string"
                },
                endDate: {
                    type: "string"
                }
            },
            required: ["startDate", "endDate"]
        }
    },

    {
        name: "create_task",

        description: "Create a new task for the user.",

        parametersJsonSchema: {
            type: "object",
            properties: {
                title: {
                    type: "string"
                },
                description: {
                    type: "string"
                },
                dueDate: {
                    type: "string"
                }
            },
            required: ["title"]
        }
    }
];