'use client';

import { signIn } from 'next-auth/react';
import { useEffect, useState } from 'react';
import Image from "next/image";
import { btnPrimary, inputBase, inputError, label } from '@/lib/ui';
import { cn } from '@/lib/utils';

export default function SignIn() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // NextAuth sends people back here with ?error=… when credentials are wrong.
    useEffect(() => {
        const err = new URLSearchParams(window.location.search).get('error');
        if (err) setError(err === 'CredentialsSignin' ? 'Correo o contraseña incorrectos.' : 'No se pudo iniciar sesión. Intenta de nuevo.');
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (loading) return;
        setLoading(true);
        setError('');
        await signIn('credentials', { email, password, callbackUrl: '/admin' });
    };

    return (
        <main className="flex min-h-screen flex-col items-center justify-center bg-[#f5f5f7] px-4 py-12">
            <Image
                src="/logos/logo_dorado.png"
                alt="El Postre"
                className="mb-8 h-16 w-auto"
                width={320}
                height={160}
                sizes="128px"
                priority
            />
            <div className="w-full max-w-sm rounded-2xl bg-white p-7 shadow-[0_1px_3px_rgba(0,0,0,0.04),0_12px_32px_rgba(0,0,0,0.06)]">
                <h1 className="font-poppins text-xl font-bold tracking-[-0.04em] text-gray-900">Panel de administrador</h1>
                <p className="mt-1 text-sm text-gray-500">Inicia sesión para ver pedidos y productos.</p>

                <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate={false}>
                    <div>
                        <label htmlFor="email" className={label}>Correo</label>
                        <input
                            type="email"
                            id="email"
                            autoComplete="username"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            aria-invalid={!!error}
                            className={cn(inputBase, error && inputError)}
                            required
                        />
                    </div>
                    <div>
                        <label htmlFor="password" className={label}>Contraseña</label>
                        <input
                            type="password"
                            id="password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            aria-invalid={!!error}
                            className={cn(inputBase, error && inputError)}
                            required
                        />
                    </div>

                    {error && (
                        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2.5 text-sm text-red-700">{error}</p>
                    )}

                    <button type="submit" disabled={loading} aria-busy={loading} className={cn(btnPrimary, 'w-full disabled:opacity-80')}>
                        {loading ? (
                            <>
                                <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                                Entrando…
                            </>
                        ) : 'Entrar'}
                    </button>
                </form>
            </div>
        </main>
    );
}
