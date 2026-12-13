import type { ZodIssue } from 'zod'
const problems: Record<string, string> = {
  'Access denied': 'Bu əməliyyat üçün icazəniz yoxdur.',
  'Employee changed':
    'İstifadəçinin məlumatları dəyişib. Səhifəni yeniləyib icazələri yenidən yoxlayın.',
  'Choose at least one branch': 'Ən azı bir filial seçin.',
  'Invalid permission': 'Seçilmiş icazəni yoxlayın.',
  'You cannot change your own access': 'Öz giriş icazələrinizi dəyişə bilməzsiniz.',
  'Unknown time zone': 'Saat qurşağını yoxlayın.',
  'A product with stock history must keep its unit. Create a new SKU.':
    'Stok tarixçəsi olan məhsulun ölçü vahidini dəyişmək olmaz. Yeni SKU ilə məhsul yaradın.',
  'A unit with stock history cannot be redefined.':
    'Əməliyyatlarda istifadə olunmuş ölçü vahidini dəyişmək olmaz.',
  'Branch is unavailable': 'Filial aktiv deyil.',
  'Branch unavailable': 'Filial aktiv deyil.',
  'Product is unavailable': 'Məhsul aktiv deyil.',
  'Product unavailable': 'Məhsul aktiv deyil.',
  'Insufficient stock at this branch': 'Bu filialda kifayət qədər stok yoxdur.',
  'Enter a quantity above zero': 'Miqdar sıfırdan böyük olmalıdır.',
  'Use a non-negative number with at most four decimals':
    'Mənfi olmayan ədəd daxil edin. Vergüldən sonra ən çox dörd rəqəm ola bilər.',
  'Request already used for another operation': 'Bu əməliyyat artıq qeydə alınıb. Tarixçəni yoxlayın.',
  'Select a different authorized destination': 'Giriş icazəniz olan başqa filial seçin.',
  'Enter a reason for this change': 'Dəyişikliyin səbəbini qeyd edin.',
  'Unknown or archived SKU in import':
    'Faylda naməlum və ya arxivləşdirilmiş SKU var. Heç bir dəyişiklik edilmədi.',
  'Use one line per SKU': 'Hər SKU üçün yalnız bir sətir istifadə edin.',
  'Select a category': 'Kateqoriya seçin.',
  'Select a unit': 'Ölçü vahidi seçin.',
}
export function databaseError(error: { code: string; message: string }) {
  if (error.code === '23505') return 'Bu ad, SKU və ya hesab artıq mövcuddur.'
  if (error.code === '22003') return 'Dəyər icazə verilən həddi keçir.'
  if (error.code === 'P0001' && Object.hasOwn(problems, error.message)) return problems[error.message]
  return 'Dəyişiklik yadda saxlanılmadı. Məlumatları yoxlayıb yenidən cəhd edin.'
}
const fields: Record<string, string> = {
  name: 'Ad',
  email: 'E-poçt',
  sku: 'SKU',
  branch: 'Filial',
  branches: 'Filiallar',
  product: 'Məhsul',
  category: 'Kateqoriya',
  unit: 'Ölçü vahidi',
  symbol: 'Qısa işarə',
  minimum: 'Minimum stok',
  cost: 'Alış qiyməti',
  quantity: 'Miqdar',
  destination: 'Qəbul edən filial',
  image: 'Şəkil',
  address: 'Ünvan',
  contact: 'Əlaqə məlumatları',
  note: 'Qeyd',
  timezone: 'Saat qurşağı',
  currency: 'Valyuta',
  rows: 'CSV sətirləri',
}
export function validationError(issue: ZodIssue) {
  const field = String(issue.path[0])
  if (['minimum', 'cost', 'quantity'].includes(field))
    return fields[field] + ' üçün vergüldən sonra ən çox dörd rəqəmi olan düzgün ədəd daxil edin.'
  if (field === 'revision') return 'Səhifəni yeniləyib yenidən cəhd edin.'
  return fields[field]
    ? '«' + fields[field] + '» sahəsini yoxlayın.'
    : 'Daxil etdiyiniz məlumatları yoxlayın.'
}
