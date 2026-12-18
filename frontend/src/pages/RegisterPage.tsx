import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Loader2, UserPlus } from 'lucide-react';
import { getApiErrorMessage, register as registerAccount } from '../features/auth/api';
import { useAuthStore } from '../stores/useAuthStore';

const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Họ tên phải có ít nhất 2 ký tự')
      .max(150, 'Họ tên tối đa 150 ký tự'),
    email: z.string().trim().email('Email không đúng định dạng'),
    phone: z
      .string()
      .trim()
      .max(20, 'Số điện thoại tối đa 20 ký tự')
      .optional(),
    password: z
      .string()
      .min(6, 'Mật khẩu phải có ít nhất 6 ký tự')
      .max(72, 'Mật khẩu tối đa 72 ký tự'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Mật khẩu xác nhận không khớp',
    path: ['confirmPassword'],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    try {
      const result = await registerAccount({
        fullName: values.fullName,
        email: values.email,
        phone: values.phone || undefined,
        password: values.password,
      });
      setAuth({
        user: result.user,
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      });
      toast.success('Đăng ký tài khoản thành công');
      navigate('/account', { replace: true });
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Đăng ký thất bại'));
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 sm:p-8 shadow-xl">
        <div className="mb-6 space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Tạo tài khoản
          </h1>
          <p className="text-sm text-slate-400">
            Tham gia GearForge để nhận ưu đãi và theo dõi đơn hàng dễ dàng.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label
              htmlFor="register-fullName"
              className="block text-sm font-medium text-slate-200"
            >
              Họ và tên
            </label>
            <input
              id="register-fullName"
              type="text"
              autoComplete="name"
              placeholder="Nguyễn Văn A"
              {...register('fullName')}
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
            />
            {errors.fullName && (
              <p className="text-xs text-rose-400">{errors.fullName.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="register-email"
              className="block text-sm font-medium text-slate-200"
            >
              Email
            </label>
            <input
              id="register-email"
              type="email"
              autoComplete="email"
              placeholder="ban@example.com"
              {...register('email')}
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
            />
            {errors.email && (
              <p className="text-xs text-rose-400">{errors.email.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="register-phone"
              className="block text-sm font-medium text-slate-200"
            >
              Số điện thoại <span className="text-slate-500">(không bắt buộc)</span>
            </label>
            <input
              id="register-phone"
              type="tel"
              autoComplete="tel"
              placeholder="0901234567"
              {...register('phone')}
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
            />
            {errors.phone && (
              <p className="text-xs text-rose-400">{errors.phone.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="register-password"
              className="block text-sm font-medium text-slate-200"
            >
              Mật khẩu
            </label>
            <input
              id="register-password"
              type="password"
              autoComplete="new-password"
              placeholder="Ít nhất 6 ký tự"
              {...register('password')}
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
            />
            {errors.password && (
              <p className="text-xs text-rose-400">{errors.password.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="register-confirmPassword"
              className="block text-sm font-medium text-slate-200"
            >
              Xác nhận mật khẩu
            </label>
            <input
              id="register-confirmPassword"
              type="password"
              autoComplete="new-password"
              placeholder="Nhập lại mật khẩu"
              {...register('confirmPassword')}
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
            />
            {errors.confirmPassword && (
              <p className="text-xs text-rose-400">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60 transition-colors"
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <UserPlus className="h-4 w-4" />
            )}
            <span>{isSubmitting ? 'Đang tạo tài khoản...' : 'Đăng ký'}</span>
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-400">
          Đã có tài khoản?{' '}
          <Link
            to="/login"
            className="font-medium text-cyan-400 hover:text-cyan-300"
          >
            Đăng nhập
          </Link>
        </p>
      </div>
    </div>
  );
}
