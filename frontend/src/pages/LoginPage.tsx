import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UtensilsCrossed, KeyRound, Lock, User, ArrowLeft, Delete } from 'lucide-react';
import { api, getApiErrorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { AuthUser } from '../types';

export function LoginPage() {
  const [mode, setMode] = useState<'password' | 'pin'>('password');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);

  const { setAuthUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const redirectByRole = (role: AuthUser['role']) => {
    if (role === 'MANAGER') navigate('/manager');
    else if (role === 'CHEF') navigate('/chef');
    else navigate('/waiter');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res =
        mode === 'password'
          ? await api.post<AuthUser>('/api/auth/login', { username, password })
          : await api.post<AuthUser>('/api/auth/pin-login', { username, pin });
      setAuthUser(res.data);
      showToast(`Welcome back, ${res.data.fullName}`, 'success');
      redirectByRole(res.data.role);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Login failed'), 'error');
    } finally {
      setLoading(false);
    }
  };

  const appendPinDigit = (digit: string) => {
    if (pin.length < 8) setPin((p) => p + digit);
  };

  return (
    <div className="min-h-screen bg-sand flex flex-col justify-center items-center px-4 py-10">
      <div className="w-full max-w-md">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm text-stone-600 hover:text-cardamom mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Link>

        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-11 h-11 rounded-xl bg-cardamom text-saffron flex items-center justify-center">
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-serif text-2xl font-bold text-cardamom">Staff Sign In</h1>
              <p className="text-xs text-stone-500">Manager, Chef &amp; Waiter Access</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-stone-100 mb-6">
            <button
              type="button"
              onClick={() => setMode('password')}
              className={`py-2 rounded-lg text-sm font-semibold transition flex items-center justify-center gap-1.5 ${
                mode === 'password' ? 'bg-white text-cardamom shadow-sm' : 'text-stone-500'
              }`}
            >
              <Lock className="w-4 h-4" />
              Password
            </button>
            <button
              type="button"
              onClick={() => setMode('pin')}
              className={`py-2 rounded-lg text-sm font-semibold transition flex items-center justify-center gap-1.5 ${
                mode === 'pin' ? 'bg-white text-cardamom shadow-sm' : 'text-stone-500'
              }`}
            >
              <KeyRound className="w-4 h-4" />
              Waiter PIN
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1.5">Username</label>
              <div className="relative">
                <User className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={mode === 'pin' ? 'Waiter username' : 'manager / chef / waiter'}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-saffron/40 focus:border-saffron text-sm"
                />
              </div>
            </div>

            {mode === 'password' ? (
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-saffron/40 focus:border-saffron text-sm"
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                  Staff PIN (4–8 digits)
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  required
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
                  placeholder="••••"
                  className="w-full text-center tracking-[0.5em] font-mono text-lg py-2.5 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-saffron/40 focus:border-saffron mb-3"
                />
                <div className="grid grid-cols-3 gap-2">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'DEL'].map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        if (key === 'C') setPin('');
                        else if (key === 'DEL') setPin((p) => p.slice(0, -1));
                        else appendPinDigit(key);
                      }}
                      className="h-11 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 font-semibold text-sm flex items-center justify-center"
                    >
                      {key === 'DEL' ? <Delete className="w-4 h-4" /> : key}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-saffron hover:bg-orange-700 text-white font-semibold text-sm transition disabled:opacity-60"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
