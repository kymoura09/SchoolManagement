/**
 * Client-side auth request helpers for the Inertia SPA.
 * The authoritative session is the HttpOnly `sims_session` cookie issued and
 * validated by the Go backend (including tokenVersion checks). Nothing here
 * stores a bearer token or talks to an external tunnel.
 */
export interface SessionUser {
    id: number;
    name: string;
    email: string;
    role: string;
    roleLabel: string;
    unitId: number | null;
    mustChangePassword: boolean;
}

/** Redirect to the forced password rotation page. */
export function redirectToChangePassword(): void {
    if (typeof window !== 'undefined') {
        window.location.href = '/ganti-password';
    }
}

/** Build the login URL for a given email (no return_to, no external host). */
export function loginPath(): string {
    return '/login';
}

/** True when the session user must rotate a temporary password. */
export function mustChangePassword(user: SessionUser | null | undefined): boolean {
    return Boolean(user?.mustChangePassword);
}
