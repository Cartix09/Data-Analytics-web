import type { ContentBundle } from "@/content/types";
import { LINKS, STUDENT_HUB_LINKS } from "./shared";

/**
 * Azerbaijani content collections. Same slugs, enums and structure as
 * `en.ts` (checked by e2e/i18n.spec.ts). Brand and product names stay in
 * their original form.
 */
export const azContent: ContentBundle = {
  courses: [
    {
      slug: "power-bi-pl-300",
      title: "Power BI Mastery",
      eyebrow: "Qrup proqramı · PL-300-ə uyğun",
      outcome: "Rəhbərlik iclaslarında istifadə olunan dashboard-lar qurun və eyni zamanda PL-300 imtahanına hazırlaşın.",
      level: "Intermediate",
      format: "Cohort",
      audience: "Both",
      durationLabel: "8 həftə",
      topics: ["Power BI", "DAX", "Modelləşdirmə", "Dashboard-lar"],
      heroH1: "Power BI Mastery: rəhbərlik iclaslarında istifadə olunan dashboard-lar.",
      heroSubhead:
        "Power BI-da məlumat modelləşdirməsi, DAX və dashboard dizaynı üzrə 8 həftəlik proqram. P&G-də biznes hesabatları quran analitik tərəfindən tədris olunur. PL-300 imtahanına uyğundur, amma əsas məqsəd real işdir.",
      outcomes: [
        "Qarışıq ixrac faylından təmiz ulduz sxemi qurmaq və bunun niyə vacib olduğunu izah etmək.",
        "Süzgəclər və kontekst dəyişəndə də düzgün işləyən DAX ölçüləri yazmaq.",
        "Konkret bir biznes sualına əvvəldən axıradək cavab verən dashboard-lar hazırlamaq.",
        "Power BI-ı SQL mənbələrinə qoşmaq və giriş məlumatlarını düzgün idarə etməklə avtomatik yenilənməni qurmaq.",
        "Sətir səviyyəsində təhlükəsizlik tətbiq etmək ki, hər auditoriya yalnız ona aid məlumatı görsün.",
        "PL-300 imtahanına hər cavabın niyə düzgün olduğunu anlayaraq girmək.",
      ],
      audienceFor: [
        "Power BI üzrə strukturlaşdırılmış, praktik yol axtaran analitiklər və BI developerlər.",
        "Microsoft PL-300 imtahanına hazırlaşan işləyən mütəxəssislər.",
        "Hesabatlarını özləri idarə etmək istəyən maliyyə, əməliyyat və təchizat mütəxəssisləri.",
        "Real məlumatlara yaxın nümunələrlə portfolio quran, sahəsini dəyişənlər.",
      ],
      audienceNotFor: [
        "İş görmədən tez sertifikat almaq istəyənlər.",
        "Fabric üzrə məlumat mühəndisliyini dərindən öyrənmək istəyən mühəndislər.",
        "Məlumat modelləşdirməsi olmadan yalnız Excel təlimi istəyən komandalar.",
      ],
      curriculum: [
        {
          week: 1,
          title: "Əsaslar və analitik düşüncə",
          goals: [
            "Alətə keçməzdən əvvəl biznes sualını dəqiq müəyyən etmək.",
            "Mənbədən dashboard-a qədər məlumat axınını xəritələmək.",
            "Səliqəli Power BI iş mühiti qurmaq.",
          ],
          deliverable: "Yekun dashboard-unuz üçün bir səhifəlik tapşırıq təsviri.",
        },
        {
          week: 2,
          title: "Məlumat modelləşdirməsi və ulduz sxemi",
          goals: [
            "Fakt və ölçü cədvəllərini layihələndirmək.",
            "Düz cədvəl modelləşdirməsinin tələlərindən qaçmaq.",
            "Süzgəclər altında düzgün işləyən əlaqələr qurmaq.",
          ],
          deliverable: "Ölçülər üçün hazır modelləşdirilmiş məlumat dəsti.",
        },
        {
          week: 3,
          title: "DAX dərindən",
          goals: [
            "Sətir kontekstini və süzgəc kontekstini başa düşmək.",
            "CALCULATE ilə ölçüləri inamla yazmaq.",
            "Etibarlı zaman analitikası şablonları qurmaq.",
          ],
          deliverable: "Təkrar istifadə oluna bilən ölçülər kitabxanası.",
        },
        {
          week: 4,
          title: "Qərarlar üçün vizual dizayn",
          goals: [
            "Suala cavab verən vizualları seçmək.",
            "Düzülüş, iyerarxiya və sıxlıq qaydalarını tətbiq etmək.",
            "Auditoriyanın real istifadə etdiyi cihaz üçün dizayn etmək.",
          ],
          deliverable: "Həmkarlar tərəfindən rəy verilmiş dashboard maketi.",
        },
        {
          week: 5,
          title: "Real məlumatlara qoşulma",
          goals: [
            "SQL Server, Postgres və Excel mənbələrinə qoşulmaq.",
            "İdarə olunan giriş məlumatları ilə planlı yenilənmə qurmaq.",
            "Modeli səliqəli saxlamaq üçün parametrlər və dataflow-lardan istifadə etmək.",
          ],
          deliverable: "Canlı mənbədən yenilənən dashboard.",
        },
        {
          week: 6,
          title: "Sətir səviyyəsində təhlükəsizlik və dərc etmə",
          goals: [
            "Müxtəlif auditoriyalar üçün sətir səviyyəsində təhlükəsizliyi qurmaq.",
            "Hesabatı iş sahəsində dərc etmək və rolları təyin etmək.",
            "Növbəti analitik üçün modeli sənədləşdirmək.",
          ],
          deliverable: "Dərc olunmuş, qorunan hesabat.",
        },
        {
          week: 7,
          title: "Yekun layihənin qurulması",
          goals: [
            "Modeli, ölçüləri və vizualları bir araya gətirmək.",
            "Real biznes problemi üzərində təkmilləşdirmə aparmaq.",
            "Təlimçinin rəylərini nəzərə almaq.",
          ],
          deliverable: "Yekun Power BI dashboard-unuz.",
        },
        {
          week: 8,
          title: "PL-300-ə hazırlıq və növbəti addımlar",
          goals: [
            "Bacarıqlarınızı PL-300 imtahan məqsədləri ilə uyğunlaşdırmaq.",
            "PL-300 formatında suallarla məşq etmək.",
            "Analitik kimi növbəti 90 gününüzü planlaşdırmaq.",
          ],
          deliverable: "Hazırlıq planı və portfolioya hazır dashboard.",
        },
      ],
      capstone:
        "Real biznes məlumatlarına yaxın dəst üzərində qurulmuş tam Power BI dashboard-u: modelləşdirilmiş, ölçüləri yazılmış, qorunan və portfolio təqdimatına hazır.",
      cadence: [
        "Alish ilə həftəlik canlı dərs (90 dəqiqə).",
        "Hər həftənin əvvəlində yazılı videodərslər.",
        "Hər cümə rəy və suallar üçün açıq saatlar.",
        "Müzakirə və qarşılıqlı rəy üçün qrupa məxsus məkan.",
        "Bütün canlı dərslər yazılır və qrup üçün əlçatan olur.",
      ],
      prerequisites: [
        "Excel düsturları və pivot cədvəlləri ilə rahat işləmək.",
        "Biznes hesabatlarının əsas anlayışları ilə tanışlıq.",
        "Power BI Desktop işləyən noutbuk (Windows və ya Mac-da Windows virtual maşını).",
      ],
      tools: ["Power BI Desktop", "SQL (yalnız oxuma girişi verilir)", "Excel"],
      pricingNote: "Qrupun qiyməti müraciətdən sonra bildirilir. Ödəniş planları mövcuddur.",
      differentiators: [
        { title: "Real məlumatlara yaxın dəstlər.", body: "Tapşırıqlar səliqəli nümunə fayllar deyil, işdə rastlaşdığınız qarışıq ixraclar üzərində qurulur." },
        { title: "Həftəlik rəy.", body: "İşiniz yalnız sonda deyil, hər həftə təlimçi tərəfindən yoxlanılır." },
        { title: "Avtomatlaşdırma daxildir.", body: "Yenilənmə, gateway-lər və planlaşdırma keçilir. Bir çox PL-300 kursu bunları buraxır." },
        { title: "İş üçün hazırlanıb.", body: "Yekun layihə işə götürən menecerə və ya rəhbərinizə göstərə biləcəyiniz portfolio işidir." },
      ],
      faq: [
        {
          q: "Proqram PL-300 imtahanına uyğundurmu?",
          a: "Bəli. Tədris proqramı PL-300 imtahanının bütün məqsədlərini əhatə edir, 8-ci həftə isə tamamilə imtahana hazırlığa həsr olunub. Diqqət real işə yönəlib, imtahana hazırlıq bunun nəticəsidir.",
        },
        {
          q: "Əvvəlcədən Power BI təcrübəsi lazımdırmı?",
          a: "Xeyr. Excel ilə rahat işləmək və məlumat modelləşdirməsini öyrənməyə hazır olmaq kifayətdir. Əsaslardan başlayıb tez bir zamanda modelləşdirmə və DAX-a keçirik.",
        },
        {
          q: "Canlı dərsi buraxsam nə olacaq?",
          a: "Bütün dərslər yazılır və 24 saat ərzində qrupla paylaşılır. Açıq saatlar da yazılır.",
        },
        {
          q: "Kursun haqqını işəgötürənim ödəyə bilərmi?",
          a: "Bəli. Qeydiyyatdan sonra kompensasiya üçün təqdim edə biləcəyiniz ətraflı hesab-faktura və bir səhifəlik proqram təsviri alırsınız.",
        },
        {
          q: "Sertifikat verilirmi?",
          a: "Bəli. Tədris proqramını tamamlayıb yekun layihəni təqdim etdikdə ANLYTICS bitirmə sertifikatı alırsınız.",
        },
        {
          q: "Hansı avadanlıq və proqram təminatı lazımdır?",
          a: "Power BI Desktop işləyən noutbuk: Windows və ya Parallels kimi Windows virtual maşını olan Mac. Böyük modellər üçün 16 GB RAM tövsiyə olunur.",
        },
        {
          q: "Fərdi tempdə versiyası varmı?",
          a: "Fərdi tempdə versiya planlaşdırılır. Tədris proqramını tələbələrin canlı rəyləri ilə təkmilləşdirmək üçün əvvəlcə qrup formatı keçirilir.",
        },
        {
          q: "Geri ödəniş qaydası necədir?",
          a: "Qrup başladıqdan sonra 14 gün ərzində, ilk canlı dərsdən çoxunda iştirak etməmisinizsə, tam geri ödəniş edilir. Ətraflı məlumat qeydiyyat zamanı təqdim olunur.",
        },
      ],
      published: true,
      available: true,
      featured: true,
      order: 1,
    },
    {
      slug: "sql-for-analysts",
      title: "Analitiklər üçün SQL",
      eyebrow: "Fərdi temp",
      outcome: "Məlumat komandasını gözləmədən lazım olan məlumatı özünüz çıxarın, formalaşdırın və yoxlayın.",
      level: "Beginner",
      format: "Self-paced",
      audience: "Both",
      durationLabel: "6 həftə, fərdi temp",
      topics: ["SQL", "Məlumat modelləşdirməsi", "Analitika"],
      heroH1: "Analitiklər üçün SQL: lazım olan məlumatı lazım olan anda əldə edin.",
      heroSubhead:
        "Analitiklərin iş axınları əsasında qurulmuş praktik SQL kursu: sorğu yazın, məlumatı formalaşdırın və yoxlayın, ayrıca müraciət göndərmədən.",
      outcomes: [
        "Real analitik sxemlər üzərində SQL oxumaq və yazmaq.",
        "JOIN-lardan, pəncərə funksiyalarından və CTE-lərdən inamla istifadə etmək.",
        "Çıxardığınız məlumata güvənməzdən əvvəl onu yoxlamaq.",
        "Qeyri-müəyyən biznes suallarını SQL-ə çevirmək.",
      ],
      audienceFor: [
        "Məlumat komandasını gözləməkdən yorulan analitiklər.",
        "Sorğularını özləri yazmaq istəyən Power BI və Tableau istifadəçiləri.",
        "Məlumatlara müstəqil çıxış istəyən əməliyyat və maliyyə mütəxəssisləri.",
      ],
      audienceNotFor: [
        "Performans optimallaşdırması axtaran verilənlər bazası administratorları.",
        "İstehsal məlumat axınları quran mühəndislər.",
      ],
      curriculum: [],
      capstone:
        "Nümunə məlumat anbarı üzərində JOIN-lar, CTE-lər və pəncərə funksiyaları ilə yazılmış, əvvəldən axıradək yoxlanılmış sorğular toplusu.",
      cadence: [
        "Bütün dərslər əvvəldən əlçatandır.",
        "Təlimçi ilə aylıq qrup açıq saatları.",
        "Kurs materiallarına ömürlük giriş.",
      ],
      prerequisites: ["Cədvəllərlə rahat işləmək.", "Əvvəlcədən SQL biliyi tələb olunmur."],
      tools: ["Postgres və ya SQL Server (sınaq mühiti verilir)"],
      pricingNote: "Qiymət qəbul açıldıqda elan olunacaq.",
      differentiators: [],
      faq: [],
      published: true,
      available: false,
      featured: true,
      order: 2,
    },
    {
      slug: "python-for-analysts",
      title: "Analitiklər üçün Python",
      eyebrow: "Fərdi temp",
      outcome: "Proqram mühəndisi olmadan təkrarladığınız işləri avtomatlaşdırın.",
      level: "Intermediate",
      format: "Self-paced",
      audience: "Both",
      durationLabel: "6 həftə, fərdi temp",
      topics: ["Python", "pandas", "Avtomatlaşdırma"],
      heroH1: "Analitiklər üçün Python: təkrarladığınız işləri avtomatlaşdırın.",
      heroSubhead:
        "Analitiklər üçün fokuslu Python kursu: pandas, skriptlər, planlı tapşırıqlar və hesabatların öz-özünə işləməsi üçün lazım olan qədər mühəndislik.",
      outcomes: [
        "Məlumat işi üçün Python-da rahat oxumaq və yazmaq.",
        "pandas ilə məlumat dəstlərini təmizləmək, yenidən formalaşdırmaq və yoxlamaq.",
        "Hesabatları avtomatik hazırlayan skriptləri planlaşdırmaq.",
        "Python-u SQL, Excel və Power BI mənbələrinə qoşmaq.",
      ],
      audienceFor: [
        "Excel və Power BI istifadə edən və təkrarlanan addımları avtomatlaşdırmaq istəyən analitiklər.",
        "Analitika mühəndisliyinə keçid edən məlumat analitikləri.",
      ],
      audienceNotFor: ["Təcrübəli proqram mühəndisləri.", "Cədvəllərlə heç işləməmiş yeni başlayanlar."],
      curriculum: [],
      capstone:
        "Tam avtomatlaşdırma: SQL-dən məlumat oxuyan, pandas ilə emal edən və yenilənmiş hesabatı cədvəl üzrə təqdim edən Python skripti.",
      cadence: ["Bütün dərslər əvvəldən əlçatandır.", "Təlimçi ilə aylıq qrup açıq saatları."],
      prerequisites: ["Excel və əsas məlumat işi ilə rahat işləmək.", "Əvvəlcədən Python biliyi tələb olunmur."],
      tools: ["Python 3", "pandas", "Jupyter və ya VS Code"],
      pricingNote: "Qiymət qəbul açıldıqda elan olunacaq.",
      differentiators: [],
      faq: [],
      published: true,
      available: false,
      order: 3,
    },
    {
      slug: "dashboard-design-studio",
      title: "Dashboard Dizaynı Studiyası",
      eyebrow: "Seminar",
      outcome: "Nümayiş üçün deyil, qərar üçün hazırlanmış dashboard-lar.",
      level: "Intermediate",
      format: "Cohort",
      audience: "Both",
      durationLabel: "3 həftəlik seminar",
      topics: ["Dashboard dizaynı", "Vizuallaşdırma"],
      heroH1: "Dashboard Dizaynı Studiyası: nümayiş üçün deyil, qərar üçün dizayn.",
      heroSubhead:
        "Düzülüş, vizual iyerarxiya və hesabatı qərar alətinə çevirən dizayn seçimləri üzrə fokuslu seminar.",
      outcomes: [
        "Düzülüş, iyerarxiya və sıxlıq qaydalarını inamla tətbiq etmək.",
        "Hər sual üçün düzgün qrafiki seçmək.",
        "Mövcud dashboard-ları təhlil edib yenidən dizayn etmək.",
      ],
      audienceFor: [
        "Dashboard qura bilən və onların daha aydın oxunmasını istəyən analitiklər.",
        "Dashboard-larından rəhbərliyin həqiqətən istifadə etməsini istəyən BI developerlər.",
      ],
      audienceNotFor: [],
      curriculum: [],
      capstone: "Öz işinizdən yenidən dizayn edilmiş və yekun müzakirədə təhlil olunan dashboard.",
      cadence: ["Üç həftəlik canlı seminar.", "Təlimçi və həmkarlarla təhlil sessiyaları."],
      prerequisites: ["Sadə Power BI və ya Tableau dashboard-larını rahat qurmaq."],
      tools: ["Power BI və ya Tableau"],
      pricingNote: "Qiymət qəbul açıldıqda elan olunacaq.",
      differentiators: [],
      faq: [],
      published: true,
      available: false,
      order: 4,
    },
    {
      slug: "reporting-automation",
      title: "Hesabatların Avtomatlaşdırılması",
      eyebrow: "Fərdi temp",
      outcome: "Əl ilə hazırlanan bazar ertəsi hesabatını öz-özünə işləyən prosesə çevirin.",
      level: "Intermediate",
      format: "Self-paced",
      audience: "Both",
      durationLabel: "4 həftə, fərdi temp",
      topics: ["Avtomatlaşdırma", "Power BI", "Power Automate", "Python"],
      heroH1: "Hesabatların Avtomatlaşdırılması: əl ilə hazırlanan hesabatdan planlı yenilənməyə.",
      heroSubhead:
        "Təkrarlanan hesabatları maliyyə və uyğunluq komandalarının ehtiyac duyduğu audit izi ilə planlı axınlara çevirmək üzrə praktik kurs.",
      outcomes: [
        "İlk növbədə hansı hesabatları avtomatlaşdırmağı müəyyən etmək.",
        "Power BI, Power Automate və Python-u ən uyğun olduğu yerdə birləşdirmək.",
        "Giriş məlumatları və xətaların düzgün idarəsi ilə yenilənmə cədvəli qurmaq.",
        "Növbəti analitikin dəstəkləyə bilməsi üçün axını sənədləşdirmək.",
      ],
      audienceFor: [
        "Hər həftə eyni hesabatı hazırlamağa saatlar sərf edən analitiklər.",
        "Hesabatların öz-özünə işləməsini istəyən maliyyə və əməliyyat komandaları.",
      ],
      audienceNotFor: ["İstehsal səviyyəli ETL platformaları quran məlumat mühəndisləri."],
      curriculum: [],
      capstone: "Sənədləşdirilmiş, əvvəldən axıradək təhvil verilən avtomatlaşdırılmış hesabat axını.",
      cadence: ["Bütün dərslər əvvəldən əlçatandır.", "Aylıq açıq saatlar."],
      prerequisites: ["Power BI və ya əsas SQL ilə rahat işləmək."],
      tools: ["Power BI", "Power Automate", "Python (istəyə bağlı)"],
      pricingNote: "Qiymət qəbul açıldıqda elan olunacaq.",
      differentiators: [],
      faq: [],
      published: true,
      available: false,
      featured: true,
      order: 5,
    },
    {
      slug: "corporate-analytics-training",
      title: "Korporativ Analitika Təlimi",
      eyebrow: "Komandalar üçün",
      outcome: "Komandanızı artıq istifadə etdiyi alətlər üzrə, məlumatlarınıza uyğunlaşdırılmış proqramla inkişaf etdirin.",
      level: "Beginner",
      format: "Hybrid",
      audience: "B2B",
      durationLabel: "Fərdi, 4-12 həftə",
      topics: ["Power BI", "SQL", "Hesabatlar", "Seminarlar"],
      heroH1: "Korporativ Analitika Təlimi: komandanız və məlumatlarınız üçün hazırlanır.",
      heroSubhead:
        "Power BI, SQL və hesabat prosesləri sizin məlumatlarınız üzərində, sizə uyğun qrafiklə və aydın komanda nəticələri ilə tədris olunur.",
      outcomes: [
        "Komanda daxilində vahid analitika səviyyəsi.",
        "Öz məlumat dəstləriniz üzərində praktik təlim.",
        "Proqramdan sonra komandanın təkrar istifadə edəcəyi sənədləşdirilmiş yanaşmalar.",
      ],
      audienceFor: [
        "Məlumat, analitika, maliyyə və əməliyyat rəhbərləri.",
        "Analitika komandası quran və ya böyüdən BI menecerləri.",
      ],
      audienceNotFor: ["Fərdi öyrənənlər. Onlar üçün açıq kurslara baxın."],
      curriculum: [],
      capstone: "Komanda tərəfindən öz məlumatlarınız üzərində qurulan dashboard və ya hesabat prosesi.",
      cadence: [
        "Yerində, məsafədən və ya hibrid dərslər.",
        "Qrupun ölçüsü komandanıza uyğunlaşdırılır.",
        "Tədris proqramı tanışlıq zəngi zamanı müəyyənləşdirilir.",
      ],
      prerequisites: ["Layihənin həcmi müəyyən edilərkən razılaşdırılır."],
      tools: ["Power BI", "SQL", "Excel", "Python (istəyə bağlı)"],
      pricingNote: "Hər layihə üçün ayrıca hesablanır. Müzakirə üçün konsultasiya təyin edin.",
      differentiators: [],
      faq: [],
      published: true,
      available: true,
      order: 6,
    },
  ],

  services: [
    {
      slug: "dashboard-builds",
      title: "Dashboard-ların qurulması",
      summary: "Rəhbərliyinizin verməli olduğu qərar ətrafında hazırlanan Power BI dashboard-ları.",
      outcomes: [
        "Rəhbərliyin iclaslarda real istifadə etdiyi dashboard.",
        "Komandanızın genişləndirə biləcəyi təmiz semantik model.",
        "Növbəti analitikin izləyə biləcəyi sənədləşmə.",
      ],
      deliverables: [
        "Tanışlıq və qərarların xəritələnməsi seminarı.",
        "Ulduz sxemli məlumat modeli.",
        "Sətir səviyyəsində təhlükəsizliyi olan işlək dashboard.",
        "Təhvil sənədləri və 30 günlük dəstək.",
      ],
      icon: "chart",
    },
    {
      slug: "reporting-automation",
      title: "Hesabatların avtomatlaşdırılması",
      summary: "Əl ilə hazırlanan təkrarlanan hesabatların audit izi olan planlı axınlara çevrilməsi.",
      outcomes: [
        "Hər həftə hesabat hazırlığına sərf olunan saatlar komandaya qayıdır.",
        "Hesabatlar son tarixə görə deyil, cədvəl üzrə yenilənir.",
        "Maliyyə və uyğunluq komandalarının güvənə biləcəyi audit izi.",
      ],
      deliverables: [
        "Mövcud hesabat prosesinin auditi.",
        "Uyğun gələn alətlə avtomatlaşdırma: Power BI, Power Automate və ya Python.",
        "Giriş məlumatları və xətaların idarəsi ilə planlı yenilənmə.",
        "Komandanız üçün iş təlimatı.",
      ],
      icon: "gear",
    },
    {
      slug: "analytics-audit",
      title: "Analitika auditi",
      summary: "Yeni alətlərə pul xərcləməzdən əvvəl hesabat sisteminizin aydın xəritəsi və prioritetləşdirilmiş plan.",
      outcomes: [
        "Mövcud hesabat sisteminizin aydın mənzərəsi.",
        "Nəyi düzəltmək və nədən imtina etmək lazım olduğunun prioritet siyahısı.",
        "Daha çox, yoxsa daha az alətə ehtiyacınız olduğuna dair açıq rəy.",
      ],
      deliverables: [
        "Maraqlı tərəflərlə müsahibələr və hesabatların inventarı.",
        "Prioritetləşdirilmiş tövsiyələrlə nəticələr hesabatı.",
        "Səy, risk və təsir qiymətləndirməsi olan yol xəritəsi.",
        "Tətbiq üçün istəyə bağlı növbəti layihə.",
      ],
      icon: "search",
    },
    {
      slug: "corporate-training",
      title: "Korporativ təlimlər",
      summary: "Power BI, SQL və hesabat prosesləri sizin məlumatlarınız üzərində, sizə uyğun qrafiklə tədris olunur.",
      outcomes: [
        "Komanda daxilində vahid analitika səviyyəsi.",
        "Məlumat dəstlərinizə uyğunlaşdırılmış praktik təlim.",
        "Komandanın təkrar istifadə edəcəyi yanaşmalar və şablonlar.",
      ],
      deliverables: [
        "Tədris proqramını razılaşdırmaq üçün zəng.",
        "Fərdi seminar proqramı (4-12 həftə).",
        "Komanda tərəfindən hazırlanan yekun layihə.",
        "İstəyə bağlı davamlı açıq saatlar.",
      ],
      icon: "team",
    },
  ],

  engagementModels: [
    {
      title: "Sabit həcmli layihə",
      body: "Dashboard, avtomatlaşdırılmış hesabat və ya audit kimi bir müəyyən nəticə. Aydın həcm, sabit qiymət, sabit müddət.",
    },
    {
      title: "Aylıq dəstək",
      body: "Daxildə təcrübəli analitiki olmayan komandalar üçün davamlı analitika dəstəyi. Həftəlik prioritetlər, aylıq nəticələr.",
    },
    {
      title: "Təlim layihəsi",
      body: "Komandanız üçün öz məlumatlarınız üzərində Power BI, SQL və ya hesabat proseslərinə dair strukturlaşdırılmış proqram.",
    },
  ],

  stacks: ["Power BI", "SQL Server", "Postgres", "Snowflake", "BigQuery", "Excel", "Power Automate", "Python", "Azure"],

  method: [
    {
      number: "01",
      title: "Audit",
      body: "Məlumatları, hesabatları və onların dəstəklədiyi qərarları xəritələyirik. Bir şey qurmazdan əvvəl problemləri adlandırırıq.",
    },
    {
      number: "02",
      title: "Model",
      body: "Əvvəlcə semantik qatı layihələndiririk: təmiz ulduz sxemləri, aydın adlandırılmış ölçülər və vahid həqiqət mənbəyi.",
    },
    {
      number: "03",
      title: "Qurulum",
      body: "Dashboard-ları məlumat ətrafında deyil, qərar ətrafında qururuq. Hər vizual bir suala cavab verir.",
    },
    {
      number: "04",
      title: "Avtomatlaşdırma",
      body: "Yenilənmələri və yoxlamaları planlaşdırırıq ki, analitiklər vaxtlarını hesabat yığmağa deyil, təhlilə sərf etsinlər.",
    },
  ],

  founder: {
    name: "Alish Niftaliyev",
    shortRole: "Procter & Gamble-da Expert Data Analyst · PL-300 təlimçisi və mentoru",
    linkedin: LINKS.founderLinkedin,
    bioParagraphs: [
      "Alish Niftaliyev Procter & Gamble-da Expert Data Analyst və tələb planlaşdırıcısıdır. Burada dünyanın ən böyük istehlak malları şirkətlərindən biri üçün dashboard-lar və hesabat prosesləri qurur. Hər gün Power BI, SQL və Python ilə işləyir: təchizat məlumatlarını modelləşdirir, təkrarlanan hesabatları avtomatlaşdırır və cədvəlləri qərarlara çevirir.",
      "P&G-dən kənarda Alish PL-300 təlimçisi və mentorudur. Onun tədrisi məlumat anbarı texnologiyaları və genişmiqyaslı məlumat toplanması üzrə doktorluq tədqiqatlarına, yəni dashboard-ları etibarlı edən təmələ əsaslanır. ANLYTICS bu işi bir araya gətirir: analitikanı praktikada olduğu kimi öyrənmək üçün məkan və işin düzgün görülməsini istəyən komandalar üçün dashboard və hesabatlar hazırlayan konsaltinq.",
    ],
    credentials: [
      "Expert Data Analyst və tələb planlaşdırıcısı, Procter & Gamble",
      "PL-300 (Power BI Data Analyst Associate) təlimçisi və mentoru",
      "Gündəlik alətlər: Power BI, SQL, Python",
      "Doktorluq tədqiqatı: məlumat anbarı texnologiyaları və məlumat toplama sistemləri",
      "İxtisas sahələri: dashboard-lar, hesabatların avtomatlaşdırılması, tələbin planlaşdırılması, biznes hesabatları",
    ],
    beliefs: [
      { title: "Bəzək deyil, qərar.", body: "Heç bir qərarı dəyişməyən dashboard sadəcə slayddır." },
      { title: "Əvvəl model, sonra vizual.", body: "Təmiz semantik qat hər dəfə ağıllı qrafikdən üstündür." },
      { title: "Avtomatlaşdırma gigiyenadır.", body: "Əl ilə hazırlanan hesabatlar onu hazırlayan komanda üçün daimi xərcdir." },
      {
        title: "Konkret olun.",
        body: "\"Gəlir artdı\" marketinqdir. \"Həftəlik proqnoz kənarlaşması 12%-dən 4%-ə endi\" isə analitikadır.",
      },
      { title: "İstifadə etdiyimizi öyrədirik.", body: "Yalnız real biznes hesabatlarında tətbiq etdiyimiz üsulları öyrədirik." },
    ],
    quote:
      "İşdə qurduğumuz dashboard-lar əslində qərarlardır. Tədris də eyni sənətdir: praktik, düzgün modelləşdirilmiş və bazar ertəsi səhərinə hazır.",
  },

  faq: {
    home: [
      {
        q: "ANLYTICS kimlər üçündür?",
        a: "İki qrup üçün. Dashboard qurulmasına, hesabatların avtomatlaşdırılmasına, analitika auditinə və ya komandasının Power BI üzrə təliminə ehtiyacı olan şirkətlər üçün. Və praktik Power BI, SQL və Python təlimi istəyən analitika, maliyyə, əməliyyat və təchizat mütəxəssisləri üçün.",
      },
      {
        q: "Analitika komandamızı daxildə öyrədə bilərsinizmi?",
        a: "Bəli. Korporativ təlim hər komanda üçün ayrıca hazırlanır: tədris proqramı məlumat dəstlərinizə, hesabat dövriyyənizə və rəhbərliyinizin verməli olduğu qərarlara uyğunlaşdırılır. Konsultasiya təyin edin, proqramın əsas xətlərini təqdim edək.",
      },
      {
        q: "Kursları kim tədris edir?",
        a: "Procter & Gamble-da Expert Data Analyst və PL-300 təlimçisi Alish Niftaliyev. Hər kursda real biznes hesabatlarında tətbiq olunan üsullardan istifadə edilir.",
      },
      {
        q: "Sertifikat verilirmi?",
        a: "Qrup proqramlarında tədris proqramını və yekun layihəni bitirdikdən sonra bitirmə sertifikatı verilir. Fərdi tempdə kurslarda sertifikat son dərsdən sonra verilir.",
      },
      {
        q: "Kurslar qrup formatındadır, yoxsa fərdi tempdə?",
        a: "Hər ikisi var. Power BI Mastery canlı dərsləri və müəyyən başlama tarixi olan qrup formatında keçirilir. Analitiklər üçün SQL və Python kursları fərdi tempdədir.",
      },
      {
        q: "Qeydiyyatdan keçmiş tələbələr dərslərə necə daxil olur?",
        a: "Qeydiyyatdan keçmiş tələbələr e-poçtlarına göndərilən təhlükəsiz linklə tədris portalına daxil olur və qeydiyyatlarına daxil olan modulları görürlər. Canlı dərslər və tapşırıqlar Microsoft Teams və Google Classroom vasitəsilə aparılır.",
      },
    ],
    consulting: [
      {
        q: "Tipik layihə nə qədər çəkir?",
        a: "Dashboard qurulması adətən 4-8 həftə, hesabatların avtomatlaşdırılması 3-6 həftə, audit isə 2-3 həftə çəkir. Aylıq dəstək hər ay davam edir.",
      },
      {
        q: "NDA imzalayırsınızmı?",
        a: "Bəli. Həssas məlumatlar, hesabatlar və ya daxili proseslərlə bağlı layihələrdə hər hansı materiala baxmazdan əvvəl NDA imzalaya bilərik.",
      },
      {
        q: "Məsafədən, yoxsa yerində?",
        a: "Əsasən məsafədən. Real fayda verdiyi hallarda başlanğıc seminarları və təlimlər yerində keçirilə bilər.",
      },
      {
        q: "Ödəniş necə aparılır?",
        a: "Əvvəlcə işin həcmi müəyyən edilir, sonra ölçüsünə, təcililiyinə və mürəkkəbliyinə görə qiymət verilir. Həcm razılaşdırıldıqdan sonra ödəniş hesab-faktura və ya bank köçürməsi ilə aparılır.",
      },
      {
        q: "Məlumatlarımız qarışıqdırsa nə olacaq?",
        a: "Adətən elə olur. Hər layihə auditlə başlayır: məlumatların üzərində iş tələb olunacağını gözləyir və bunu plana daxil edirik.",
      },
      {
        q: "Qurulumla yanaşı komandamızı da öyrədə bilərsinizmi?",
        a: "Bəli. Əksər layihələrə təhvil və sənədləşmə daxildir. Tam korporativ təlim ayrıca planlaşdırılır.",
      },
    ],
  },

  resources: {
    categories: [
      { slug: "power-bi", label: "Power BI", description: "Modelləşdirmə, DAX, dashboard-lar." },
      { slug: "sql", label: "SQL", description: "Sorğular, JOIN-lar, yoxlama." },
      { slug: "python", label: "Python", description: "pandas, avtomatlaşdırma, skriptlər." },
      { slug: "design", label: "Dashboard dizaynı", description: "Düzülüş, iyerarxiya, sıxlıq." },
      { slug: "automation", label: "Avtomatlaşdırma", description: "Yenilənmə, cədvəllər, axınlar." },
      { slug: "career", label: "Karyera", description: "PL-300, portfolio, müsahibələr." },
    ],
    posts: [
      {
        title: "PL-300 imtahanına praktik bələdçi",
        category: "career",
        description: "İmtahan nələri əhatə edir, gündəlik hesabat işi ilə harada üst-üstə düşür və harada düşmür.",
        status: "coming-soon",
      },
      {
        title: "Həmişə düzgün işləyən DAX ölçüləri: şablonlar toplusu",
        category: "power-bi",
        description: "Süzgəc konteksti, zaman analitikası və istisna hallar altında etibarlı qalan DAX şablonları.",
        status: "coming-soon",
      },
      {
        title: "Əl ilə hazırlanan bazar ertəsi hesabatından imtina",
        category: "automation",
        description: "Həftəlik hesabatın planlı axına çevrilməsinin əvvəl və sonra nümunəsi.",
        status: "coming-soon",
      },
      {
        title: "Məşğul analitiklər üçün ulduz sxemləri",
        category: "power-bi",
        description: "Fakt cədvəlləri, ölçü cədvəlləri və düz məlumatların tələləri haqqında qısa bələdçi.",
        status: "coming-soon",
      },
      {
        title: "Həqiqətən istifadə edəcəyiniz dörd SQL pəncərə funksiyası",
        category: "sql",
        description: "ROW_NUMBER, RANK, LAG və SUM OVER: hər birinin həll etdiyi analitik problemlərlə.",
        status: "coming-soon",
      },
      {
        title: "Qərar üçün dashboard dizaynı",
        category: "design",
        description: "Auditoriya məşğul rəhbər olduqda düzülüş, iyerarxiya və sıxlıq üçün qısa yanaşma.",
        status: "coming-soon",
      },
    ],
  },

  studentHub: {
    googleClassroomUrl: STUDENT_HUB_LINKS.googleClassroomUrl,
    teamsSessions: [
      { day: "Şənbə 12:00", label: "Həftəlik canlı dərs", url: STUDENT_HUB_LINKS.teams[0] },
      { day: "Bazar 12:00", label: "Həftəlik canlı dərs", url: STUDENT_HUB_LINKS.teams[1] },
      { day: "Çərşənbə axşamı 19:00", label: "Həftəlik canlı dərs", url: STUDENT_HUB_LINKS.teams[2] },
    ],
    availabilitySlots: [
      "Bazar ertəsi, axşam",
      "Çərşənbə axşamı, axşam",
      "Çərşənbə, axşam",
      "Cümə axşamı, axşam",
      "Cümə, axşam",
      "Şənbə 12:00",
      "Bazar 12:00",
    ],
    materials: [
      {
        title: "Power BI quraşdırma bələdçisi",
        description: "Power BI Desktop-u quraşdırın, daxil olun və ilk nümunə məlumat dəstinizi qoşun.",
        url: STUDENT_HUB_LINKS.materials[0],
        tag: "Quraşdırma",
      },
      {
        title: "PL-300 hazırlıq siyahısı",
        description: "PL-300 imtahanının hər məqsədi praktik bacarıqla və onun öyrənildiyi həftə ilə uyğunlaşdırılıb.",
        url: STUDENT_HUB_LINKS.materials[1],
        tag: "İmtahana hazırlıq",
      },
      {
        title: "Dashboard dizaynı yoxlama siyahısı",
        description: "Düzülüş, iyerarxiya və sıxlıq: hesabatı qərar alətinə çevirən kiçik seçimlər.",
        url: STUDENT_HUB_LINKS.materials[2],
        tag: "Dizayn",
      },
    ],
  },
};
