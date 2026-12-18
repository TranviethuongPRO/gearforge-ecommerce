import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  CheckCircle2,
  Loader2,
  MapPin,
  Plus,
  Save,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import {
  createAddress,
  deleteAddress,
  getAddresses,
  getApiErrorMessage,
  getMe,
  updateAddress,
  updateProfile,
  type Address,
} from '../features/auth/api';
import { useAuthStore } from '../stores/useAuthStore';

const profileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, 'Họ tên không được để trống')
    .max(150, 'Họ tên tối đa 150 ký tự'),
  phone: z
    .string()
    .trim()
    .max(20, 'Số điện thoại tối đa 20 ký tự')
    .optional(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

const addressSchema = z.object({
  recipientName: z
    .string()
    .trim()
    .min(1, 'Tên người nhận không được để trống')
    .max(150),
  phone: z
    .string()
    .trim()
    .min(1, 'Số điện thoại không được để trống')
    .max(20),
  province: z
    .string()
    .trim()
    .min(1, 'Tỉnh/Thành phố không được để trống')
    .max(100),
  district: z
    .string()
    .trim()
    .min(1, 'Quận/Huyện không được để trống')
    .max(100),
  ward: z.string().trim().min(1, 'Phường/Xã không được để trống').max(100),
  streetAddress: z
    .string()
    .trim()
    .min(1, 'Địa chỉ cụ thể không được để trống')
    .max(255),
  isDefault: z.boolean(),
});

type AddressFormValues = z.infer<typeof addressSchema>;

type AccountTab = 'profile' | 'addresses';

export function AccountPage() {
  const [activeTab, setActiveTab] = useState<AccountTab>('profile');
  const [showAddForm, setShowAddForm] = useState(false);

  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);

  const profileQuery = useQuery({
    queryKey: ['me'],
    queryFn: getMe,
  });

  const addressesQuery = useQuery({
    queryKey: ['addresses'],
    queryFn: getAddresses,
    enabled: activeTab === 'addresses',
  });

  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: user?.fullName ?? '',
      phone: user?.phone ?? '',
    },
  });

  useEffect(() => {
    if (profileQuery.data) {
      setUser(profileQuery.data);
      profileForm.reset({
        fullName: profileQuery.data.fullName,
        phone: profileQuery.data.phone ?? '',
      });
    }
  }, [profileQuery.data, setUser, profileForm]);

  const addressForm = useForm<AddressFormValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      recipientName: user?.fullName ?? '',
      phone: user?.phone ?? '',
      province: '',
      district: '',
      ward: '',
      streetAddress: '',
      isDefault: false,
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: updateProfile,
    onSuccess: (updated) => {
      setUser(updated);
      queryClient.setQueryData(['me'], updated);
      toast.success('Cập nhật thông tin cá nhân thành công');
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Không thể cập nhật thông tin'));
    },
  });

  const createAddressMutation = useMutation({
    mutationFn: createAddress,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['addresses'] });
      addressForm.reset({
        recipientName: profileQuery.data?.fullName ?? user?.fullName ?? '',
        phone: profileQuery.data?.phone ?? user?.phone ?? '',
        province: '',
        district: '',
        ward: '',
        streetAddress: '',
        isDefault: false,
      });
      setShowAddForm(false);
      toast.success('Đã thêm địa chỉ giao hàng');
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Không thể thêm địa chỉ'));
    },
  });

  const setDefaultMutation = useMutation({
    mutationFn: (address: Address) =>
      updateAddress(address.id, {
        recipientName: address.recipientName,
        phone: address.phone,
        province: address.province,
        district: address.district,
        ward: address.ward,
        streetAddress: address.streetAddress,
        isDefault: true,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['addresses'] });
      toast.success('Đã đặt làm địa chỉ mặc định');
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Không thể đặt địa chỉ mặc định'));
    },
  });

  const deleteAddressMutation = useMutation({
    mutationFn: deleteAddress,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['addresses'] });
      toast.success('Đã xóa địa chỉ');
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Không thể xóa địa chỉ'));
    },
  });

  const currentUser = profileQuery.data ?? user;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-white">
          Tài khoản của tôi
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Quản lý hồ sơ cá nhân và sổ địa chỉ giao hàng GearForge.
        </p>
      </div>

      <div className="mb-6 flex gap-2 border-b border-slate-800 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'profile'
              ? 'bg-cyan-500 text-slate-950'
              : 'bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <UserIcon className="h-4 w-4" />
          <span>Thông tin cá nhân</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('addresses')}
          className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'addresses'
              ? 'bg-cyan-500 text-slate-950'
              : 'bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <MapPin className="h-4 w-4" />
          <span>Sổ địa chỉ giao hàng</span>
        </button>
      </div>

      {activeTab === 'profile' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-lg font-semibold text-white">
                Thông tin cá nhân
              </h2>
              <p className="text-sm text-slate-400">{currentUser?.email}</p>
            </div>
            {currentUser?.role && (
              <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-300">
                {currentUser.role}
              </span>
            )}
          </div>

          <form
            onSubmit={profileForm.handleSubmit((values) =>
              updateProfileMutation.mutate({
                fullName: values.fullName,
                phone: values.phone || undefined,
              }),
            )}
            className="max-w-lg space-y-4"
            noValidate
          >
            <div className="space-y-1.5">
              <label
                htmlFor="profile-email"
                className="block text-sm font-medium text-slate-300"
              >
                Email
              </label>
              <input
                id="profile-email"
                type="email"
                value={currentUser?.email ?? ''}
                disabled
                className="w-full cursor-not-allowed rounded-lg border border-slate-800 bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-400"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="profile-fullName"
                className="block text-sm font-medium text-slate-200"
              >
                Họ và tên
              </label>
              <input
                id="profile-fullName"
                type="text"
                {...profileForm.register('fullName')}
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
              />
              {profileForm.formState.errors.fullName && (
                <p className="text-xs text-rose-400">
                  {profileForm.formState.errors.fullName.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="profile-phone"
                className="block text-sm font-medium text-slate-200"
              >
                Số điện thoại
              </label>
              <input
                id="profile-phone"
                type="tel"
                placeholder="0901234567"
                {...profileForm.register('phone')}
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
              />
              {profileForm.formState.errors.phone && (
                <p className="text-xs text-rose-400">
                  {profileForm.formState.errors.phone.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={updateProfileMutation.isPending}
              className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60 transition-colors"
            >
              {updateProfileMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>Lưu thay đổi</span>
            </button>
          </form>
        </div>
      )}

      {activeTab === 'addresses' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">
              Sổ địa chỉ giao hàng
            </h2>
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400 transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>{showAddForm ? 'Đóng biểu mẫu' : 'Thêm địa chỉ mới'}</span>
            </button>
          </div>

          {showAddForm && (
            <form
              onSubmit={addressForm.handleSubmit((values) =>
                createAddressMutation.mutate(values),
              )}
              className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-4"
              noValidate
            >
              <h3 className="text-base font-semibold text-white">
                Địa chỉ giao hàng mới
              </h3>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="addr-recipient"
                    className="block text-sm font-medium text-slate-200"
                  >
                    Tên người nhận
                  </label>
                  <input
                    id="addr-recipient"
                    type="text"
                    {...addressForm.register('recipientName')}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
                  />
                  {addressForm.formState.errors.recipientName && (
                    <p className="text-xs text-rose-400">
                      {addressForm.formState.errors.recipientName.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="addr-phone"
                    className="block text-sm font-medium text-slate-200"
                  >
                    Số điện thoại
                  </label>
                  <input
                    id="addr-phone"
                    type="tel"
                    {...addressForm.register('phone')}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
                  />
                  {addressForm.formState.errors.phone && (
                    <p className="text-xs text-rose-400">
                      {addressForm.formState.errors.phone.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="addr-province"
                    className="block text-sm font-medium text-slate-200"
                  >
                    Tỉnh / Thành phố
                  </label>
                  <input
                    id="addr-province"
                    type="text"
                    placeholder="TP. Hồ Chí Minh"
                    {...addressForm.register('province')}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                  />
                  {addressForm.formState.errors.province && (
                    <p className="text-xs text-rose-400">
                      {addressForm.formState.errors.province.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="addr-district"
                    className="block text-sm font-medium text-slate-200"
                  >
                    Quận / Huyện
                  </label>
                  <input
                    id="addr-district"
                    type="text"
                    placeholder="Quận 1"
                    {...addressForm.register('district')}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                  />
                  {addressForm.formState.errors.district && (
                    <p className="text-xs text-rose-400">
                      {addressForm.formState.errors.district.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="addr-ward"
                    className="block text-sm font-medium text-slate-200"
                  >
                    Phường / Xã
                  </label>
                  <input
                    id="addr-ward"
                    type="text"
                    placeholder="Phường Bến Nghé"
                    {...addressForm.register('ward')}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                  />
                  {addressForm.formState.errors.ward && (
                    <p className="text-xs text-rose-400">
                      {addressForm.formState.errors.ward.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="addr-street"
                    className="block text-sm font-medium text-slate-200"
                  >
                    Địa chỉ cụ thể
                  </label>
                  <input
                    id="addr-street"
                    type="text"
                    placeholder="123 Lê Lợi"
                    {...addressForm.register('streetAddress')}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                  />
                  {addressForm.formState.errors.streetAddress && (
                    <p className="text-xs text-rose-400">
                      {addressForm.formState.errors.streetAddress.message}
                    </p>
                  )}
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-300">
                <input
                  type="checkbox"
                  {...addressForm.register('isDefault')}
                  className="h-4 w-4 rounded border-slate-700 bg-slate-950 accent-cyan-500"
                />
                <span>Đặt làm địa chỉ giao hàng mặc định</span>
              </label>

              <div className="flex items-center gap-3 pt-1">
                <button
                  type="submit"
                  disabled={createAddressMutation.isPending}
                  className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-60 transition-colors"
                >
                  {createAddressMutation.isPending && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  <span>Lưu địa chỉ</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 transition-colors"
                >
                  Hủy
                </button>
              </div>
            </form>
          )}

          {addressesQuery.isLoading ? (
            <div className="flex items-center justify-center rounded-2xl border border-slate-800 bg-slate-900/50 py-12 text-slate-400">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              <span>Đang tải sổ địa chỉ...</span>
            </div>
          ) : addressesQuery.data && addressesQuery.data.length > 0 ? (
            <div className="grid grid-cols-1 gap-4">
              {addressesQuery.data.map((addr) => (
                <div
                  key={addr.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-white">
                        {addr.recipientName}
                      </span>
                      <span className="text-slate-600">|</span>
                      <span className="text-sm text-slate-300">{addr.phone}</span>
                      {addr.isDefault && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-0.5 text-xs font-medium text-cyan-300">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Mặc định
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-400">
                      {addr.streetAddress}, {addr.ward}, {addr.district},{' '}
                      {addr.province}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {!addr.isDefault && (
                      <button
                        type="button"
                        disabled={setDefaultMutation.isPending}
                        onClick={() => setDefaultMutation.mutate(addr)}
                        className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-500/60 hover:text-cyan-300 disabled:opacity-60 transition-colors"
                      >
                        Đặt mặc định
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={deleteAddressMutation.isPending}
                      onClick={() => deleteAddressMutation.mutate(addr.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20 disabled:opacity-60 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Xóa</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-10 text-center">
              <MapPin className="mx-auto mb-2 h-8 w-8 text-slate-600" />
              <p className="text-sm text-slate-400">
                Bạn chưa có địa chỉ giao hàng nào. Hãy thêm địa chỉ đầu tiên!
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
