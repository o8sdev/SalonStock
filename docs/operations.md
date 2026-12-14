# Petal üzrə istismar təlimatı

Hazırlama, sınaq və canlı mühitlər üçün ayrı Supabase layihələrindən istifadə edin. Ön baxış versiyalarında canlı məlumatlardan, məxfi açarlardan və əməkdaşlara məktub göndərən poçt xidmətindən istifadə etməyin. Bu təlimat texniki məsul şəxs üçün nəzərdə tutulub. Tətbiqi canlı mühitdə yerləşdirmək və ya mövcud canlı bazada dəyişiklik etmək üçün ayrıca təsdiq alın.

## Serverdə ayrıca sınaq mühiti yaradın

1. Boş Supabase layihəsi yaradın. Administrator hesabını qoruyun, giriş məlumatlarını məxfi məlumatlar üçün nəzərdə tutulmuş təhlükəsiz sistemdə saxlayın. Əmrləri icra etməzdən əvvəl layihənin identifikatorunu yoxlayın. Data API vasitəsilə `public` sxeminə girişi aktiv saxlayın. Qapalı `petal` sxemini API ilə əlçatan sxemlərə əlavə etməyin. Tətbiq yalnız `public` sxemindəki müvafiq RPC funksiyalarını çağırır.
2. Supabase Auth ayarlarında **yeni istifadəçilərin sərbəst qeydiyyatını**, anonim girişi və istifadə olunmayan giriş üsullarını söndürün. E-poçt və şifrə ilə girişi aktiv saxlayın. E-poçt ünvanının təsdiqini və ən azı 12 simvolluq şifrə tələb edin. Yerli mühitdə `auth.enable_signup = false` açıq qeydiyyatı bağlayır. Serverdəki layihədə bu ayarı ayrıca tətbiq edin. Sınaq mühitində tanınmayan ünvanla açıq qeydiyyat sorğusunun rədd edildiyini yoxlayın.
3. Auth xidmətində saytın əsas ünvanı kimi həmin mühitin tam ünvanını yazın. Məsələn, `https://inventory-staging.example.com`. Sona `/` əlavə etməyin. Yönləndirmələrə yalnız etibarlı ünvanlar üçün icazə verin. Bütün ön baxış domenlərini əhatə edən ümumi qayda yaratmayın. `APP_URL` düzgün olsa belə, Auth xidmətindəki səhv ünvan əməkdaşları başqa sayta yönləndirə bilər.
4. Əvvəlcə [SMTP xidmətini](https://supabase.com/docs/guides/auth/auth-smtp) sazlayın. 3 iyun 2026-cı ildən etibarən açılan pulsuz layihələrdə Supabase-in standart e-poçt xidməti ilə [məktub şablonlarını redaktə etmək olmur](https://supabase.com/changelog/46599-changes-to-email-template-customisation-on-free-tier). Öz SMTP xidmətinizi qoşduqda pulsuz planda şablonları dəyişə bilərsiniz. Göndərənin ünvanını və domenini təsdiqləyin. Serveri, portu, istifadəçi adını və şifrəni Supabase Auth panelində SMTP ayarlarına daxil edin. Giriş məktublarındakı keçidləri avtomatik dəyişən funksiyaları söndürün.
5. Dəvət məktubunun mövzusunu **Petal · Şifrə yaradın**, məzmununu [invite.html](../supabase/templates/invite.html) faylına uyğun təyin edin. Bərpa məktubu üçün **Petal · Şifrəni bərpa edin** mövzusunu və [recovery.html](../supabase/templates/recovery.html) faylını istifadə edin. [Məktub şablonlarında](https://supabase.com/docs/guides/auth/auth-email-templates) `/password#token_hash=` hissəsini və müvafiq `type` dəyərini saxlayın. Keçidi tam şəkildə jurnala yazmayın və başqalarına ötürməyin.
6. Sınaq üçün yerli poçt qutusundan istifadə edin və ya məktubları yalnız əvvəlcədən təsdiqlənmiş ünvanlara göndərin. Dəvət və şifrənin bərpası keçidlərinin düzgün domendə açıldığını, şifrə təyin edildikdən sonra təkrar istifadənin rədd edildiyini və hesabdan çıxışın işlədiyini yoxlayın.

### Yoxlanılmış miqrasiyaları tətbiq edin

Layihənin mənbə kodu, Node.js 24 və `package-lock.json` faylındakı asılılıqların quraşdırıldığı etibarlı kompüterdən istifadə edin. Aşağıdakı nümunə **yeni sınaq layihəsi** üçündür. Onun identifikatorunu `STAGING_PROJECT_REF` dəyişəninə təyin edin. Daxil olduğunuz hesabı və hər təsdiq sorğusunda göstərilən layihəni yoxlayın. Verilənlər bazasının şifrəsini yalnız təhlükəsiz giriş sahəsində yazın.

```sh
npx supabase@2.118.0 login
npx supabase@2.118.0 link --project-ref "$STAGING_PROJECT_REF"
npx supabase@2.118.0 migration list --linked
npx supabase@2.118.0 db push --linked --dry-run
```

Gözləyən dəyişiklikləri [layihədəki miqrasiya faylları](../supabase/migrations) ilə müqayisə edin. Gözlənilməyən fərqlər varsa, səbəbini araşdırmadan davam etməyin. Yoxlanılmış miqrasiyaları sınaq layihəsinə tətbiq edin.

```sh
npx supabase@2.118.0 db push --linked
npx supabase@2.118.0 migration list --linked
npx supabase@2.118.0 db advisors --linked --level warn
```

Nümunə məlumatları yalnız yerli mühitdə saxlayın. Serverə yerləşdirərkən `--include-seed` parametrini əlavə etməyin. Uğursuz miqrasiyaları və RLS xəbərdarlıqlarını araşdırın. Funksiya və cədvəllərin yalnız nəzərdə tutulmuş istifadəçilərə açıq olduğuna, PostgREST sxemində dəyişikliklərin göründüyünə əmin olun. Miqrasiyaları texniki məsul şəxs ayrıca tətbiq edir. Vercel-ə daxil olan veb sorğuları miqrasiyaları işə salmır.

## Təsdiqdən sonra tətbiqi Vercel-də yerləşdirin

- Repozitoriyanı Vercel-ə [Next.js layihəsi kimi](https://vercel.com/docs/frameworks/full-stack/nextjs) əlavə edin. Petal-ın `package.json` faylının yerləşdiyi qovluğu əsas qovluq seçin. Node.js 24, `npm ci`, `npm run build` və Next.js-in standart çıxış qovluğundan istifadə edin. Tətbiq sessiya kukiləri, server marşrutları və server əməliyyatları tələb edir. Statik sayta çevrildikdə işləməyəcək.
- Hər mühit üçün [dörd mühit dəyişənini](../README.md#server) ayrıca təyin edin. Sessiya kukilərinin təhlükəsiz ötürülməsi üçün yerli hazırlama mühitindən kənarda `APP_URL` HTTPS ünvanı olmalıdır. `SUPABASE_URL` və hər iki Supabase açarını eyni layihədən götürün. Məxfi açara yalnız etibarlı server prosesləri çıxış əldə etməlidir. Yerləşdirmə jurnallarına girişi məhdudlaşdırın. [Vercel mühit dəyişənlərini](https://vercel.com/docs/environment-variables) dəyişdikdən sonra tətbiqi yenidən yerləşdirin.
- Auth məktublarında sabit domendən istifadə edin. Giriş tələb edən səhifələrin və cavabların ortaq keşdə saxlanmasına yol verməyin. Göstərilən saytda girişin işlədiyini, sessiya kukilərində `Secure` və `HttpOnly` atributlarının olduğunu, məxfi açarın brauzerə ötürülən fayl və cavablarda görünmədiyini yoxlayın. Giriş və şifrənin bərpası sorğularının tezliyinə şəbəkənizə uyğun limit qoyun.
- Layihənin dəyişənlərini təhlükəsiz şəkildə yüklədikdən sonra ayrıca qorunan iş mühitində `npm run bootstrap -- "$OWNER_EMAIL" "$OWNER_NAME"` əmrini icra edin. Şirkət sahibinin təsdiqlənmiş e-poçt ünvanını və adını yazın. Bu əmri hər boş layihədə yalnız bir dəfə işlədin. Bərpa olunmuş bazada ilk hesabı yenidən yaratmayın.
- Bir mədaxil, qismən sərfiyyat və bir köçürmə qeydə alın. Köçürmənin hər iki qeydini, hərəkət anındakı alış qiymətini, filial üzrə stokun dəyərini və tarixçəni yoxlayın. Başqa brauzerdə müşahidəçinin qiymətləri görmədiyinə və hesabatı endirə bilmədiyinə əmin olun. Müşahidəçi hesabını deaktiv edin və açıq sessiyanı yenidən yoxlayın. [Qəbul meyarlarını](acceptance.md) nəzərdən keçirin və aşağıdakı bərpa sınağını aparın.
- Canlı mühitə keçməzdən əvvəl konkret layihə və versiya üçün açıq təsdiq alın. Baza ilə uyğunluğu yoxlayın və bərpa nöqtəsi yaradın. Canlı mühitdə sınaq layihəsinin bağlantısından və açarlarından istifadə etməyin. Sınaqdan keçmiş proseduru təsdiqlənmiş layihədə təkrarlayın. Tətbiqin yeni versiyası işləmirsə, Vercel-də son uyğun versiyaya qayıdın. Əvvəlki kodun bərpası SQL dəyişikliklərini geri qaytarmır. Baza problemi varsa, yoxlanılmış düzəldici miqrasiya və ya bərpa prosedurundan istifadə edin.

<a id="devet"></a>

## Dəvət problemini həll edin

Auth xidmətinin məktub göndərməsi və əməkdaş profilinin yaradılması iki ayrı əməliyyatdır. Aktiv Petal profili olmayan Auth hesabı stok məlumatlarına daxil ola bilmir. Yenidən cəhd etməzdən əvvəl tətbiqin bildirişini və Auth jurnallarını yoxlayın. Müvafiq layihənin qorunan SQL konsolunda səlahiyyətli hesabla yalnız lazım olan qeydi axtarın. Nümunə ünvanı əməkdaşın ünvanı ilə əvəz edin.

```sql
select u.id, u.email, u.invited_at, u.email_confirmed_at,
       p.id as profile_id, p.role, p.active
from auth.users u
left join petal.profiles p on p.id = u.id
where lower(u.email) = lower('owner@salon.example');
```

- **Auth hesabı yoxdursa**, SMTP, sorğu limiti, ayarlar və ya API ilə bağlı problemi aradan qaldırıb dəvəti yenidən göndərin.
- **Profil varsa**, **İstifadəçilər və icazələr** bölməsində hesabın vəziyyətini və təyin edilmiş filialları yoxlayın. Məktub itibsə və ya keçidin vaxtı bitibsə, şifrəni bərpa edin. Qəsdən deaktiv olunmuş hesabı yalnız səlahiyyətli administrator yenidən aktivləşdirə bilər.
- **İlk baş administratorun dəvəti göndərilib, amma profil yaranmayıbsa**, ünvanın, UUID-nin və Auth dəvətinin eyni şəxsə aid olduğunu yoxlayın. Layihədə yalnız həmin Auth hesabı olmalı, Petal profillərinin sayı isə sıfır olmalıdır. Çatışmayan miqrasiyaları və icazələri əvvəlcə düzəldin. Şirkət sahibinin razılığı ilə verilənlər bazası üzrə məsul şəxs aşağıdakı şərtli sorğu ilə ilkin quraşdırmanı tamamlaya bilər. UUID-ni, ünvanı və adı yoxlanılmış dəyərlərlə əvəz edin. Sorğu bir sətir qaytarmalıdır. Nəticə boşdursa, ilkin şərtlər ödənməyib. Davam etməzdən əvvəl səbəbi araşdırın.

```sql
select public.petal_bootstrap(u.id, 'Şirkət sahibinin təsdiqlənmiş adı')
from auth.users u
where u.id = '00000000-0000-0000-0000-000000000000'::uuid
  and lower(u.email) = lower('owner@salon.example')
  and u.invited_at is not null
  and (select count(*) from auth.users) = 1
  and not exists (select from petal.profiles);
```

- **Sonradan dəvət edilmiş əməkdaşın profili yaranmayıbsa**, baş administrator üçün nəzərdə tutulmuş sorğunu işlətməyin. Supabase üzrə məsul şəxs dəvətin heç bir profil və ya başqa məlumatla əlaqələndirilmədiyini yoxlamalıdır. Təsdiq aldıqdan sonra yalnız həmin istifadə edilməmiş, əlaqəsiz hesabı Auth idarəetmə panelindən silin və əməkdaşı Petal üzərindən yenidən dəvət edin. Hesab başqa yerdə istifadə olunursa və ya kimə aid olduğu məlum deyilsə, əvvəlcə uyğunsuzluğu araşdırın. Tarixçə ilə əlaqəli əməkdaş hesablarını silməyin. Əl ilə aparılan düzəlişləri ayrıca qeyd edin.

## Ehtiyat nüsxələrin idarə edilməsi

Məsul şəxsi, yol verilən maksimum məlumat itkisini, bərpa müddətini və nüsxələrin saxlanma müddətini müəyyənləşdirin. Supabase idarəetmə panelində verilənlər bazasının ehtiyat nüsxələri bölməsinə baxın. Hansı dövrün əhatə olunduğunu və nüsxələrin uğurla yaradıldığını mütəmadi yoxlayın. Miqrasiyalardan əvvəl bərpa nöqtəsi yaradın. Canlı mühitdən kənarda aktual, qorunan nüsxə saxlayın. Ehtiyaca uyğun olaraq [idarə olunan ehtiyat nüsxələri və ya konkret vaxta bərpanı](https://supabase.com/docs/guides/platform/backups) seçin. Bərpa prosedurunu mütəmadi olaraq və hər böyük dəyişiklikdən sonra ayrıca layihədə sınayın.

Auth hesablarını, Petal cədvəllərini, qapalı JPEG şəkillərini, icazələri, RPC funksiyalarını, miqrasiyaların və stok hərəkətlərinin tarixçəsini verilənlər bazası ilə birlikdə qoruyun. Buraxılışın Git identifikatorunu, `package-lock.json` faylını, Auth və SMTP ayarlarını, məktub şablonlarının versiyalarını və məxfi açarlara girişin bərpa qaydasını ayrıca saxlayın. İxrac edilmiş faylları şifrələyin, giriş hüquqlarını məhdudlaşdırın və vaxtı bitmiş nüsxələri cədvələ uyğun silin. Stok üzrə CSV hesabatı hesabları, şəkilləri və əməliyyat tarixçəsini bərpa etmir.

### Ayrı məntiqi ehtiyat nüsxəsi yaradın

Əmrləri etibarlı, Docker işləyən kompüterdə icra edin. CLI-nin düzgün layihəyə qoşulduğunu yoxlayın. Repozitoriyadan kənarda, şifrələnmiş diskdə yaradacağınız yeni qovluğun tam yolunu `BACKUP_DIR` dəyişəninə təyin edin. Köçürmə zamanı baza sxemini dəyişməyin. Məlumatların hamısının eyni ana aid olması vacibdirsə, texniki xidmət müddətində yazma əməliyyatlarını dayandırın.

```sh
umask 077
mkdir -m 700 "$BACKUP_DIR" || exit 1
npx supabase@2.118.0 db dump --linked --role-only -f "$BACKUP_DIR/roles.sql"
npx supabase@2.118.0 db dump --linked -f "$BACKUP_DIR/schema.sql"
npx supabase@2.118.0 db dump --linked --data-only --use-copy -f "$BACKUP_DIR/data.sql"
npx supabase@2.118.0 db dump --linked --schema supabase_migrations -f "$BACKUP_DIR/history-schema.sql"
npx supabase@2.118.0 db dump --linked --schema supabase_migrations --data-only -f "$BACKUP_DIR/history-data.sql"
```

Hər hansı əmr uğursuz olarsa, prosesi dayandırın. Faylların həcmini və yoxlama cəmlərini, Auth istifadəçilərinin məlumatlarını və bütün Petal cədvəllərinin mövcudluğunu yoxlayın. Nüsxənin yararlılığı bərpa sınağı ilə təsdiqlənir. İdarə olunan sxemlər, rol şifrələri, miqrasiya məlumatları və ayrıca saxlanan şifrələmə açarları üzrə cari tələblər üçün [Supabase-in ehtiyat nüsxə və bərpa təlimatına](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore) baxın. CLI-nin yeni versiyalarında hədəf layihəni seçən parametrlər fərqli ola bilər.

### Bərpanı sınaqdan keçirin və canlı mühitə qayıdın

1. Problemin baş verdiyi vaxtı, seçilmiş bərpa nöqtəsini və son düzgün stok hərəkətlərinin identifikatorlarını qeyd edin. İlkin bazanı qoruyun, bərpa mühitini ayrıca saxlayın. Oradan əməkdaşlara məktub göndərilməsini və canlı istifadəçi sorğularının həmin mühitə yönləndirilməsini dayandırın.
2. İmkan varsa, [yeni layihəyə bərpa](https://supabase.com/docs/guides/platform/clone-project) üsulunu seçin. Mənbə nüsxəni və ya bərpa vaxtını, sonra yeni layihəni göstərin. Məntiqi nüsxəni uyğun versiyalı, **boş** Supabase layihəsinə bərpa edin. Təchizatçının `psql` üçün göstərdiyi tranzaksiya və xəta zamanı dayanma parametrləri ilə ardıcıl olaraq rolları, sxemi və məlumatları bərpa edin. Miqrasiya tarixçəsini ayrıca bərpa edin. Sınaq məlumatlarını yükləməyin və ilk administratoru yenidən yaratmayın. Bərpa əmrlərini ilkin bazaya yönəltməyin.
3. Yeni layihədə Auth ayarlarını, şablonlardakı ünvanları, SMTP xidmətini, layihə açarlarını və yerləşdirmə dəyişənlərini yenidən sazlayın. Açıq qeydiyyatı bağlı saxlayın və köhnə sessiyaları etibarsız edin. Girişə icazə verməzdən əvvəl nüsxə yaradıldıqdan sonra deaktiv olunmuş hesabları və rol dəyişikliklərini yoxlayın.
4. Səlahiyyətli hesabla aşağıdakı iki sorğunu icra edin. **Hər iki nəticə boş olmalıdır.** Uyğunsuzluq varsa, tətbiqi yenidən açmazdan əvvəl səbəbi araşdırın.

```sql
with ledger as (
  select branch, product, sum(delta) as quantity
  from petal.movements group by branch, product
)
select branch, product, b.quantity as balance, l.quantity as posted
from petal.balances b full join ledger l using (branch, product)
where coalesce(b.quantity, 0) <> coalesce(l.quantity, 0)
   or b.quantity < 0;

select transfer_id
from petal.movements
where transfer_id is not null
group by transfer_id
having count(*) <> 2 or sum(delta) <> 0
    or count(distinct product) <> 1 or count(distinct branch) <> 2;
```

5. Profillərin sayını, son əməliyyatları, məhsul şəkillərini, filiallar üzrə minimum hədləri və **İcmal** göstəricilərini bərpa nöqtəsinə aid etibarlı qeydlərlə tutuşdurun. Baş administrator və məhdud səlahiyyətli istifadəçi hesabları ilə girişi yoxlayın. Sınaq mühitində bir stok əməliyyatı aparın, hərəkətin və tarixçə qeydinin yarandığını təsdiqləyin. Keçən vaxtı, məlumat itkisini və uyğunsuzluqları sənədləşdirin.
6. Faktiki bərpa zamanı seçilmiş vaxtdan sonra baş verən stok dəyişikliklərini etibarlı sənədlərlə tutuşdurun. Çatışmayan qeydləri tətbiqin adi stok əməliyyatları ilə əlavə edin. Mövcud köçürmələri təkrarlamayın. Canlı sorğuları yoxlanılmış mühitə yönəltməzdən əvvəl təsdiq alın. Giriş xətalarını və uğursuz yazma əməliyyatlarını izləyin. Əvvəlki mühitə qayıtmaq üçün ilkin bazanı razılaşdırılmış müddət ərzində saxlayın.
