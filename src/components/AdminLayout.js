import React, { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import clsx from 'clsx';
import { fetchCurrentUser } from '../api/users';

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Overview', to: '/admin/dashboard' },
  { key: 'users', label: 'Users', to: '/admin/users' },
  { key: 'groups', label: 'Groups', to: '/admin/groups' },
  { key: 'investments', label: 'Investments', to: '/admin/investments' },
  { key: 'compliance', label: 'Compliance', to: '/admin/compliance' },
];

const AdminLayout = ({ active, children }) => {
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    const loadUser = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetchCurrentUser();
        if (!mounted) return;
        setUser(response);
      } catch (err) {
        if (!mounted) return;
        setError(err.message || 'Unable to load account details.');
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    loadUser();
    return () => {
      mounted = false;
    };
  }, []);

  const isAuthorised = useMemo(() => {
    if (!user) return false;
    return user.role === 'admin' || user.is_staff || user.is_superuser;
  }, [user]);

  const initials = useMemo(() => {
    if (!user) return 'AD';
    return (user.full_name || user.email || 'AD')
      .split(' ')
      .map((part) => part.charAt(0).toUpperCase())
      .slice(0, 2)
      .join('');
  }, [user]);

  if (!loading && !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-porcelain text-slate-600">
        <div className="max-w-md rounded-3xl bg-white p-8 text-center shadow-card">
          <p className="text-base font-semibold text-rose-600">Unable to load admin session</p>
          <p className="mt-2 text-sm text-slate-500">{error || 'Please sign in again to access the admin console.'}</p>
          <Link
            to="/auth"
            className="mt-4 inline-flex items-center justify-center rounded-pill bg-primary px-5 py-2 text-sm font-semibold text-white transition duration-150 ease-in-out hover:bg-primary/90"
          >
            Go to login
          </Link>
        </div>
      </div>
    );
  }

  if (!loading && user && !isAuthorised) {
    return <Navigate to="/dashboard" state={{ from: location }} replace />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-porcelain text-slate-900">
      <header className="border-b border-white/40 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-5 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3">
            <img
              src="/urban_evolution_group_logo.png"
              alt="Urban Evolution Group"
              className="h-11 w-11 rounded-2xl object-contain shadow-card"
            />
            <div>
              <p className="text-base font-semibold text-slate-900">Urban Evolution Group</p>
              <p className="text-xs text-slate-500">Turaneza App</p>
            </div>
          </Link>

          <nav className="hidden items-center gap-3 lg:flex">
            {NAV_ITEMS.map((item) => {
              const isActive = active === item.key;
              return (
                <Link
                  key={item.key}
                  to={item.to}
                    className={clsx(
                      'rounded-pill px-4 py-2 text-sm font-bold transition duration-150 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-white',
                      isActive ? 'bg-primary/10 text-primary shadow-sm' : 'text-slate-600 hover:bg-primary/10 hover:text-primary',
                    )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 rounded-2xl bg-white px-4 py-2 shadow-card">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
              {loading ? <span className="h-4 w-4 animate-pulse rounded-full bg-primary/70" /> : initials}
            </div>
            <div className="min-w-[140px]">
              {loading ? (
                <div className="space-y-1">
                  <div className="h-3 w-24 animate-pulse rounded-full bg-slate-200" />
                  <div className="h-2 w-16 animate-pulse rounded-full bg-slate-200" />
                </div>
              ) : (
                <>
                  <p className="text-sm font-semibold text-slate-900">{user?.full_name || user?.email}</p>
                  <p className="text-xs text-slate-500">Administrator</p>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
};

export default AdminLayout;
