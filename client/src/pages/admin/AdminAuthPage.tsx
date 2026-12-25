import { Lock, Sparkles } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/context/AuthContext';
import { apiRequest, ApiError } from '@/lib/api';
import type { AdminUser } from '@/types/form';

export function AdminAuthPage() {
  const { admin, loading, setAdmin } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 text-stone-500 text-sm">
        Loading...
      </div>
    );
  }

  if (admin) {
    return <Navigate to="/admin" replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const endpoint =
        mode === 'login' ? '/api/admin/auth/login' : '/api/admin/auth/register';
      const body =
        mode === 'login' ? { email, password } : { name, email, password };

      const res = await apiRequest<{ admin: AdminUser }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      setAdmin(res.admin);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-stone-100 via-rose-50/40 to-stone-100 p-4">
      <Card className="w-full max-w-md p-8">
        <div className="flex items-center gap-2.5 mb-6">
          <div className="h-10 w-10 rounded-xl bg-stone-900 text-white flex items-center justify-center">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-stone-900">SealedLink</h1>
            <p className="text-xs text-stone-500">Private Interactive Forms</p>
          </div>
        </div>

        <h2 className="text-lg font-medium text-stone-900 mb-1">
          {mode === 'login' ? 'Sign in to your dashboard' : 'Create your creator account'}
        </h2>
        <p className="text-sm text-stone-500 mb-6">
          {mode === 'login'
            ? 'Manage your private forms and view submitted responses.'
            : 'Build private one-time forms with custom moods and branching.'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1.5">
                Your Name
              </label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex"
                required
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1.5">
              Email
            </label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@gmail.com"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1.5">
              Password
            </label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              minLength={8}
              required
            />
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
              {error}
            </div>
          )}

          <Button type="submit" className="w-full" disabled={submitting}>
            <Lock className="h-4 w-4" />
            {submitting
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
          </Button>
        </form>

        <div className="mt-6 text-center text-xs text-stone-500">
          {mode === 'login' ? (
            <>
              Don&apos;t have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className="font-medium text-stone-900 underline underline-offset-2 cursor-pointer"
              >
                Create one
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className="font-medium text-stone-900 underline underline-offset-2 cursor-pointer"
              >
                Sign in
              </button>
            </>
          )}
        </div>
      </Card>
    </div>
  );
}
