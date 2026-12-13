# Verilənlər bazasının quruluşu və giriş hüquqları

## Təhlükəsizlik sərhədləri

Next.js e-poçt və şifrə ilə girişi, dəvətləri və şifrənin bərpasını Supabase Auth vasitəsilə idarə edir. Sessiya kukiləri `HttpOnly` atributu ilə saxlanılır. Brauzerdə işləyən JavaScript onların məzmununu oxuya bilmir. Server məlumat göndərməzdən əvvəl istifadəçinin kimliyini təsdiqləyir. PostgreSQL istifadəçinin profilini, sessiyasını və müvafiq filiala təyinatını yenidən yoxlayır. Profilə bağlanmamış və ya deaktiv edilmiş hesabların girişi rədd edilir.

Auth xidmətində açıq qeydiyyat bağlı qalır. Texniki məsul şəxs ilk dəvət olunmuş baş administratoru birdəfəlik əmrlə təyin edir. Ortaq şifrə və əvvəlcədən verilmiş giriş məlumatları yoxdur.

Adi verilənlər bazası əməliyyatları üçün daxil olmuş istifadəçinin sessiyası ilə işləyən Supabase bağlantısından istifadə edilir. Yüksək səlahiyyətli açar yalnız serverdən dəvət göndərmək və ilk baş administratoru yaratmaq üçün tələb olunur.

`public` sxemindəki RPC funksiyaları çağıran istifadəçinin səlahiyyətləri ilə işləyir. Əsas cədvəllər və yüksək səlahiyyət tələb edən, konkret məqsədlə məhdudlaşdırılmış funksiyalar API-yə açıq olmayan `petal` sxemində yerləşir. Sətir səviyyəsində təhlükəsizlik qaydaları (RLS) oxuna bilən qeydləri məhdudlaşdırır. Tətbiq rollarına cədvəlləri birbaşa dəyişmək icazəsi verilmir. Yüksək səlahiyyətli funksiyalarda `search_path` sabitdir. Funksiyalar yazmazdan əvvəl icazələri yoxlayır, dəyişikliyi və onun tarixçə qeydini eyni tranzaksiyada saxlayır.

## Məlumatların quruluşu

- **Şirkət və əməkdaşlar.** Şirkətin yeganə qeydində görünən adı, ISO valyuta kodu və IANA saat qurşağı saxlanılır. Əməkdaş profilləri `auth.users` qeydlərinə istinad edir. Təyinatlar əməkdaşları bir və ya bir neçə filialla əlaqələndirir. Fərdi icazələr rolun ilkin icazələrini dəyişə bilər.
- **Filiallar və kataloq.** Hər filialın adı, ünvanı, əlaqə məlumatları və aktivlik vəziyyəti var. Kateqoriyalar və ölçü vahidləri ortaq kataloqa aiddir. Hər məhsul kateqoriya və ölçü vahidinə istinad edir. SKU kodu böyük və kiçik hərf fərqi nəzərə alınmadan unikal olmalıdır. Məhsula istəyə görə yalnız səlahiyyətli istifadəçilər üçün əlçatan şəkil əlavə edilir. Alış qiymətləri ümumi kataloq məlumatlarından ayrıca saxlanılır.
- **Qalıqlar və hədlər.** Hər filial və məhsul cütü üçün bir qalıq və istəyə görə ayrıca minimum hədd müəyyən edilir. Qalıq qeydi yoxdursa, miqdar sıfır sayılır. Filial üçün ayrıca hədd qoyulmayıbsa, məhsulun ümumi həddi tətbiq olunur. Sıfır qalıq **Tükənib**, minimum həddi aşmayan müsbət qalıq **Az qalıb**, həddən yuxarı miqdar isə **Stokda var** kimi göstərilir.
- **Sorğular və stok hərəkətləri.** Əməkdaş və sorğu identifikatorlarının cütü eyni sorğunun təkrar icrasının qarşısını alır. Hərəkət qeydində filial, əməkdaş, məhsul, artım və ya azalma miqdarı, vaxt, səbəb və köçürmə zamanı hər iki qeydi birləşdirən identifikator saxlanılır. Hərəkətlər dəyişdirilə bilməz. Hərəkət anındakı alış qiymətləri üçün ayrıca maliyyə icazəsi yoxlanılır.
- **Əməliyyat tarixçəsi.** Hər qeyddə əməliyyatı aparan şəxs, əməliyyat, vaxt, aidiyyəti qeyd və lazım olduqda filial göstərilir. Ümumi tarixçə bildirişlərinə pul məbləğləri daxil edilmir.

## İcazələr

Baş administrator bütün səlahiyyətlərə malikdir. Filial müdiri təyin olunduğu filiallarda stoka baxa, məhsulu stoka əlavə edə, stokdan çıxara və köçürə bilər. O, ümumi kataloqda məhsul yarada, redaktə edə və arxivləşdirə, maliyyə məlumatlarına və əməliyyat tarixçəsinə baxa, hesabatları ixrac edə bilər. Əməkdaş stoka baxa, stoka əlavə edə və stokdan çıxara bilər. Müşahidəçinin baxış icazəsi var.

Fərdi qaydalar hər bir hüquqa ayrıca icazə verir və ya onu qadağan edir. Şirkət ayarlarını dəyişmək və baş administrator rolunu təyin etmək yalnız baş administratorun səlahiyyətindədir. İstifadəçiləri idarə etmək hüququ verilmiş digər şəxslər öz səlahiyyətlərini və filial əhatəsini aşan icazə verə, öz hüquqlarını dəyişə və ya administratorları idarə edə bilməzlər. Filialların idarə edilməsi şirkət səviyyəli ayrıca icazədir. Stok əməliyyatları üçün filial təyinatı ayrıca yoxlanılır. Məhsul məlumatlarına baxış hüququ maliyyə məlumatlarını görmək hüququ vermir.

Əməkdaş profili hər dəyişdikdə onun `revision` nömrəsi artır. Saxlama zamanı sorğudakı versiya cari versiya ilə uyğun gəlmirsə, sorğu rədd edilir. Beləliklə, köhnə forma ilə son rol dəyişikliyini geri qaytarmaq və ya deaktiv hesabı səhvən aktivləşdirmək mümkün olmur. Hesabın aktivlik vəziyyəti dəyişəndə əvvəlki sessiyalar etibarsız olur.

## Stok hərəkətinin qeydə alınması

Miqdar və alış qiymətləri `numeric(16,4)` kimi saxlanılır. Ötürülərkən dəqiqliyin itməməsi üçün onluq dəyərlər mətn şəklində verilir. Hər əməliyyatda sistem aidiyyəti filiallar üzrə icazələri, filialların və məhsulun aktivliyini yoxlayır. Eyni qalığa təsir edən yazma əməliyyatları üçün sətirlər sabit ardıcıllıqla kilidlənir. Miqdar çatmırsa, məxaric rədd edilir.

Hərəkət qeydləri, həmin andakı alış qiymətləri, yeni qalıqlar və əməliyyat tarixçəsi bir tranzaksiyada saxlanılır. Hər hansı addım uğursuz olarsa, bütün dəyişikliklər geri qaytarılır. Eyni əməkdaş eyni identifikator və məzmunla sorğunu təkrarladıqda sistem əvvəlki uğurlu nəticəni qaytarır. Eyni identifikatorla başqa məzmun göndərildikdə sorğu rədd edilir.

CSV idxalında mövcud SKU kodlarına aid bütün mədaxillər yoxlanılır və bir tranzaksiyada qeydə alınır. Məhsullar və filiallar silinmədən arxivləşdirilir. Məhsul üzrə ilk hərəkət qeydə alındıqdan sonra onun ölçü vahidini dəyişmək və ya istifadə edilmiş vahidi yenidən müəyyən etmək qadağandır.
