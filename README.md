# Petal

Petal bir şirkətin gözəllik salonlarında stok uçotunu aparmaq üçün qapalı veb tətbiqidir. Bütün filiallar eyni məhsul kataloqundan istifadə edir. Hər filialın məhsul qalığı, minimum stok həddi və stok hərəkətlərinin tarixçəsi ayrılıqda saxlanılır. İlkin valyuta Azərbaycan manatı (AZN), saat qurşağı isə `Asia/Baku` olaraq seçilib.

Tətbiq Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, Recharts, Supabase Auth və PostgreSQL əsasında hazırlanıb. Əvvəlki SQLite tətbiqi ayrıca saxlanılır. Məlumatlar oradan avtomatik köçürülmür. Petal yalnız şirkət əməkdaşları üçündür. Açıq qeydiyyat, abunə, müştəri qəbulu üçün vaxt təyini və ödəniş funksiyaları nəzərdə tutulmayıb.

### Ekran görüntüləri

[Yerli sınaq məlumatları ilə icmal](docs/preview/icmal.png)  ·  [Telefonda icmal](docs/preview/mobil.png)  ·  [Hesaba giriş](docs/preview/giris.png)

## Tətbiqi öz kompüterinizdə işə salın

Node.js 24 LTS, npm, Docker və ya onunla uyğun işləyən konteyner mühiti, həmçinin brauzer lazımdır. Docker-i işə salın. Bu faylın yerləşdiyi qovluqda aşağıdakı əmrləri icra edin. Əmrlərdə layihənin konfiqurasiyasına uyğun Supabase CLI 2.118.0 versiyası göstərilib. İlk işə salınma zamanı CLI lazımi xidmətləri endirir. Yerli verilənlər bazasını, poçt qutusunu və Studio idarəetmə panelini kənar girişə açmayın. Ətraflı məlumat üçün [Supabase CLI quraşdırma təlimatına](https://supabase.com/docs/guides/local-development/cli/getting-started) baxın.

```sh
npm ci
npx supabase@2.118.0 start
npx supabase@2.118.0 status
npx supabase@2.118.0 migration list --local
```

Yeni yerli mühitdə CLI [supabase/migrations](supabase/migrations) qovluğundakı SQL fayllarını ardıcıllıqla icra edir, sonra [supabase/seed.sql](supabase/seed.sql) faylını yükləyir. Miqrasiyalar standart ölçü vahidlərini yaradır. Sınaq məlumatlarına dörd filial, altı kateqoriya və nümunə alış qiymətləri olan on altı məhsul daxildir. Sınaq faylı istifadəçi hesabı yaratmır və stok hərəkəti qeydə almır. İlkin qalıqlar sıfırdır.

Əvvəldən işləyən **yerli Petal mühitində** gözləyən dəyişiklikləri `npx supabase@2.118.0 db push --local --dry-run` əmri ilə yoxlayın. Nəzərdən keçirdiyiniz miqrasiyaları `npx supabase@2.118.0 db push --local` əmri ilə tətbiq edin.

**Diqqət!** `npx supabase@2.118.0 db reset --local` əmri Auth hesabları da daxil olmaqla bütün yerli məlumatları silir və bazanı yenidən yaradır. Bu əmri yalnız məlumatları artıq lazım olmayan sınaq mühitində işlədin. Kataloqun boş olması üçün əmrə `--no-seed` əlavə edin.

<a id="server"></a>

### Serveri sazlayın

Əgər `.env.local` faylı yoxdursa, [.env.example](.env.example) faylının surətini bu adla yaradın. Yerli CLI-nin göstərdiyi dəyərləri daxil edin. Dörd dəyişənin hamısı eyni mühitə aid olmalıdır. Xüsusilə ilk hesabı yaratmazdan əvvəl terminalda başqa layihədən qalmış eyniadlı dəyişənləri yoxlayın.

| Dəyişən | Yerli mühit | Serverdə yerləşdirilmiş mühit |
| --- | --- | --- |
| `SUPABASE_URL` | `http://127.0.0.1:54321` | Supabase layihəsinin ünvanı |
| `SUPABASE_PUBLISHABLE_KEY` | Yerli açıq API açarı | Layihənin açıq API açarı |
| `SUPABASE_SECRET_KEY` | Yerli məxfi açar | İlk hesabın yaradılması və dəvətlər üçün ayrıca server açarı |
| `APP_URL` | `http://127.0.0.1:3000` | Tətbiqin sonuna `/` əlavə edilməmiş əsas HTTPS ünvanı |

Server dörd dəyişənin hamısını oxuyur. Məxfi açarı brauzer kodunda, jurnallarda, Git-də və texniki dəstəyə göndərilən müraciətlərdə göstərməyin. Bu dəyişənin adına `NEXT_PUBLIC_` əlavə etməyin. Məxfi açar geniş səlahiyyətlər verir. [Supabase API açarları haqqında təlimata](https://supabase.com/docs/guides/api/api-keys) baxın. Veb tətbiqin işləməsi üçün verilənlər bazasının şifrəsini daxil etmək lazım deyil.

### İlk baş administrator hesabını yaradın

Miqrasiyaların tətbiq olunduğu, Auth hesabları olmayan yeni layihədən başlayın. Bir terminalda tətbiqi işə salın.

```sh
npm run dev -- --hostname 127.0.0.1
```

Layihənin əsas qovluğunda ikinci terminal açın. Aşağıdakı **yerli sınaq əmrini** bir dəfə icra edin.

```sh
npm run bootstrap -- owner@salon.example "Salon sahibi"
```

1. [Yerli sınaq poçt qutusunu](http://127.0.0.1:54324) açın. Dəvət məktubundakı keçidə daxil olun. Ən azı 12 simvoldan ibarət, UTF-8 kodlaşdırmasında 72 baytı aşmayan unikal şifrə seçin. Sonra [hesaba daxil olun](http://127.0.0.1:3000/login).
2. **Ayarlar** bölməsində şirkətin adını, valyutanı və saat qurşağını seçin. Qiymətləri daxil etməzdən əvvəl valyutanı təyin edin. Sonradan valyutanı dəyişsəniz, cari qiymətlər yeni valyuta ilə göstəriləcək, məbləğlər məzənnəyə görə hesablanmayacaq.
3. **İstifadəçilər və icazələr → İstifadəçi dəvət et** seçin. Hər əməkdaşın iş e-poçt ünvanını daxil edin. Hər əməkdaşa bir və ya bir neçə filial təyin edin və fərdi icazələrini yoxlayın. Administratorun sessiyası açıq qalsın deyə əməkdaş hesabını başqa brauzer profilində sınayın.
4. Şifrəni bərpa etmək üçün giriş səhifəsində **Şifrəni unutmusunuz?** keçidini seçin. Son göndərilən məktubdan istifadə edin. E-poçt ünvanının sistemdə qeydiyyatda olub-olmadığını açıqlamamaq üçün tətbiq bütün müraciətlərə eyni cavabı göstərir.

İlk hesabı yaradan skript dəvətdən əvvəl Auth ayarlarını yoxlayır. Açıq qeydiyyat və ya anonim giriş aktivdirsə, e-poçtla giriş bağlıdırsa və ya layihədə artıq hesab varsa, skript dayanır. Verilənlər bazası da əvvəlcədən əməkdaş profilinin olmadığını yoxlayır. Hazır şifrə verilmir. Dəvət çatdığı halda hesaba daxil olmaq mümkün deyilsə, yenidən cəhd etməzdən əvvəl [dəvət probleminin həlli qaydasına](docs/operations.md#devet) baxın.

İşi bitirdikdə hesabdan çıxın. Next.js serverini Ctrl+C ilə dayandırın. Yerli xidmətlərə ehtiyac qalmadıqda `npx supabase@2.118.0 stop` əmrini icra edin.

## Gündəlik istifadə

| Tapşırıq | Görüləcək iş |
| --- | --- |
| Yeni filial açmaq | **Filiallar** bölməsində filial yaradın, əməkdaşları təyin edin və ilkin qalıqları mədaxil kimi qeydə alın. |
| Məhsul yaratmaq | **Kateqoriyalar** və **Ölçü vahidləri** bölmələrində uyğun qeydləri yaradın. **Məhsullar** bölməsində unikal SKU kodu və bir ölçü vahidinin alış qiymətini daxil edin. Məsələn, 250 ml məhsul 25 AZN-ə alınıbsa və stok ml ilə hesablanırsa, 1 ml üçün 0,10 AZN yazın. |
| Məhsul qəbul etmək və ya işlətmək | **Stok** bölməsində məhsulun sətrində **Dəyiş** düyməsini basın və ya **Stok hərəkətləri → Hərəkət əlavə et** seçin. Miqdarı müsbət rəqəmlə yazın. Qalığın artıb-azalmasını hərəkətin növü müəyyən edir. |
| Sayım fərqini düzəltmək | Yalnız fərqi daxil edin. Sistemdə 10 ədəd, sayımda 8 ədəd varsa, **Düzəliş (−)** seçin və 2 yazın. Düzəliş, silinmə, zədələnmə və son istifadə müddətinin bitməsi üçün səbəb göstərin. |
| Məhsulu başqa filiala göndərmək | **Filiallararası köçürmələr → Yeni köçürmə** seçin. Giriş icazəniz olan iki fərqli filialı, məhsulu və miqdarı göstərin, sonra köçürməni təsdiqləyin. Mədaxil və məxaric eyni köçürmə nömrəsi ilə qeydə alınır. Yalnız bir filiala çıxışı olan əməkdaş həmin filiala aid qeydi görür. |
| Yenidən sifariş vermək | **İcmal** səhifəsində **Stok xəbərdarlıqları** bölməsinə baxın. Sıfır qalıq məhsulun tükəndiyini göstərir. Müsbət qalıq minimum həddə bərabərdirsə və ya ondan aşağıdırsa, stok az hesab olunur. **Stok** bölməsində filial üzrə həddi dəyişin. Məhsulun ümumi həddinə qayıtmaq üçün filial üzrə həddi boş saxlayın. |
| Uçotu yoxlamaq | **Stok hərəkətləri** bölməsində miqdar, vaxt, əməkdaş və qeydləri yoxlayın. **Əməliyyat tarixçəsi** inzibati dəyişiklikləri də göstərir. Səhvi düzəltmək üçün yeni düzəliş qeydi yaradın. |

Miqdarı və vahidin alış qiymətini vergüldən sonra dörd rəqəmədək dəqiqliklə daxil etmək olar. Şirkət üzrə hər SKU üçün bir ölçü vahidi seçilir. Stok hərəkəti qeydə alındıqdan sonra həmin vahidi dəyişmək olmaz. Fərqli ölçü vahidi üçün yeni SKU yaradın. Məhsulun bir hissəsinin istifadəsi kəsr miqdarı ilə uçota alınır. Açılmış qabların ayrıca reyestri aparılmır.

Tarixçəni qorumaq üçün məhsul və filialları arxivləşdirin. Arxivə keçən qeydlər cari hesabatlardan çıxır. Buna görə əvvəlcə qalıqları yoxlayın.

**İcmal** bölməsində stokun dəyəri cari alış qiyməti ilə hesablanır. Hərəkətlərdə isə əməliyyat anındakı qiymət saxlanılır. Tarix aralığı son hərəkətlər və istifadə tezliyinə aiddir. Stok göstəriciləri cari vəziyyəti əks etdirir. Xəbərdarlıqlar hər məhsul və filial cütü üzrə hesablanır. Ən çox istifadə edilən məhsullar qeydə alınan istifadə sayına görə sıralanır, sərf olunan miqdar ayrıca göstərilir.

### CSV faylları

**Stok → İdxal et** seçin və məhsulları qəbul edən filialı göstərin. UTF-8 kodlaşdırmasında, sütunları vergül və ya nöqtəli vergüllə ayrılmış, ən çox 100 000 bayt həcmində fayl yükləyin. Başlıqdan əlavə 1–250 məlumat sətri ola bilər. Hər aktiv məhsulun SKU kodunu bir dəfə yazın. Miqdarı məhsulun ölçü vahidi ilə müsbət rəqəm kimi göstərin. Onluq ayırıcı kimi nöqtə və ya vergül işlədə bilərsiniz. Sütunları vergüllə ayırırsınızsa, onluq vergülü olan dəyəri qoşa dırnağa alın.

```csv
SKU,Miqdar
HC-001,8
TR-001,"175,25"
SK-001,20.5
```

Təsdiq pəncərəsində qəbul edən filialı və məhsul sayını yoxlayın. İdxal göstərilən miqdarları mövcud qalığa əlavə edir. Yeni məhsul yaratmır və əvvəlki qalığı əvəz etmir. Bir sətir səhvdirsə, fayldakı heç bir dəyişiklik saxlanılmır. Faylı yenidən idxal etsəniz, ikinci mədaxil yaranacaq. Bağlantı kəsilibsə, yeni idxala başlamazdan əvvəl **Stok hərəkətləri** bölməsini yoxlayın.

**İxrac et** düyməsi seçilmiş süzgəclərə uyğun bütün stok sətirlərini, o cümlədən digər səhifələrdəki qeydləri endirir. Maliyyə sütunları ayrıca icazə tələb edir. İxrac hesabatında mədaxil şablonundan daha çox sütun var. Bu hesabatla verilənlər bazasını bərpa etmək mümkün deyil.

## Giriş hüquqları

| Rol | İlkin icazələr |
| --- | --- |
| Baş administrator | Bütün filiallar, şirkət ayarları, əməkdaşların idarə edilməsi, bütün stok və kataloq əməliyyatları |
| Filial müdiri | Təyin edilmiş filialların stoku, hərəkətlər və köçürmələr, ümumi kataloqun idarə edilməsi, maliyyə məlumatları, tarixçə və ixrac |
| Əməkdaş | Təyin edilmiş filialların stokuna baxış, mədaxil və məxaric |
| Müşahidəçi | Təyin edilmiş filialların stokuna və hərəkət tarixçəsinə baxış |

Baş administratordan başqa bütün rollar üçün ayrı-ayrı icazələri vermək və ya ləğv etmək olar. Filialların və istifadəçilərin idarə edilməsi ayrı səlahiyyətlərdir. İstifadəçiləri idarə etmək icazəsi verilmiş şəxs yalnız öz səlahiyyətləri və filialları daxilində uyğun əməkdaş və müşahidəçi hesablarını idarə edə bilər. Heç kim öz icazələrini dəyişə bilməz.

İki administrator eyni profili redaktə edirsə, sistem yadda saxlayarkən profilin versiyasını yoxlayır. Başqa administrator artıq dəyişiklik edibsə, köhnə versiya saxlanılmır. Səhifəni yeniləyin, son dəyişiklikləri nəzərdən keçirin və lazım olan düzəlişi təkrar edin.

Hesab deaktiv ediləndə tətbiqə giriş dayandırılır. Hesab yenidən aktivləşdirildikdən sonra əvvəlki sessiyalar etibarsız qalır. Alış qiymətlərini və stokun ümumi dəyərini görmək üçün ayrıca maliyyə icazəsi tələb olunur. Məhsul yaratmaq hüququ olan, lakin qiymətləri görməyən əməkdaşın əlavə etdiyi məhsulun ilkin qiyməti sıfır olur. Hesabata əsaslanmazdan əvvəl səlahiyyətli əməkdaş qiyməti daxil etməlidir.

Server daxil edilən məlumatları və istifadəçinin kimliyini yoxlayır. Verilənlər bazasında sətir səviyyəsində təhlükəsizlik qaydaları (RLS) görünən qeydləri məhdudlaşdırır. Yazma icazələrini ayrıca verilənlər bazası funksiyaları yoxlayır. Məhsul kataloqu bütün şirkət üçün ortaqdır. Məhsulun adında, şəklində, təsvirində və qeydlərdə qiymət, başqa filiallara aid məxfi məlumat və şəxsi məlumat yerləşdirməyin. [Verilənlər bazasının sxemi və icazələr](docs/design.md) sənədinə baxın.

## Yoxlama

Eyni qovluqda tətbiqin buraxılış versiyasını hazırlamazdan əvvəl yerli Next.js serverini dayandırın.

```sh
npm run check
npm run build
npm start -- --hostname 127.0.0.1
```

`npm run check` marşrutların tip təriflərini yaradır, TypeScript və ESLint yoxlamalarını, həmçinin modul testlərini işə salır. Hazır versiyanı Auth üçün seçdiyiniz yerli ünvanda sınayın.

**Verilənlər bazası testlərini ayrıca** və yalnız miqrasiyaların tətbiq olunduğu müvəqqəti yerli Supabase mühitində işə salın. Testlər istifadəçilər, sessiyalar, filiallar və hərəkətlər yaradır. İlk administrator hesabını yaratmazdan əvvəl ayrıca sınaq mühiti hazırlayın. Saxlamaq istədiyiniz məlumatların olduğu bazada bu testləri işlətməyin. CLI-nin göstərdiyi birbaşa yerli PostgreSQL bağlantı sətrini şəxsi terminalınızda `PETAL_TEST_DATABASE_URL` mühit dəyişəninə təyin edin.

```sh
PETAL_TEST_DISPOSABLE=yes npm run test:db
```

Testlər müstəqil PostgreSQL bağlantıları vasitəsilə rollar və filiallar üzrə məhdudiyyətləri, tarixi qiymətlərin qorunmasını, təkrar sorğuları, eyni vaxtda aparılan stok əməliyyatlarını, icmal göstəricilərini və səhv CSV idxalının tam ləğvini yoxlayır. Dəvət və bərpa keçidlərini, hesabdan çıxışı, mobil formaları və giriş hüquqlarını brauzerdə də yoxlayın. [Qəbul meyarlarına](docs/acceptance.md) və [görülmüş işlərin qeydlərinə](docs/record.md) baxın.

## Yerləşdirmə və texniki xidmət

Serverdə Auth xidmətinin sazlanması, məktub şablonları, Vercel, miqrasiyalar, yarımçıq qalmış dəvətlər, ehtiyat nüsxələr və bərpa qaydaları [istismar təlimatında](docs/operations.md) göstərilib. Əvvəlcə ayrıca sınaq layihəsindən istifadə edin. Canlı mühitdə dəyişiklik etmək üçün açıq təsdiq tələb olunur.

Tətbiq kataloqu və cari stok məlumatlarını bütöv yükləyir. Axtarış və səhifələrə bölünmə brauzerdə, tarixçənin səhifələrə bölünməsi isə verilənlər bazasında aparılır. Kataloqu əhəmiyyətli dərəcədə böyütməzdən əvvəl bütün filial və məhsul cütlərinin sayını, cavabların həcmini və sürətini sınaq mühitində yoxlayın. Əməkdaşları dəvət etməzdən əvvəl məktubların çatdırılmasını, ehtiyat nüsxələri, xidmətin əlçatanlığını və giriş məhdudiyyətlərini yoxlayın.

Əlavə sənədlər üçün [məhsul tələblərinə](docs/requirements.md), [icra planına](docs/plan.md) və [proqramlaşdırma qaydalarına](AGENTS.md) baxın.
