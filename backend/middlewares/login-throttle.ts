const windowMs = 15 * 60 * 1000;
const maxAttemptsPerIp = 30;
const maxAttemptsPerEmail = 10;
const maxTrackedKeys = 10_000;
const attempts = new Map<string, number>();
let windowEndsAt = 0;

export function loginRetryAfter(ip: string, email: string) {
    const now = Date.now();
    if (now >= windowEndsAt) {
        attempts.clear();
        windowEndsAt = now + windowMs;
    }

    const ipKey = `ip:${ip}`;
    const emailKey = `email:${email}`;
    const ipAttempts = attempts.get(ipKey) ?? 0;
    const emailAttempts = attempts.get(emailKey) ?? 0;
    const newKeys = Number(ipAttempts === 0) + Number(emailAttempts === 0);

    if (
        ipAttempts >= maxAttemptsPerIp
        || emailAttempts >= maxAttemptsPerEmail
        || attempts.size + newKeys > maxTrackedKeys
    ) {
        return Math.ceil((windowEndsAt - now) / 1000);
    }

    attempts.set(ipKey, ipAttempts + 1);
    attempts.set(emailKey, emailAttempts + 1);
    return 0;
}
