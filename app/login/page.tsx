import { SignIn } from '@/components/sign-in'
import { configured } from '@/lib/session'
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>
}) {
  const query = await searchParams
  return (
    <SignIn
      mode="login"
      notice={
        !configured()
          ? 'Girişi aktivləşdirmək üçün quraşdırma təlimatına uyğun olaraq Supabase bağlantısını qurun.'
          : query.updated
            ? 'Şifrə yadda saxlanıldı. Yeni şifrənizlə daxil olun.'
            : query.access
              ? 'Giriş icazəniz yoxdur. Administratorla əlaqə saxlayın.'
              : undefined
      }
    />
  )
}
