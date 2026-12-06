export function parseDueAt(value: unknown): string | null | undefined {
    if (value === null || value === "") return null;
    if (typeof value !== "string" || !Number.isFinite(Date.parse(value))) {
        return undefined;
    }
    return new Date(value).toISOString();
}
