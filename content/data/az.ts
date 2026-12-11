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
  ],

  services: [
    {
      slug: "bi-dashboards",
      title: "Biznes analitikası və dashboard-lar",
      summary: "Rəhbərliyə performansın vahid və ardıcıl mənzərəsini verən Power BI dashboard-ları və idarəetmə hesabatları.",
      problems: [
        "İdarəetmə görüşləri kimin rəqəmlərinin düzgün olduğu barədə mübahisə ilə başlayır.",
        "Mövcud dashboard-lar yavaşdır, qarışıqdır və ya nadir hallarda açılır.",
        "Hər şöbə öz KPI-larını ayrı faylda izləyir.",
      ],
      outcomes: [
        "Rəhbərlik görüşləri üçün performansın etibarlı vahid mənzərəsi.",
        "Şöbələr arasında eyni KPI tərifləri.",
        "Komandanızın sıfırdan başlamadan genişləndirə biləcəyi dashboard-lar.",
      ],
      deliverables: [
        "Tələblərin və qərarların müəyyənləşdirilməsi üzrə seminar.",
        "Ulduz sxemli məlumat modeli.",
        "Sətir səviyyəsində təhlükəsizliyi olan işlək dashboard.",
        "Təhvil sənədləri və 30 günlük dəstək.",
      ],
      icon: "chart",
    },
    {
      slug: "reporting-automation",
      title: "Hesabatların avtomatlaşdırılması",
      summary: "Təkrarlanan Excel hesabatları cədvəl üzrə yenilənmələrlə əvəz olunur, komanda rəqəmləri yığmaq əvəzinə onları təhlil edir.",
      problems: [
        "Analitiklər hər həftənin bir hissəsini ixrac, köçürmə və uzlaşdırmaya sərf edir.",
        "Bir nəfər olmayanda hesabatlar gecikir və ya səhvlərlə gəlir.",
        "Bir neçə mənbə oxunmazdan əvvəl əl ilə birləşdirilir.",
      ],
      outcomes: [
        "Təkrarlanan hesabatların hazırlanmasına daha az vaxt.",
        "Son tarixə görə deyil, cədvəl üzrə yenilənən hesabatlar.",
        "Maliyyə və uyğunluq komandalarının etibar edə biləcəyi yoxlama izi.",
      ],
      deliverables: [
        "Mövcud hesabat prosesinin auditi.",
        "Power BI, Power Automate və ya Python ilə, hansı uyğundursa, avtomatlaşdırma.",
        "Giriş məlumatları və xətaların idarəsi ilə cədvəl üzrə yenilənmə.",
        "Komandanız üçün iş təlimatı.",
      ],
      icon: "gear",
    },
    {
      slug: "financial-commercial",
      title: "Maliyyə və kommersiya analitikası",
      summary: "Biznesin harada plandan irəlidə, harada geridə olduğunu göstərən büdcə, gəlirlilik və satış hesabatları.",
      problems: [
        "Büdcə və faktiki göstəricilər hər ay əl ilə yenidən hazırlanır.",
        "Məhsul, müştəri və ya kanal üzrə gəlirliliyi görmək çətindir.",
        "Satış hədəfləri və faktiki nəticələr ayrı sistemlərdədir.",
      ],
      outcomes: [
        "Əl ilə konsolidasiya olmadan aylıq büdcə və faktiki müqayisəsi.",
        "Məhsul, müştəri və region üzrə aydın gəlir və marja mənzərəsi.",
        "Satış performansının hədəflərlə bir yerdə izlənməsi.",
      ],
      deliverables: [
        "Büdcə və faktiki müqayisəli maliyyə performansı dashboard-u.",
        "Məhsul, müştəri və kanal üzrə gəlir və gəlirlilik təhlili.",
        "Hədəflərə qarşı satış performansı hesabatları.",
        "Maliyyə ilə razılaşdırılmış KPI tərifləri.",
      ],
      icon: "finance",
    },
    {
      slug: "supply-chain-operations",
      title: "Təchizat zənciri və əməliyyat analitikası",
      summary: "Gündəlik tələb planlaşdırması təcrübəsinə əsaslanan ehtiyat, tələb və çatdırılma hesabatları.",
      problems: [
        "Ehtiyat səviyyələri, proqnozlar və çatdırılmalar ayrı cədvəllərdə izlənir.",
        "Proqnoz dəqiqliyi müzakirə olunur, amma ardıcıl ölçülmür.",
        "Xidmət problemləri müştərilər onları görəndən sonra üzə çıxır.",
      ],
      outcomes: [
        "Ehtiyat və xidmət səviyyələri bir yerdə görünür.",
        "Proqnoz dəqiqliyi hər dövrdə eyni üsulla ölçülür.",
        "Ehtiyat riskləri və gecikən çatdırılmalar barədə daha erkən xəbərdarlıq.",
      ],
      deliverables: [
        "Ehtiyatın və məhsul mövcudluğunun monitorinqi.",
        "Tələbin planlaşdırılması və proqnoz dəqiqliyi hesabatları.",
        "Çatdırılma və logistika performansı dashboard-u.",
        "Əməliyyat komandası ilə razılaşdırılmış səmərəlilik KPI-ları.",
      ],
      icon: "supply",
    },
    {
      slug: "analytics-advisory",
      title: "Məlumat modelləşdirməsi və analitika məsləhəti",
      summary: "Yeni alətlərə xərc çəkməzdən əvvəl hesabat mühitinizin müstəqil qiymətləndirilməsi və praktik plan.",
      problems: [
        "Power BI hesabatları yavaşdır, kövrəkdir və ya dəyişdirmək çətindir.",
        "Hansı məlumat dəstinin əsas mənbə olduğunu heç kim dəqiq bilmir.",
        "Yeni alətlər aydın səbəb olmadan nəzərdən keçirilir.",
      ],
      outcomes: [
        "Mövcud hesabat mühitinizin aydın mənzərəsi.",
        "Nəyin düzəldilməli, nəyin ləğv edilməli olduğunun prioritet siyahısı.",
        "Daha çox, yoxsa daha az alətə ehtiyacınız olduğu barədə səmimi rəy.",
      ],
      deliverables: [
        "Maraqlı tərəflərlə müsahibələr və hesabatların inventarı ilə hesabat auditi.",
        "Power BI semantik modelinin və məlumat keyfiyyətinin qiymətləndirilməsi.",
        "Analitika arxitekturası üzrə tövsiyələr.",
        "Səy, risk və təsir qiymətləndirməsi ilə yol xəritəsi.",
      ],
      icon: "search",
    },
    {
      slug: "corporate-training",
      title: "Korporativ təlimlər",
      summary: "Biznes komandaları üçün öz iş prosesləriniz və ssenariləriniz əsasında qurulan Power BI və analitika təlimləri.",
      problems: [
        "Komanda hər hesabat üçün bir və ya iki nəfərdən asılıdır.",
        "Bacarıqlar çox fərqlidir, ona görə hər şöbə hesabatları fərqli qurur.",
        "Əvvəlki təlimlərdə heç kimin tətbiq edə bilmədiyi ümumi nümunələr istifadə olunub.",
      ],
      outcomes: [
        "Komanda daxilində vahid analitika səviyyəsi.",
        "Kənar məsləhətçilərdən daha az asılılıq.",
        "Komandanızın təkrar istifadə edəcəyi yanaşmalar və şablonlar.",
      ],
      deliverables: [
        "Tədris proqramını razılaşdırmaq üçün ilkin zəng.",
        "Fərdi seminar proqramı (4 ilə 12 həftə).",
        "Ssenariləriniz üzrə şöbələrə xüsusi seminarlar.",
        "Komandanın hazırladığı yekun layihə.",
      ],
      icon: "team",
    },
  ],

  problems: [
    {
      title: "Hesabatların hazırlanması günlərlə çəkir",
      body: "Təkrarlanan hesabatlar bir neçə ixracdan əl ilə yığılır, ona görə rəqəmlər gec gəlir və onları təhlil etməyə az vaxt qalır.",
    },
    {
      title: "Şöbələr fərqli rəqəmlər təqdim edir",
      body: "Maliyyə, satış və əməliyyat KPI-ları öz üsulları ilə hesablayır, görüşlər isə qərarla deyil, uzlaşdırma ilə başlayır.",
    },
    {
      title: "Performansın vahid mənzərəsi yoxdur",
      body: "Nəticələr fayllar və sistemlər arasında səpələnib, rəhbərlik bütün biznesi bir yerdə görə bilmir.",
    },
    {
      title: "Planlaşdırma cədvəllərdə aparılır",
      body: "Proqnozlar və büdcələr yalnız bir nəfərin tam başa düşdüyü kövrək iş kitablarında saxlanılır.",
    },
    {
      title: "Heç kimin açmadığı dashboard-lar",
      body: "Hesabatlar insanların verməli olduğu qərarlara deyil, mövcud məlumatlara görə qurulub.",
    },
    {
      title: "Hesabatlar bir nəfərdən asılıdır",
      body: "Bilik bir analitikdə və ya podratçıda cəmlənib, bu da hər dəyişikliyi ləng və riskli edir.",
    },
  ],

  functions: [
    {
      key: "executive",
      label: "Rəhbərlik",
      question: "Biznes plana nisbətən necə gedir və harada müdaxilə etməliyik?",
      challenges: [
        "Hər şöbə performans məlumatlarını fərqli formatda göndərir.",
        "Aylıq görüşlərin vaxtı rəqəmlərin uzlaşdırılmasına gedir.",
        "Gəliri, xərcləri və xidmət səviyyəsini birləşdirən vahid mənzərə yoxdur.",
      ],
      solutions: [
        "Razılaşdırılmış şirkət KPI-ları üzərində qurulan vahid rəhbərlik dashboard-u.",
        "Avtomatlaşdırılmış aylıq idarəetmə hesabatı.",
        "Şirkət səviyyəsindən region və biznes bölməsinə qədər detallaşdırma.",
      ],
      deliverables: ["Rəhbərlik KPI dashboard-u", "İdarəetmə hesabatları paketi", "KPI tərifləri sənədi"],
      services: ["bi-dashboards", "reporting-automation"],
    },
    {
      key: "finance",
      label: "Maliyyə",
      question: "Büdcəyə uyğun gedirikmi və xərcləri, gəlirliliyi nə müəyyən edir?",
      challenges: [
        "Büdcə və faktiki göstəricilər hər ay əl ilə konsolidasiya olunur.",
        "Xərc kateqoriyaları müəssisələr üzrə fərqli kodlaşdırılır.",
        "Pul vəsaitləri və debitor borcları tədbir görmək üçün çox gec nəzərdən keçirilir.",
      ],
      solutions: [
        "Büdcə kənarlaşması və əməliyyat xərcləri dashboard-ları.",
        "Maliyyə sistemlərindən avtomatlaşdırılmış ay sonu hesabatları.",
        "Məhsul, müştəri və kanal üzrə gəlirlilik təhlili.",
      ],
      deliverables: ["Büdcə və faktiki dashboard-u", "Əməliyyat xərcləri təhlili", "Pul vəsaitləri və debitor borclarının monitorinqi"],
      services: ["financial-commercial", "reporting-automation"],
    },
    {
      key: "sales",
      label: "Satış və kommersiya",
      question: "Hədəflərə çatırıqmı və artımı hansı məhsullar, regionlar və müştərilər təmin edir?",
      challenges: [
        "Hədəflər və faktiki nəticələr ayrı sistemlərdədir.",
        "Regionlar statik cədvəllərdə müqayisə olunur.",
        "Məhsul və müştəri gəlirliliyini görmək çətindir.",
      ],
      solutions: [
        "Hədəflərə qarşı izlənən satış performansı dashboard-u.",
        "Detallaşdırma ilə region və kanal müqayisələri.",
        "Məhsul və müştəri performansı təhlili.",
      ],
      deliverables: ["Satış hədəflərinin izlənməsi", "Regional performans hesabatı", "Məhsul və müştəri təhlili"],
      services: ["financial-commercial", "bi-dashboards"],
    },
    {
      key: "supply",
      label: "Təchizat zənciri",
      question: "Doğru ehtiyat doğru yerdədirmi və proqnozlarımız nə qədər dəqiqdir?",
      challenges: [
        "Ehtiyat, proqnoz və çatdırılma məlumatları ayrı fayllardadır.",
        "Proqnoz dəqiqliyi hər dövrdə fərqli ölçülür.",
        "Ehtiyat riskləri xidmət səviyyəsi artıq düşəndən sonra görünür.",
      ],
      solutions: [
        "Ehtiyatın və ehtiyat örtüyünün monitorinqi.",
        "Məhsul və məntəqə üzrə proqnoz dəqiqliyinin izlənməsi.",
        "Erkən xəbərdarlıqlarla çatdırılma performansı hesabatları.",
      ],
      deliverables: ["Ehtiyat dashboard-u", "Proqnoz dəqiqliyi hesabatı", "Çatdırılma performansı icmalı"],
      services: ["supply-chain-operations", "reporting-automation"],
    },
    {
      key: "operations",
      label: "Əməliyyatlar",
      question: "Gündəlik əməliyyatlarda vaxtı və xərci harada itiririk?",
      challenges: [
        "Əməliyyat KPI-ları hər məntəqədən əl ilə toplanır.",
        "Gecikmələr yalnız ay sonunda nəzərə çarpır.",
        "Məntəqələr həcmi və icra müddətini fərqli ölçür.",
      ],
      solutions: [
        "Vahid təriflərlə məntəqə səviyyəsində əməliyyat dashboard-ları.",
        "Vaxtında icra və icra müddətinin izlənməsi.",
        "Sifariş başına xərc və səmərəlilik təhlili.",
      ],
      deliverables: ["Əməliyyat KPI dashboard-u", "Məntəqələrin müqayisə hesabatı", "Səmərəlilik təhlili"],
      services: ["supply-chain-operations", "bi-dashboards"],
    },
    {
      key: "bi",
      label: "Biznes analitikası (BI)",
      question: "BI mühitimiz etibarlıdırmı və biznes ona güvənirmi?",
      challenges: [
        "Planlaşdırılmış yenilənmələr heç kimin xəbəri olmadan uğursuz olur.",
        "Eyni məlumat dəstinin bir neçə versiyası istifadə olunur.",
        "Hesabatlar yavaşdır və onları dəyişmək çətindir.",
      ],
      solutions: [
        "Hesabat auditi və semantik modelin qiymətləndirilməsi.",
        "Əsas mənbələr üzrə məlumat keyfiyyəti yoxlamaları.",
        "Yenilənmələrin monitorinqi və idarəetmə qaydaları.",
      ],
      deliverables: ["Hesabat auditi", "Semantik modelin yenidən qurulması", "Məlumat keyfiyyətinin monitorinqi"],
      services: ["analytics-advisory", "reporting-automation"],
    },
    {
      key: "training",
      label: "Korporativ təlimlər",
      question: "Komandalarımız öz hesabatlarını qura və idarə edə bilirmi?",
      challenges: [
        "Hesabatlar bir və ya iki mütəxəssisdən asılıdır.",
        "Şöbələr arasında bacarıqlar çox fərqlidir.",
        "Ümumi kurslar gündəlik işə keçmədi.",
      ],
      solutions: [
        "Öz iş prosesləriniz üzərində qurulan Power BI təlimi.",
        "Şöbələrə xüsusi seminarlar.",
        "Komandanın istifadə etməyə davam etdiyi şablonlar və standartlar.",
      ],
      deliverables: ["Fərdi təlim proqramı", "Komandanın yekun layihəsi", "Təkrar istifadə olunan hesabat şablonları"],
      services: ["corporate-training"],
    },
  ],

  engagementModels: [
    {
      title: "Sabit həcmli layihə",
      body: "Dashboard, avtomatlaşdırılmış hesabat və ya audit kimi bir müəyyən nəticə. Aydın həcm, sabit qiymət, sabit müddət.",
      bestFor: "Aydın sonu olan konkret dashboard, hesabat və ya qiymətləndirmə.",
    },
    {
      title: "Aylıq dəstək",
      body: "Daxildə təcrübəli analitiki olmayan komandalar üçün davamlı analitika dəstəyi. Həftəlik prioritetlər, aylıq nəticələr.",
      bestFor: "Tam ştatlı işçi götürmədən davamlı analitika dəstəyinə ehtiyacı olan şirkətlər.",
    },
    {
      title: "Təlim layihəsi",
      body: "Komandanız üçün öz məlumatlarınız üzərində Power BI, SQL və ya hesabat proseslərinə dair strukturlaşdırılmış proqram.",
      bestFor: "Öz hesabat bacarıqlarını quran komandalar.",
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
      "P&G-dən kənarda Alish PL-300 təlimçisi və mentorudur. Onun tədrisi məlumat anbarı texnologiyaları və genişmiqyaslı məlumat toplanması üzrə doktorluq tədqiqatlarına, yəni dashboard-ları etibarlı edən təmələ əsaslanır. ANLYTICS bu işi bir araya gətirir: işin düzgün görülməsini istəyən komandalar üçün dashboard və hesabatlar hazırlayan konsaltinq və analitikanı praktikada olduğu kimi öyrənmək üçün məkan.",
    ],
    credentials: [
      "Expert Data Analyst və tələb planlaşdırıcısı, Procter & Gamble",
      "PL-300 (Power BI Data Analyst Associate) təlimçisi və mentoru",
      "Gündəlik alətlər: Power BI, SQL, Python",
      "Doktorluq tədqiqatı: məlumat anbarı texnologiyaları və məlumat toplama sistemləri",
      "İxtisas sahələri: dashboard-lar, hesabatların avtomatlaşdırılması, tələbin planlaşdırılması, biznes hesabatları",
    ],
    qualifications: [],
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

  training: {
    benefits: [
      {
        title: "Komanda üzrə daha güclü Power BI bacarıqları",
        body: "Biznes istifadəçiləri etibar etdikləri hesabatları yalnız oxumağı deyil, qurmağı və idarə etməyi öyrənir.",
      },
      {
        title: "Daxili hesabat bacarığı",
        body: "Komandanız kənar layihəni gözləmədən yeni suallara cavab verə bilir.",
      },
      {
        title: "Məsləhətçilərdən daha az asılılıq",
        body: "Gündəlik dəyişikliklər və yeni hesabatlar daxildə qalır, kənar dəstək isə həqiqətən lazım olan işlər üçün saxlanılır.",
      },
      {
        title: "Vahid analitika prosesləri",
        body: "Ortaq modelləşdirmə yanaşmaları, adlandırma qaydaları və şablonlar şöbələr arasında hesabatları ardıcıl saxlayır.",
      },
      {
        title: "Öz ssenariləriniz üzrə təlim",
        body: "Tapşırıqlar biznes proseslərinizi izləyir və qaydalarınız icazə verdikdə öz məlumatlarınızdan istifadə edir.",
      },
    ],
    topics: [
      { title: "Biznes komandaları üçün Power BI", body: "Məlumatların hazırlanması, modelləşdirmə, DAX ölçüləri və hesabat dizaynı, hər rolun ehtiyac duyduğu dərinlikdə." },
      { title: "Uyğun olduqda SQL və Python", body: "Verilənlər bazaları və təkrarlanan məlumat tapşırıqları ilə işləyən analitiklər üçün sorğular və avtomatlaşdırma." },
      { title: "İş prosesləriniz üzrə təlim", body: "Komandanızın bu gün apardığı hesabat prosesi ətrafında, mənbə məlumatlarından hazır hesabata qədər qurulan dərslər." },
      { title: "Şöbə seminarları", body: "Maliyyə, satış, təchizat zənciri və ya əməliyyat komandaları üçün istifadə etdikləri hesabatlar üzrə fokuslu dərslər." },
    ],
    formats: [
      { title: "Məsafədən, yerində və ya qarışıq", body: "Komandanın iş həftəsinə uyğun planlaşdırılan canlı dərslər." },
      { title: "4 ilə 12 həftəlik proqramlar", body: "Komandanın başlanğıc səviyyəsinə uyğun, həftəlik təcrübə ilə strukturlaşdırılmış proqram." },
      { title: "Real iş üzrə yekun layihə", body: "Komanda istifadə etməyə davam edəcəyi dashboard və ya hesabat prosesi quraraq təlimi bitirir." },
      { title: "İstəyə görə məsləhət saatları", body: "Komanda öyrəndiklərini tətbiq edərkən əlavə dəstək." },
    ],
    steps: [
      { number: "01", title: "Əhatə", body: "Məqsədləri, rolları, alətləri və başlanğıc səviyyəni razılaşdırmaq üçün komanda rəhbəri ilə zəng." },
      { number: "02", title: "Dizayn", body: "İş prosesləriniz ətrafında qurulan, ssenariləriniz üzrə tapşırıqları olan tədris proqramı." },
      { number: "03", title: "Tədris", body: "Praktik məşğələ və həftəlik tapşırıqlarla canlı dərslər." },
      { number: "04", title: "Tətbiq", body: "Bacarıqların istifadədə qalması üçün komandanın yekun layihəsi, şablonlar və sənədlər." },
    ],
  },

  caseStudies: [],
  testimonials: [],

  faq: {
    home: [
      {
        q: "ANLYTICS nə ilə məşğul olur?",
        a: "ANLYTICS analitika konsaltinq şirkətidir. Power BI dashboard-ları qurur, təkrarlanan hesabatları avtomatlaşdırır, mövcud BI mühitlərini qiymətləndirir və biznes komandalarını öyrədirik. Fərdi analitiklər üçün peşəkar kurslar da təşkil edirik.",
      },
      {
        q: "ANLYTICS kimlər üçündür?",
        a: "Əsasən şirkətlər üçün: daxili analitika komandası olmayan kiçik və orta müəssisələr, həmçinin konkret layihə üçün əlavə analitika təcrübəsinə ehtiyacı olan iri təşkilatlar. Fərdi mütəxəssislər Power BI, SQL və Python kurslarımıza qoşula bilər.",
      },
      {
        q: "Layihə necə başlayır?",
        a: "Həll etmək istədiyiniz problem barədə qısa zənglə. Sonra iş başlamazdan əvvəl əhatə, müddət və qiymət təklif edirik.",
      },
      {
        q: "Analitika komandamızı daxildə öyrədə bilərsinizmi?",
        a: "Bəli. Korporativ təlim hər komanda üçün ayrıca hazırlanır: tədris proqramı iş proseslərinizə, hesabat dövriyyənizə və rəhbərliyinizin verməli olduğu qərarlara uyğunlaşdırılır. Ətraflı məlumat korporativ təlimlər səhifəsindədir.",
      },
      {
        q: "Kursları kim tədris edir?",
        a: "Procter & Gamble-da Expert Data Analyst və PL-300 təlimçisi Alish Niftaliyev. Hər kursda real biznes hesabatlarında tətbiq olunan üsullardan istifadə edilir.",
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
      {
        q: "Başlamaq üçün bizdən nə lazımdır?",
        a: "Problemin qısa təsviri, aid olan hesabat və ya məlumatlardan nümunə və sizin tərəfdən bir əlaqə şəxsi. Hər hansı material paylaşmazdan əvvəl NDA imzalaya bilərik.",
      },
    ],
    training: [
      {
        q: "Təlimdə öz məlumatlarımızdan istifadə etmək olarmı?",
        a: "Bəli, məlumat qaydalarınız icazə verdikdə. Əks halda proseslərinizi əks etdirən real nümunə məlumatlar hazırlayırıq.",
      },
      {
        q: "Təlim kimlər üçündür?",
        a: "Maliyyə, satış, təchizat zənciri, əməliyyat və HR komandaları, həmçinin analitiklər və BI komandaları üçün. Tədris proqramı hər qrupun başlanğıc səviyyəsinə uyğunlaşdırılır.",
      },
      {
        q: "Proqram nə qədər davam edir?",
        a: "Əksər proqramlar ilk zəngdə razılaşdırılan həcmdən asılı olaraq 4 ilə 12 həftə davam edir.",
      },
      {
        q: "Bu, açıq kurslarla eynidirmi?",
        a: "Xeyr. Açıq kurslar fərdi şəxslər üçündür. Korporativ təlim bir şirkət üçün öz tədris proqramı, qrafiki və ssenariləri ilə hazırlanır.",
      },
      {
        q: "Məsafədən, yoxsa yerində?",
        a: "Komandanın harada işləməsindən və ona nəyin uyğun olmasından asılı olaraq məsafədən, yerində və ya qarışıq formatda.",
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
