# İcra və yoxlama qeydləri

## Mərhələlər üzrə nəticələr

| Mərhələ | Qərar və nəticə |
| --- | --- |
| 1. Təməl və giriş | Əvvəlki SQLite tətbiqi ayrıca saxlanıldı. Yeni tətbiq Next.js, Supabase Auth və PostgreSQL üzərində quruldu. İlk dəvət, birdəfəlik keçid, təkrar cəhdin rəddi, şifrə yaradılması, hesaba giriş və açıq qeydiyyatın bağlı olması yerli Auth xidməti ilə yoxlanıldı. |
| 2. Şirkət və əməkdaşlar | Rollar, fərdi icazələr, filial təyinatları və hesabın deaktiv edilməsi hazırlandı. Səlahiyyətlərin artırılmasına, başqa filiala girişə və köhnə sessiyanın yenidən istifadəsinə qarşı məhdudiyyətlər sınaqdan keçdi. |
| 3. Kataloq və stok | Miqdar və qiymətlər bazada dörd onluq rəqəmlə saxlanılır. Qiymətlər və şəkillər ayrıca cədvəllərdədir. Maliyyə icazəsi olmayan şəxsin yaratdığı məhsulun ilkin qiyməti sıfırdır. Təkrarlanan SKU, filial üzrə minimum hədd, qiymətlərin gizlədilməsi və birbaşa yazma qadağası yoxlanıldı. |
| 4. Əməliyyatlar | Hərəkətlər, qiymətlər, qalıqlar və tarixçə bir tranzaksiyada yazılır. Səkkiz eyni mədaxil sorğusu bir dəfə icra olundu. Məhdud qalıq üçün iki paralel məxaricdən biri uğurlu oldu. Əks istiqamətlərdə on köçürmədən sonra cəm dəyişmədi. İstifadə edilmiş ölçü vahidi və tarixçə qorundu. |
| 5. İcmal və hesabatlar | İcmal SQL sorğularından hesablanır. Tarix aralığı son hərəkətlərə və sərfiyyata təsir edir. İdxalda bir səhv bütün mədaxili ləğv edir. İxrac zamanı maliyyə sahələri icazəyə uyğun gizlədilir. Filial seçimi dəyişdikdə idxal pəncərəsi yeni seçimi nəzərə alır. Təsdiqdən əvvəl filial və məhsul sayı göstərilir. |
| 6. Təhlükəsizlik və buraxılış | Köhnə forma ilə icazələrin bərpası profil versiyası vasitəsilə bloklanır. İcazə dəyişikliyi ilə eyni vaxtda aparılan yazma əməliyyatları verilənlər bazasında əlaqələndirilir. İlkin hesab skripti dəvətdən əvvəl açıq qeydiyyat, anonim giriş və e-poçtla giriş ayarlarını yoxlayır. Azərbaycan dilində tarix və rəqəmlərin müxtəlif brauzerlərdə eyni göstərilməsi təmin edildi. |

## Yerli yoxlamalar

- Node.js 24 ilə təmiz `npm ci` quraşdırması, TypeScript, ESLint, 7 avtomatlaşdırılmış tətbiq testi, `npm run build` və 25 verilənlər bazası testi uğurla tamamlandı. `npm audit` məlum zəiflik aşkar etmədi. React, import və əlçatanlıq üzrə ESLint əlavələrinin versiya tələblərinə görə hazırda ESLint 9 istifadə edilir. Dəstək müddəti bitmiş bu asılılığı uyğun əlavələr hazır olduqda yeniləyin.
- Sınaqlar ayrıca PostgreSQL 17.12 bazasında Supabase Auth miqrasiyaları ilə aparıldı. Brauzer üçün yerli Supabase Auth 2.199.0, PostgREST 16.8 və sınaq məktublarını yalnız kompüterdə qəbul edən SMTP xidməti istifadə edildi. Bu mühitdə Docker əvəzinə xidmətlər ayrıca işə salındı.
- Chromium brauzerində 11 iş səhifəsi 320, 375, 768, 1024 və 1440 piksel enində yoxlanıldı. Səhifə enini aşan məzmun və JavaScript xətası müşahidə edilmədi. Dəvət, şifrə bərpası, filial təyinatının dəyişdirilməsi, deaktiv edilmiş hesabla girişin rəddi, CSV, köçürmə, kateqoriya, ölçü vahidi, şəkilli məhsulun yaradılması, şəklin silinməsi, axtarış, səhifələr arasında keçid və arxivləşdirmə sınaqdan keçdi. Ekran görüntülərində yalnız sınaq məlumatları var.
- Ayrı PostgreSQL 16.12 sınaq bazasının məntiqi nüsxəsi `pg_dump` və `pg_restore` ilə boş yerli bazaya bərpa edildi. Hər iki bazada 82 hərəkət, 82 tarixi qiymət, 61 qalıq, 87 tarixçə qeydi və 2 profil vardı. Bütün qalıqlar hərəkətlərin cəminə uyğun gəldi. Natamam köçürmə tapılmadı.

## Supabase layihəsi

İstifadəçinin təsdiqindən sonra boş SalonStock layihəsinə altı miqrasiya tətbiq edildi. Repozitoriyadakı fayl adlarında serverin qeydə aldığı versiya nömrələri saxlanıldı. Bütün 15 cədvəldə RLS aktivdir. Adi əməkdaşın birbaşa yazma icazəsi olan cədvəl və anonim istifadəçinin icra edə bildiyi tətbiq funksiyası yoxdur. İlkin şirkət ayarları və beş ölçü vahidi yaradıldı. Filial, məhsul, stok hərəkəti, sınaq məlumatı və istifadəçi əlavə edilmədi.

`petal.requests` cədvəlini yalnız tranzaksiya funksiyası istifadə edir. Cədvələ istifadəçi səviyyəsində oxuma və yazma qaydası qəsdən verilməyib. Supabase yoxlaması boş layihədə əvvəlcədən olan `public.rls_auto_enable()` hadisə funksiyasına dair iki xəbərdarlıq göstərdi. Bu funksiya `ensure_rls` hadisəsinə bağlıdır. Tətbiqin miqrasiyaları onun icazələrini dəyişmir. Layihə administratoru [anonim](https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable) və [daxil olmuş istifadəçilər](https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable) üzrə xəbərdarlıqları ayrıca nəzərdən keçirməlidir.

14 dekabr 2026-cı ildə SalonStock layihəsində açıq qeydiyyat söndürüldü və şifrənin minimum uzunluğu 12 simvola qaldırıldı. Ayarlar yenidən yükləndikdən sonra yoxlanıldı. Anonim giriş bağlıdır, e-poçt və şifrə ilə giriş və e-poçt ünvanının təsdiqi aktivdir. Tətbiqin `verifyProject` yoxlaması uğurla tamamlandı. Yoxlama zamanı istifadəçi yaradılmadı və dəvət göndərilmədi. SMTP xidmətinin qoşulması və serverdəki iki məktub şablonunun dəyişdirilməsi sonraya saxlanıldı.

## İstifadəyə başlamazdan əvvəl

- Saytın ünvanını, SMTP xidmətini və Azərbaycan dilində dəvət və bərpa məktublarını [istismar təlimatına](operations.md) uyğun sazlayın. Supabase-in standart məktubları tətbiqin şifrə səhifəsinə lazım olan keçidi yaratmır. Şablonları sazlamadan ilk dəvəti göndərməyin.
- Server açarlarını Git-dən kənarda saxlayın. Sınaq layihəsində ilk baş administratorun dəvətini, məktub çatdırılmasını, şifrənin bərpasını və ayrıca layihəyə ehtiyat nüsxədən bərpanı yoxlayın. Canlı tətbiq yerləşdirilməyib və real dəvət göndərilməyib.
- Hər SKU üçün bir ölçü vahidi istifadə olunur. Ayrı-ayrı açılmış qabların uçotu və köhnə SQLite bazasından avtomatik köçürmə nəzərdə tutulmur. CSV idxalı bir filial üçün ən çox 250 mövcud SKU üzrə mədaxil yaradır. Valyuta dəyişdikdə məzənnə ilə çevirmə aparılmır.
- Kataloq və icazə verilən filialların cari qalıqları bütöv yüklənir. Tarixçə hər səhifədə 50 qeydlə göstərilir. Böyük kataloqdan əvvəl cavab həcmini və yüklənmə vaxtını real iş həcminə uyğun ayrıca yoxlayın. Cihazın təqvim pəncərəsinin dili əməliyyat sistemindən asılı ola bilər.
