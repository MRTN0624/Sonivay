// Contrato compartido por navegador y servidor (sin dependencias del entorno).
export const LIMITS = Object.freeze({ username: 40, content: 2000 });
export const TYPES = Object.freeze({ IDENTITY: 'identity', MESSAGE: 'message', ERROR: 'error' });
export function decode(raw) {
    try {
        const value = JSON.parse(raw);
        return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
    } catch { return null; }
}
export function validateMessage(data) {
    if (!data || data.type !== TYPES.MESSAGE || typeof data.username !== 'string' || typeof data.content !== 'string') return null;
    const username = data.username.trim();
    const content = data.content.trim();
    if (!username || !content || username.length > LIMITS.username || content.length > LIMITS.content) return null;
    return { username, content };
}
