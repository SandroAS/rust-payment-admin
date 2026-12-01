import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { ApiError, errorMessage } from '@/api';
import { useAuth } from '@/auth/useAuth';
import type { LoginRedirectState } from '@/auth/RequireAuth';
import { Field } from '@/components/Field';
import { Button } from '@/components/ui';
import { loginSchema, registerSchema } from './authSchemas';
import type { LoginValues, RegisterValues } from './authSchemas';


function AuthShell({ title, children, footer }: { title: string; children: ReactNode; footer: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <p className="mb-6 text-center text-sm font-semibold tracking-tight text-teal-800">rust-payment admin</p>
        <div className="card">
          <h1 className="mb-5 text-xl font-semibold text-slate-900">{title}</h1>
          {children}
        </div>
        <p className="mt-4 text-center text-sm text-slate-600">{footer}</p>
      </div>
    </div>
  );
}

function useRedirectTarget() {
  const location = useLocation();
  const from = (location.state as LoginRedirectState | null)?.from;
  return from && from !== '/login' && from !== '/register' ? from : '/';
}

export function LoginPage() {
  const { token, login } = useAuth();
  const navigate = useNavigate();
  const target = useRedirectTarget();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });

  if (token) return <Navigate to={target} replace />;

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await login(values);
      navigate(target, { replace: true });
    } catch (error) {
      setFormError(
        error instanceof ApiError && error.status === 401 ? 'Invalid email or password.' : errorMessage(error),
      );
    }
  });

  return (
    <AuthShell
      title="Sign in"
      footer={
        <>
          No account yet? <Link className="link" to="/register">Create one</Link>
        </>
      }
    >
      <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        {formError && (
          <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {formError}
          </p>
        )}
        <Field label="Email" error={errors.email?.message}>
          <input className="input" type="email" autoComplete="email" {...register('email')} />
        </Field>
        <Field label="Password" error={errors.password?.message}>
          <input className="input" type="password" autoComplete="current-password" {...register('password')} />
        </Field>
        <Button type="submit" loading={isSubmitting}>
          Sign in
        </Button>
      </form>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { token, register: signUp } = useAuth();
  const navigate = useNavigate();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({ resolver: zodResolver(registerSchema) });

  if (token) return <Navigate to="/" replace />;

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await signUp(values);
      navigate('/', { replace: true });
    } catch (error) {
      setFormError(
        error instanceof ApiError && error.code === 'conflict'
          ? 'An account with this email already exists.'
          : errorMessage(error),
      );
    }
  });

  return (
    <AuthShell
      title="Create your merchant account"
      footer={
        <>
          Already registered? <Link className="link" to="/login">Sign in</Link>
        </>
      }
    >
      <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        {formError && (
          <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {formError}
          </p>
        )}
        <Field label="Name" error={errors.name?.message}>
          <input className="input" autoComplete="name" {...register('name')} />
        </Field>
        <Field label="Email" error={errors.email?.message}>
          <input className="input" type="email" autoComplete="email" {...register('email')} />
        </Field>
        <Field label="Password" error={errors.password?.message} hint="At least 8 characters">
          <input className="input" type="password" autoComplete="new-password" {...register('password')} />
        </Field>
        <Button type="submit" loading={isSubmitting}>
          Create account
        </Button>
      </form>
    </AuthShell>
  );
}
