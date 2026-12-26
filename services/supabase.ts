import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL || '';
const key = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

function validPublicConfig(url: string, key: string) {
    try {
        const target = new URL(url);
        const local = ['localhost', '127.0.0.1', '[::1]'].includes(target.hostname);
        if (target.protocol !== 'https:' && !(local && target.protocol === 'http:')) return false;
        if (target.username || target.password) return false;
        if (key.startsWith('sb_publishable_')) return true;
        const parts = key.split('.');
        if (parts.length !== 3) return false;
        const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
        return payload.role === 'anon';
    } catch {
        return false;
    }
}

// Missing or invalid config cannot silently send requests to a placeholder host.
const configured = validPublicConfig(url, key);

export const supabase = configured
    ? createClient(url, key)
    : createClient('https://invalid.invalid', 'unconfigured', {
        global: { fetch: async () => { throw new Error('Configure a Supabase public URL and anon/publishable key.'); } },
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
    });
