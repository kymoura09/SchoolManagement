import { useCallback, useEffect, useState } from 'react';

type Theme = 'light' | 'dark';

const KEY = 'sims-theme';

function initialTheme(): Theme {
    if (typeof document === 'undefined') return 'light';
    if (document.documentElement.classList.contains('dark')) return 'dark';
    return 'light';
}

export function useTheme() {
    const [theme, setThemeState] = useState<Theme>(initialTheme);

    const setTheme = useCallback((next: Theme) => {
        setThemeState(next);
        try {
            localStorage.setItem(KEY, next);
        } catch {
            /* ignore */
        }
        const root = document.documentElement;
        if (next === 'dark') root.classList.add('dark');
        else root.classList.remove('dark');
    }, []);

    const toggle = useCallback(() => setTheme(theme === 'dark' ? 'light' : 'dark'), [theme, setTheme]);

    useEffect(() => {
        const onStorage = (e: StorageEvent) => {
            if (e.key === KEY && e.newValue) setTheme(e.newValue as Theme);
        };
        window.addEventListener('storage', onStorage);
        return () => window.removeEventListener('storage', onStorage);
    }, [setTheme]);

    return { theme, setTheme, toggle, isDark: theme === 'dark' };
}
