/**
 * Extracts and parses a JSON block from a fenced code block.
 *
 * Example: given label "json_cv", it will match:
 *   ```json_cv
 *   { ... }
 *   ```
 * and return the parsed object, or null on failure.
 */
export function parseJsonBlock<T = unknown>(text: string, label: string): T | null {
    const regex = new RegExp(`\`\`\`${label}\\n([\\s\\S]*?)\\n\`\`\``);
    const match = text.match(regex);
    if (match) {
        try {
            return JSON.parse(match[1]) as T;
        } catch (e) {
            console.error(`Failed to parse ${label} JSON`, e);
        }
    } else {
        console.debug("\`\`\`" + label + "\`\`\` could not yet found.");
    }
    return null;
}
