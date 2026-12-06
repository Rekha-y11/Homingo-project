import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";

const ALGORITHM = "aes-256-gcm";

function getEncryptionKey(): Buffer {
    const configuredKey = process.env.TOKEN_ENCRYPTION_KEY;

    if (!configuredKey) {
        throw new Error(
            "TOKEN_ENCRYPTION_KEY is not configured"
        );
    }

    return createHash("sha256")
        .update(configuredKey, "utf8")
        .digest();
}

export function encryptToken(value: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv(ALGORITHM, getEncryptionKey(), iv);
    const encrypted = Buffer.concat([
        cipher.update(value, "utf8"),
        cipher.final(),
    ]);

    return [
        iv.toString("base64"),
        cipher.getAuthTag().toString("base64"),
        encrypted.toString("base64"),
    ].join(":");
}

export function decryptToken(value: string): string {
    const [ivPart, authTagPart, encryptedPart, ...extra] = value.split(":");

    if (!ivPart || !authTagPart || !encryptedPart || extra.length > 0) {
        throw new Error("Invalid encrypted token format");
    }

    const decipher = createDecipheriv(
        ALGORITHM,
        getEncryptionKey(),
        Buffer.from(ivPart, "base64")
    );
    decipher.setAuthTag(Buffer.from(authTagPart, "base64"));

    return Buffer.concat([
        decipher.update(Buffer.from(encryptedPart, "base64")),
        decipher.final(),
    ]).toString("utf8");
}
