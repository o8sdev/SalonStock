# Məhsula qoyulan tələblər

Petal gözəllik salonları şəbəkəsinin əməkdaşlarına növbə ərzində üç suala cavab tapmağa kömək edir. Bu filialda hansı məhsuldan nə qədər qalıb? Hansı məhsulları yenidən sifariş etmək lazımdır? Stokda dəyişikliyi kim edib?

Bütün filiallar eyni məhsul kataloqundan istifadə edir. Şirkətin səlahiyyətli şəxsləri əməkdaşları dəvət edir və giriş hüquqlarını idarə edirlər. İnterfeys yalnız Azərbaycan dilində, latın qrafikası ilə təqdim olunur. İlkin valyuta Azərbaycan manatı (AZN), saat qurşağı isə `Asia/Baku` olaraq seçilir.

## Rollar və vəzifələr

- **Baş administrator** şirkətin ayarlarını dəyişir, filialları yaradır və arxivləşdirir, əməkdaşları dəvət edir, onlara filial və rol təyin edir, fərdi icazələri dəyişir, hesabları deaktiv edir və bütün əməliyyatların tarixçəsinə baxır.
- **Filial müdiri** təyin olunduğu filialları izləyir, ümumi kataloqu idarə edir, minimum stok hədlərini müəyyənləşdirir, məhsul qəbul edir, filiallar arasında köçürmə aparır, sayım fərqlərini araşdırır, stokun dəyərini yoxlayır və hesabatları ixrac edir.
- **Əməkdaş** məhsulu adına, SKU koduna və ya barkoduna görə tapır, kəsr miqdarları da daxil olmaqla mədaxil və sərfiyyatı qeydə alır, təyin olunduğu filialların stok xəbərdarlıqlarını görür.
- **Müşahidəçi** stoka və hərəkət tarixçəsinə baxır. Fərdi icazələrlə konkret əməliyyatlara giriş verilə və ya ləğv edilə bilər.

## Əsas iş prosesləri

**İcmal** səhifəsi stokun cari ümumi dəyərini, aktiv məhsul və filialların sayını, az qalan və tükənmiş məhsulları, filiallar üzrə stokun dəyərini, son hərəkətləri və ən çox istifadə edilən məhsulları göstərir. Filial süzgəci göstəriciləri seçilən filiala uyğunlaşdırır. Tarix aralığı keçmiş əməliyyatların göstəricilərinə tətbiq olunur.

**Stok** bölməsində filial, kateqoriya, marka və stok vəziyyəti üzrə süzgəclər, həmçinin CSV idxalı və ixracı olmalıdır. **Məhsullar** bölməsində məhsulun adı, unikal SKU kodu, istəyə görə barkodu və şəkli, markası, kateqoriyası, ölçü vahidi, vahidin alış qiyməti, təsviri, ilkin minimum həddi, aktivlik vəziyyəti, yaradılma və yenilənmə vaxtları saxlanılır. Kataloqda axtarış, sıralama, süzgəclər və səhifələrə bölünmə nəzərdə tutulur. **Kateqoriyalar** və **Ölçü vahidləri** ayrıca idarə edilir.

**Stok hərəkətləri** vasitəsilə məhsulun qəbulu, sərfiyyatı, stokdan silinməsi, geri qaytarılması, sayım fərqinin düzəldilməsi, zədələnməsi və istifadə müddətinin bitməsi qeydə alınır. Düzəliş və silinmə zamanı səbəb göstərmək məcburidir. **Filiallararası köçürmələr** bölməsində hər köçürmə üçün eyni identifikatorla iki əlaqəli qeyd yaradılır. Biri göndərən filialın məxaricini, digəri qəbul edən filialın mədaxilini göstərir.

Hər dəyişiklik və inzibati əməliyyat üzrə məsul şəxs məlum olmalıdır. **Əməliyyat tarixçəsi** qorunmalı, məhsul və ya filial arxivləşdirildikdə əvvəlki qeydlər saxlanılmalıdır. Əməkdaş telefonda bir əllə stok hərəkətini qeydə ala bilməlidir.

## Əhatə dairəsi

Tətbiq bir şirkətin daxili istifadəsi üçündür. Açıq qeydiyyat, bir neçə şirkətin eyni sistemdə idarə edilməsi, abunə haqqının hesablanması, müştərilərin qəbula yazılması və ödənişlər bu layihəyə daxil deyil. Nümunə məlumatlar yalnız hazırlama və sınaq mühitində istifadə olunur. Əvvəlki SQLite tətbiqindən avtomatik köçürmə nəzərdə tutulmur. Hər SKU üzrə miqdar və qismən sərfiyyat bir ölçü vahidi ilə uçota alınır. Bu versiyada açılmış qabların ayrıca reyestri aparılmır.
