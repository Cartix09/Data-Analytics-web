import type { Dictionary } from "./en";

/**
 * Azerbaijani UI and page copy.
 *
 * Must match the shape of `en.ts` exactly (enforced by the `Dictionary`
 * type). Brand and product names stay unchanged: ANLYTICS, Power BI, SQL,
 * Python, PL-300, DAX, Microsoft Teams, Google Classroom, Procter & Gamble.
 */
export const az: Dictionary = {
  meta: {
    localeName: "Azərbaycanca",
    localeShort: "AZ",
    htmlLang: "az",
    ogLocale: "az_AZ",
    siteTitle: "ANLYTICS | Analitika konsaltinqi və Power BI təlimləri",
    siteDescription:
      "ANLYTICS şirkətlər üçün Power BI dashboard-ları qurur, hesabatları avtomatlaşdırır və analitika auditi aparır, peşəkarlara isə Power BI, SQL və Python öyrədir.",
    pages: {
      home: {
        title: "ANLYTICS | Analitika konsaltinqi və Power BI təlimləri",
        description:
          "Komandalar üçün Power BI dashboard-ları, hesabatların avtomatlaşdırılması, analitika auditi və korporativ təlimlər. Peşəkarlar üçün praktik Power BI, SQL və Python kursları.",
      },
      courses: {
        title: "Kurslar",
        description:
          "Power BI, SQL və Python üzrə qrup və fərdi tempdə analitika proqramları, həmçinin komandalar üçün korporativ təlimlər.",
      },
      consulting: {
        title: "Konsaltinq",
        description:
          "Şirkətlər üçün Power BI dashboard-larının qurulması, hesabatların avtomatlaşdırılması, analitika auditi və korporativ təlimlər.",
      },
      about: {
        title: "Haqqımızda",
        description:
          "ANLYTICS-ə Procter & Gamble-ın Expert Data Analyst-i və PL-300 təlimçisi Alish Niftaliyev rəhbərlik edir.",
      },
      resources: {
        title: "Resurslar",
        description:
          "Analitika jurnalı: Power BI, SQL, Python, dashboard dizaynı və hesabatların avtomatlaşdırılması haqqında praktik qeydlər.",
      },
      contact: {
        title: "Əlaqə",
        description:
          "Konsaltinq sorğuları, korporativ təlimlər və kurslarla bağlı suallar. Bir iş günü ərzində cavab veririk.",
      },
      studentHub: {
        title: "Tələbə mərkəzi",
        description: "ANLYTICS tələbələri üçün kurs materialları, canlı dərslər və uyğun vaxtların seçimi.",
      },
      learn: {
        title: "Tədris portalı",
        description: "Qeydiyyatda olduğunuz ANLYTICS kursları, modulları və dərsləri.",
      },
      privacy: { title: "Məxfilik", description: "ANLYTICS şəxsi məlumatları necə toplayır və istifadə edir." },
      terms: { title: "Şərtlər", description: "ANLYTICS saytından və xidmətlərindən istifadə şərtləri." },
    },
  },

  nav: {
    courses: "Kurslar",
    consulting: "Konsaltinq",
    resources: "Resurslar",
    about: "Haqqımızda",
    contact: "Əlaqə",
    studentLogin: "Tələbə portalı",
    bookConsultation: "Konsultasiya təyin edin",
    bookShort: "Zəng təyin edin",
    skipToContent: "Əsas məzmuna keçin",
    openMenu: "Menyunu açın",
    closeMenu: "Menyunu bağlayın",
    menu: "Menyu",
    primary: "Əsas naviqasiya",
    home: "ANLYTICS ana səhifə",
    language: "Dil",
    switchingLanguage: "Dil dəyişdirilir",
  },

  common: {
    illustrative: "Nümunə məlumatlar",
    illustrativeNote: "Nümayiş üçün nümunə rəqəmlər. Müştəri nəticələri deyil.",
    learnMore: "Ətraflı",
    viewAll: "Hamısına baxın",
    comingSoon: "Tezliklə",
    optional: "istəyə bağlı",
    close: "Bağlayın",
    back: "Geri",
    week: "Həftə",
    weeks: "həftə",
    minutes: "dəq",
    or: "və ya",
    showTable: "Cədvəli göstərin",
    hideTable: "Cədvəli gizlədin",
    breadcrumb: "Naviqasiya yolu",
  },

  home: {
    hero: {
      eyebrow: "Analitika konsaltinqi və təlimlər",
      h1: "Dağınıq məlumatları komandanızın etibar etdiyi hesabatlara çevirin.",
      subhead:
        "ANLYTICS şirkətlər üçün Power BI dashboard-ları qurur, təkrarlanan hesabatları avtomatlaşdırır və analitika sistemlərini audit edir. Analitikləri və komandaları isə Power BI, SQL və Python üzrə, müştəri layihələrində tətbiq etdiyimiz metodlarla öyrədirik.",
      primaryCta: "Konsultasiya təyin edin",
      secondaryCta: "Kurslara baxın",
      microTrust: "Rəhbər: Alish Niftaliyev, Procter & Gamble-da Expert Data Analyst və PL-300 təlimçisi.",
    },
    paths: {
      eyebrow: "Bizimlə işləməyin iki yolu",
      title: "Bir komanda, iki istiqamət.",
      business: {
        label: "Şirkətlər üçün",
        title: "Komandanız üçün hesabatlar, avtomatlaşdırma və təlim.",
        body: "Rəhbərliyin istifadə etdiyi dashboard-ları qururuq, əl ilə hazırlanan hesabatları avtomatik yenilənən sistemlərlə əvəz edirik və bu işi davam etdirəcək əməkdaşları öyrədirik.",
        cta: "Konsaltinq xidmətləri",
        items: [
          "Dashboard-ların qurulması",
          "Hesabatların avtomatlaşdırılması",
          "Analitika auditi",
          "Korporativ təlimlər",
        ],
      },
      learn: {
        label: "Peşəkarlar üçün",
        title: "Komandanızın güvəndiyi analitik olun.",
        body: "Power BI, SQL və Python üzrə qrup və fərdi tempdə proqramlar. Hər biri analitiklərin hər həftə gördüyü real hesabat işi əsasında qurulub.",
        cta: "Bütün kurslar",
        items: ["Power BI və PL-300", "Analitiklər üçün SQL", "Analitiklər üçün Python"],
      },
    },
    services: {
      eyebrow: "Konsaltinq",
      title: "Aydın nəticəsi olan fokuslu layihələr.",
      body: "Hər layihə hesabatın dəstəkləməli olduğu qərardan başlayır və komandanızın bizsiz idarə edə biləcəyi bir nəticə ilə bitir.",
      seeAll: "Bütün konsaltinq xidmətləri",
      cta: "Konsultasiya təyin edin",
    },
    method: {
      eyebrow: "Metod",
      title: "Audit. Model. Qurulum. Avtomatlaşdırma.",
      body: "Hər konsaltinq layihəsində izlədiyimiz dörd addım, tədris etdiyimiz hər kursun da əsasını təşkil edir.",
    },
    scenarios: {
      eyebrow: "Hesabatların avtomatlaşdırılması",
      title: "Həftəlik hesabat öz-özünə işləyəndə nə dəyişir.",
      body: "Tipik avtomatlaşdırma layihəsi saatlarla ixrac, köçürmə və uzlaşdırma işini cədvəl üzrə yenilənən, idarə olunan modellə əvəz edir.",
    },
    courses: {
      eyebrow: "Kurslar",
      title: "Nəticəyə yönəlmiş proqramlar.",
      body: "Real biznes məlumatlarına yaxın nümunələr və həftəlik tapşırıqlarla tədris olunan qrup və fərdi tempdə proqramlar.",
      viewAll: "Bütün kurslara baxın",
    },
    founder: {
      eyebrow: "Təsisçi",
      title: "Dərs deyən praktik analitik.",
      readMore: "ANLYTICS haqqında ətraflı",
      linkedin: "LinkedIn profili",
    },
    faq: { eyebrow: "Suallar", title: "Tez-tez verilən suallar." },
  },

  dashboard: {
    windowTitle: "Performans icmalı",
    ariaLabel: "İnteraktiv nümunə analitika dashboard-u",
    scenarioLabel: "Ssenari",
    periodLabel: "Dövr",
    regionLabel: "Region",
    scenarios: {
      sales: "Satış",
      supply: "Təchizat",
      finance: "Maliyyə",
    },
    periods: { "3m": "3A", "6m": "6A", "12m": "12A" },
    periodsLong: { "3m": "Son 3 ay", "6m": "Son 6 ay", "12m": "Son 12 ay" },
    regions: { all: "Hamısı", north: "Şimal", central: "Mərkəz", south: "Cənub" },
    kpis: {
      revenue: "Gəlir",
      margin: "Ümumi marja",
      orders: "Sifarişlər",
      aov: "Orta sifariş dəyəri",
      forecastAccuracy: "Proqnoz dəqiqliyi",
      onTime: "Vaxtında çatdırılma",
      stockCover: "Ehtiyat örtüyü",
      backorders: "Gecikən sifarişlər",
      opex: "Əməliyyat xərcləri",
      cash: "Pul vəsaitinə çevrilmə",
      budgetVariance: "Büdcə kənarlaşması",
      dso: "Debitor borcunun müddəti",
    },
    series: {
      actual: "Faktiki",
      plan: "Plan",
      priorYear: "Ötən il",
    },
    charts: {
      trend: "Plana qarşı trend",
      byCategory: "Kateqoriyalar üzrə",
    },
    categories: {
      sales: ["Pərakəndə", "Onlayn", "Topdan", "Tərəfdaşlar", "İxrac"],
      supply: ["Zavod A", "Zavod B", "Anbar Şimal", "Anbar Cənub", "3PL"],
      finance: ["Əmək haqqı", "Logistika", "Marketinq", "Obyektlər", "İT"],
    },
    vsPrior: "ötən ilə nisbətən",
    pp: "f.b.",
    granularity: { "3m": "həftəlik", "6m": "ayda iki dəfə", "12m": "aylıq" },
    legend: "Şərti işarələr",
    days: "gün",
    tableCaption: "Qrafikdə göstərilən məlumatlar",
    period: "Dövr",
    hint: "Dəyərləri görmək üçün qrafikin üzərinə gəlin və ya toxunun. Fokusda olarkən ox düymələrindən istifadə edin.",
  },

  beforeAfter: {
    label: "Həftəlik satış hesabatı",
    before: "Əvvəl",
    after: "Sonra",
    beforeTitle: "Əl ilə hazırlanma",
    afterTitle: "Avtomatlaşdırılmış model",
    beforeSteps: [
      { t: "Bir neçə sistemdən cədvəllərin ixracı", v: "" },
      { t: "Əl ilə köçürmə, təmizləmə və uzlaşdırma", v: "" },
      { t: "Pivot cədvəllərin və qrafiklərin yenidən qurulması", v: "" },
      { t: "Statik faylın göndərilməsi və suallara cavab", v: "" },
    ],
    afterSteps: [
      { t: "Mənbələr vahid məlumat modelinə qoşulur", v: "avto" },
      { t: "Yoxlama qaydaları boşluqları əvvəlcədən göstərir", v: "avto" },
      { t: "Dashboard cədvəl üzrə yenilənir", v: "06:00" },
      { t: "Rəhbərlər lazım olan görünüşü süzgəcdən keçirir", v: "canlı" },
    ],
    beforeTotal: "Hər həftə əl ilə təkrarlanır",
    afterTotal: "Yenidən qurmaq yox, yoxlamaq",
    note: "Tipik layihənin nümunəsidir, konkret müştəriyə aid deyil.",
  },

  coursesPage: {
    hero: {
      eyebrow: "Kurslar",
      title: "Hər səviyyədə analitiklər və komandalar üçün proqramlar.",
      subtitle:
        "İşləyən analitiklər üçün qrup proqramları, bacarıqlarını artırmaq istəyənlər üçün fərdi tempdə kurslar və komandalar üçün korporativ təlimlər. Hər proqram real biznes hesabatlarına əsaslanır.",
    },
    filterLabel: "Kursları süzgəcdən keçirin",
    resultsCount: "{n} proqram",
    teams: {
      eyebrow: "Komandalar üçün",
      title: "ANLYTICS təlimlərini komandanıza gətirin.",
      body: "Power BI, SQL və hesabat prosesləri komandanızın öz məlumatları üzərində, sizə uyğun qrafiklə və biznesinizin istifadə edə biləcəyi yekun layihə ilə tədris olunur.",
      cta: "Komanda təlimini müzakirə edin",
    },
    notSure: {
      eyebrow: "Haradan başlayacağınıza əmin deyilsiniz?",
      title: "Nəyə nail olmaq istədiyinizi bizə yazın.",
      body: "Qısa bir mesaj və ya 15 dəqiqəlik zəng adətən doğru proqramı tövsiyə etmək üçün kifayət edir. Başqa seçim daha uyğundursa, bunu da açıq deyəcəyik.",
      cta: "Bizimlə əlaqə saxlayın",
    },
  },

  courseFilters: {
    all: "Hamısı",
    beginner: "Başlanğıc",
    intermediate: "Orta",
    advanced: "İrəli",
    cohort: "Qrup",
    selfPaced: "Fərdi temp",
    forTeams: "Komandalar üçün",
    emptyTitle: "Bu süzgəcə uyğun proqram hələ yoxdur.",
    emptyBody:
      "Fərdi təlim planı barədə soruşun. Korporativ proqramları komandanızın məlumatları və iş prosesləri əsasında hazırlayırıq.",
    emptyCta: "Konsultasiya təyin edin",
  },

  courseCard: {
    viewCourse: "Kursa baxın",
    joinWaitlist: "Gözləmə siyahısına yazılın",
    comingSoon: "Tezliklə",
    enrolling: "Qəbul açıqdır",
    level: { Beginner: "Başlanğıc", Intermediate: "Orta", Advanced: "İrəli" },
    format: { Cohort: "Qrup", "Self-paced": "Fərdi temp", Hybrid: "Hibrid" },
  },

  courseDetail: {
    breadcrumbCourses: "Kurslar",
    applyCta: "Növbəti qrupa müraciət edin",
    waitlistCta: "Gözləmə siyahısına yazılın",
    syllabusCta: "Proqrama baxın",
    taughtBy: "Təlimçi",
    facts: {
      format: "Format",
      duration: "Müddət",
      level: "Səviyyə",
      status: "Status",
      open: "Qəbul açıqdır",
      waitlist: "Gözləmə siyahısı",
    },
    outcomes: {
      eyebrow: "Nəticələr",
      title: "Nələri bacaracaqsınız.",
      body: "Proqramın sonunda işdə tətbiq edə biləcəyiniz konkret bacarıqlar.",
    },
    audience: {
      eyebrow: "Kimlər üçündür",
      title: "Bu proqram sizə uyğundurmu?",
      fit: "Uyğundur, əgər",
      notFit: "Çox güman ki, uyğun deyil, əgər",
    },
    curriculum: {
      eyebrow: "Tədris proqramı",
      title: "Həftə-həftə.",
      body: "Hər həftə biznes problemi ilə başlayır və təlimçinin yoxladığı bir tapşırıqla bitir.",
      goals: "Öyrənmə məqsədləri",
      deliverable: "Tapşırıq",
      expandAll: "Hamısını açın",
      collapseAll: "Hamısını bağlayın",
    },
    capstone: { eyebrow: "Yekun layihə", title: "Sadə nümunə deyil, portfolio layihəsi." },
    cadence: { title: "Proqram necə keçir" },
    tools: { title: "Alətlər və ilkin tələblər", prerequisites: "İlkin tələblər", tools: "Alətlər" },
    why: { eyebrow: "Niyə bu proqram", title: "Onu fərqləndirən nədir." },
    pricing: {
      eyebrow: "Qiymət",
      body: "Müraciət etdikdən sonra sizə qrupun qiymətini, ödəniş planı seçimlərini və qısa tanışlıq zəngi üçün link göndəririk.",
      apply: "İndi müraciət edin",
      ask: "Əvvəlcə sual verin",
    },
    instructor: {
      eyebrow: "Təlimçi",
      title: "Praktik analitik tərəfindən tədris olunur.",
      linkedin: "LinkedIn-də əlaqə qurun",
    },
    faq: { eyebrow: "Suallar", title: "Tez-tez verilən suallar." },
    apply: {
      eyebrow: "Müraciət",
      title: "Növbəti qrupa müraciət edin.",
      body: "Hər müraciəti şəxsən oxuyuruq və bu qrupun sizə uyğun olub-olmadığını açıq deyəcəyik.",
      waitlistTitle: "Gözləmə siyahısına yazılın.",
      waitlistBody: "Bu proqrama qəbul hələ başlamayıb. Məlumatlarınızı qoyun, ilk qrup açılanda sizinlə əlaqə saxlayacağıq.",
      chatFirst: "Əvvəlcə danışmaq istəyirsiniz?",
      chatLink: "Bizə sual göndərin",
    },
  },

  consultingPage: {
    hero: {
      eyebrow: "Konsaltinq",
      title: "Rəhbərliyinizin etibar edə biləcəyi hesabatlar.",
      subtitle:
        "Power BI dashboard-larının qurulması, hesabatların avtomatlaşdırılması, analitika auditi və korporativ təlimlər. Hər gün biznes hesabatları ilə işləyən komanda tərəfindən.",
      primaryCta: "Konsultasiya təyin edin",
      secondaryCta: "Necə işlədiyimizə baxın",
    },
    services: {
      eyebrow: "Xidmətlər",
      title: "İşlək hesabat sisteminə ehtiyacı olan komandalara praktik dəstək.",
      outcomes: "Nəticələr",
      deliverables: "Təhvil verilənlər",
    },
    scenarios: {
      eyebrow: "Hesabat ssenariləri",
      title: "Maliyyə, əməliyyat və satış üçün qurduğumuz formatlar.",
      body: "Bu dashboard-lar düzülüşü və interaktivliyi göstərmək üçün yaradılmış nümunə məlumatlardan istifadə edir. Real müştəri işləri zənglər zamanı, ehtiyac olduqda NDA çərçivəsində təqdim olunur.",
      cta: "Fərdi təqdimat təyin edin",
      secondary: "Əvvəlcə bizə yazın",
    },
    beforeAfter: {
      eyebrow: "Hesabatların avtomatlaşdırılması",
      title: "Əl ilə hazırlanan hesabatdan avtomatik yenilənməyə.",
      body: "Tipik avtomatlaşdırma layihəsi saatlarla köçürmə və uzlaşdırma işini öz-özünə yenilənən, idarə olunan modellə əvəz edir.",
    },
    engagement: { eyebrow: "Əməkdaşlıq modelləri", title: "Adətən işlədiyimiz üç format." },
    stacks: { eyebrow: "Texnologiyalar", title: "Məlumatlarınızın olduğu yerdə işləyirik." },
    faq: { eyebrow: "Suallar", title: "Layihənin həcmi, ödəniş və digər suallar." },
    book: {
      eyebrow: "Konsultasiya təyin edin",
      title: "Komandanızın həll etməli olduğu problemi bizə danışın.",
      body: "İşin həcmini müəyyən etmək üçün adətən 30 dəqiqəlik zəng kifayətdir. Uyğun deyiliksə, bunu deyəcək və daha yaxşı seçim tövsiyə edəcəyik.",
      points: [
        "Zəngdən əvvəl qarşılıqlı NDA imzalana bilər.",
        "Əsasən məsafədən, lazım olduqda başlanğıc seminarlar üçün yerində.",
        "Bir iş günü ərzində cavab.",
      ],
    },
    finalCta: {
      primaryTitle: "Dashboard-lara və ya hesabatların avtomatlaşdırılmasına ehtiyacınız var?",
      primaryCta: "Konsultasiya təyin edin",
      secondaryTitle: "Analitika komandanızı öyrətmək istəyirsiniz?",
      secondaryCta: "Komanda təlimini müzakirə edin",
    },
  },

  aboutPage: {
    hero: {
      eyebrow: "Haqqımızda",
      title: "Komandalar və peşəkarlar üçün praktik analitika.",
      subtitle:
        "ANLYTICS analitika konsaltinqi və tədris mərkəzidir. Ona işdə istifadə etdiyi metodları öyrədən Procter & Gamble-ın Expert Data Analyst-i Alish Niftaliyev rəhbərlik edir.",
    },
    founder: { eyebrow: "Təsisçi", title: "Praktik analitik. Səmimi müəllim.", credentials: "Təcrübə" },
    beliefs: { eyebrow: "Prinsiplər", title: "Hər dashboard-un və hər kursun arxasında duran beş prinsip." },
    story: {
      eyebrow: "ANLYTICS niyə yaranıb",
      title: "Analitika işlərinin çoxu qarışıq bir cədvəldən başlayır.",
      paragraphs: [
        "P&G-də təchizat analitikası sahəsində çalışarkən Alish eyni boşluğu dəfələrlə görürdü: gənc analitiklər alətləri bilir, amma məlumat modelləşdirməsini bilmirdilər, rəhbərlərin dashboard-ları isə onların verdiyi suala cavab vermirdi.",
        "ANLYTICS bu boşluğu iki tərəfdən bağlayır. Analitik kimi inkişaf etmək istəyənlərə real analitika iş axınlarını öyrədirik, işin ilk dəfədən düzgün görülməsini istəyən komandalar üçün isə dashboard və hesabatlar hazırlayırıq.",
      ],
    },
  },

  resourcesPage: {
    hero: {
      eyebrow: "Resurslar",
      title: "Analitika jurnalı.",
      subtitle:
        "Real hesabat işlərindən praktik izahlar, şablonlar və qeydlər. İlk buraxılışlar hazırlanır. Abunə olun, dərc olunduqca sizə göndərək.",
    },
    topics: "Mövzular",
    allTopics: "Bütün mövzular",
    upcoming: {
      eyebrow: "Hazırlanır",
      title: "Hazırlanan ilk buraxılışlar.",
      body: "Karyeramızın əvvəlində oxumaq istədiyimiz məqalələri yazırıq. Boş başlıqlar və artıq söz olmadan.",
    },
    empty: "Bu mövzuda hələ məqalə yoxdur.",
  },

  contactPage: {
    hero: {
      eyebrow: "Əlaqə",
      title: "Komandanızın həll etmək istədiyi məsələni bizə yazın.",
      subtitle:
        "Dashboard layihəsi, təkrarlanan hesabatların avtomatlaşdırılması, komanda təlimi və ya kurs seçimi: bütün müraciətləri eyni ünvan qəbul edir. Bir iş günü ərzində cavab veririk.",
    },
    formTitle: "Mesaj göndərin",
    formNote: "Hər mesajı şəxsən oxuyuruq.",
    callTitle: "Zəng daha rahatdır?",
    callBody: "Konsaltinq və korporativ təlimlər üçün qısa zəng çox vaxt e-poçtdan daha sürətlidir.",
    callCta: "30 dəqiqəlik zəng təyin edin",
    callUnavailable: "Onlayn görüş təyini hazırlanır. Bizə yazın, uyğun vaxt təklif edək.",
    emailTitle: "E-poçt daha rahatdır?",
  },

  forms: {
    name: "Ad",
    namePlaceholder: "Adınız və soyadınız",
    email: "E-poçt",
    emailPlaceholder: "siz@sirket.az",
    company: "Şirkət",
    companyPlaceholder: "Harada işləyirsiniz",
    role: "Hazırkı vəzifə",
    rolePlaceholder: "Analitik, maliyyə meneceri, tələbə...",
    message: "Mesaj",
    whatAbout: "Müraciətin mövzusu",
    intents: {
      consulting: "Konsaltinq sorğusu",
      corporate: "Korporativ təlim",
      course: "Kursla bağlı sual",
      other: "Digər",
    },
    messagePlaceholders: {
      consulting: "Nəyi düzəltmək və ya qurmaq istədiyiniz, istifadə etdiyiniz alətlər və müddət.",
      corporate: "Komandanın ölçüsü, istifadə olunan alətlər və uğurun necə görünəcəyi.",
      course: "Hazırda harada olduğunuz, nəyə çatmaq istədiyiniz və suallarınız.",
      other: "Fikirlərinizi bizimlə bölüşün.",
    },
    whyNow: "Niyə məhz indi?",
    whyNowPlaceholder: "Proqramdan sonra nəyi bacarmaq istəyirsiniz?",
    timeZone: "Saat qurşağı",
    timeZonePlaceholder: "Məsələn, GMT+4 (Bakı)",
    referral: "Bizim haqqımızda haradan eşitdiniz?",
    referralPlaceholder: "LinkedIn, həmkar, axtarış...",
    send: "Mesajı göndərin",
    sending: "Göndərilir...",
    submitApplication: "Müraciəti göndərin",
    submitWaitlist: "Gözləmə siyahısına yazılın",
    sla: "Bir iş günü ərzində cavab veririk.",
    errors: {
      name: "Zəhmət olmasa, adınızı daxil edin.",
      email: "Zəhmət olmasa, düzgün e-poçt ünvanı daxil edin.",
      message: "Bir-iki cümlə düzgün cavab verməyimizə kömək edir.",
      role: "Zəhmət olmasa, hazırkı vəzifənizi qeyd edin.",
      whyNow: "Zəhmət olmasa, bir-iki cümlə əlavə edin.",
      slots: "Ən azı bir vaxt seçin.",
      generic: "Xəta baş verdi. Yenidən cəhd edin və ya birbaşa bizə yazın.",
      notConfigured: "Onlayn mesajlar müvəqqəti olaraq əlçatan deyil. Zəhmət olmasa, birbaşa e-poçt göndərin.",
      rateLimited: "Həddindən çox cəhd edildi. Bir dəqiqə gözləyib yenidən cəhd edin.",
    },
    success: {
      contactTitle: "Mesajınız qəbul edildi.",
      contactBody: "Bir iş günü ərzində cavab verəcəyik. Təcili məsələdirsə, bu ünvana da yaza bilərsiniz:",
      applicationTitle: "Müraciətiniz qəbul edildi.",
      applicationBody: "Onu nəzərdən keçirib növbəti addımlarla bağlı iki iş günü ərzində cavab verəcəyik.",
      waitlistTitle: "Gözləmə siyahısındasınız.",
      waitlistBody: "Qəbul açılanda sizə e-poçt göndərəcəyik.",
      availabilityTitle: "Uyğun vaxtlarınız qəbul edildi.",
      availabilityBody: "Təşəkkür edirik. Bu cavablar əsasında əksər tələbələrə uyğun dərs vaxtlarını seçirik.",
      newsletter: "Abunə oldunuz. İlk buraxılış yoldadır.",
    },
  },

  newsletter: {
    heading: "Analitika jurnalı",
    body: "Dashboard-lar, DAX, SQL və işdə özünü doğruldan hesabat vərdişləri haqqında praktik qeydlər.",
    subscribe: "Abunə olun",
    privacy: "Spam yoxdur. Bir kliklə abunəlikdən çıxın.",
    emailLabel: "E-poçt ünvanı",
  },

  studentHub: {
    hero: {
      eyebrow: "Tələbə mərkəzi",
      title: "Cari qrupunuz üçün hər şey bir yerdə.",
      subtitle:
        "Kurs materialları, canlı dərslər və uyğun vaxtlar. Qeydiyyatda olan tələbələr dərslər və yazılar üçün tədris portalına da daxil ola bilərlər.",
    },
    portalCta: "Tədris portalını açın",
    classroom: {
      eyebrow: "Google Classroom",
      title: "Kurs materialları və tapşırıqlar.",
      body: "Materiallar və tapşırıqlar Google Classroom vasitəsilə paylaşılır.",
      cta: "Google Classroom-u açın",
      pending: "Classroom linkini təlimçiniz paylaşacaq.",
    },
    teams: {
      eyebrow: "Canlı dərslər",
      title: "Microsoft Teams-də həftəlik dərslər.",
      body: "Dərsləri təqviminizə əlavə edin. Hər dərsdən sonra yazısı paylaşılır.",
      cta: "Teams-ə qoşulun",
      pending: "Link tezliklə",
    },
    availability: {
      eyebrow: "Uyğun vaxtlar",
      title: "Nə vaxt qoşula biləcəyinizi bildirin.",
      body: "Bu məlumatla əksər tələbələrə uyğun dərs vaxtlarını seçirik. Real olaraq qatıla biləcəyiniz bütün vaxtları seçin. Yeniləmək üçün yenidən göndərə bilərsiniz.",
      slotsLabel: "Sizə uyğun vaxtlar",
      note: "Qeyd",
      notePlaceholder: "Bilməli olduğumuz bir şey var? (istəyə bağlı)",
      send: "Vaxtları göndərin",
    },
    materials: {
      eyebrow: "Materiallar",
      title: "Başlamaq və tempi saxlamaq üçün bələdçilər.",
      body: "Cari qrup üçün seçilib. Yeni mövzular keçildikcə materiallar əlavə olunur.",
      cta: "Materialı açın",
      pending: "Tezliklə əlçatan olacaq",
    },
  },

  learn: {
    eyebrow: "Tədris portalı",
    signIn: {
      title: "Kurslarınıza daxil olun.",
      subtitle:
        "Qeydiyyatdan keçdiyiniz e-poçt ünvanını daxil edin. Sizə təhlükəsiz giriş linki göndərəcəyik. Yalnız qeydiyyatınıza daxil olan modulları görəcəksiniz.",
      emailLabel: "Qeydiyyat e-poçtu",
      submit: "Giriş linkini göndərin",
      sending: "Link göndərilir...",
      sentTitle: "Poçt qutunuzu yoxlayın.",
      sentBody:
        "Bu e-poçt qeydiyyatdadırsa, giriş linki yoldadır. Link 15 dəqiqə ərzində etibarlıdır və bir dəfə işləyir. Gəlməsə, spam qovluğunu yoxlayın.",
      tryAgain: "Başqa e-poçtdan istifadə edin",
      help: "Giriş ödəniş təsdiqləndikdən sonra komandamız tərəfindən verilir. Bu yaxınlarda ödəniş etmisinizsə və hələ daxil ola bilmirsinizsə, yazın:",
      devNote: "İnkişaf rejimi: giriş linki e-poçtla göndərilmir, server konsolunda göstərilir.",
      notConfiguredTitle: "Tədris portalı tezliklə açılır.",
      notConfiguredBody:
        "Təhlükəsiz giriş sistemi qurulur. Bu müddətdə qeydiyyatda olan tələbələr kurs materiallarını Tələbə mərkəzi vasitəsilə alırlar.",
      hubCta: "Tələbə mərkəzinə keçin",
    },
    errors: {
      expired: "Bu giriş linkinin müddəti bitib. Aşağıdan yenisini istəyin.",
      invalid: "Bu giriş linki etibarlı deyil. Aşağıdan yenisini istəyin.",
      used: "Bu giriş linki artıq istifadə olunub. Aşağıdan yenisini istəyin.",
      rateLimited: "Həddindən çox sorğu göndərildi. Bir neçə dəqiqə gözləyib yenidən cəhd edin.",
      invalidEmail: "Zəhmət olmasa, düzgün e-poçt ünvanı daxil edin.",
    },
    dashboard: {
      welcome: "Yenidən xoş gəlmisiniz.",
      signedInAs: "Daxil olduğunuz hesab:",
      signOut: "Çıxış",
      intro: "Qeydiyyatınıza daxil olan kurslar və modullar bunlardır. Bağlı modulları əlavə etmək üçün bizimlə əlaqə saxlayın.",
      noAccessTitle: "Hələ modul təyin olunmayıb.",
      noAccessBody: "E-poçtunuz hazırda heç bir modula bağlı deyil. Ödəniş etmisinizsə, qeydiyyatınızı tezliklə əlavə edəcəyik. Bizə yazın:",
      modulesUnlocked: "{b} moduldan {a}-i açıqdır",
      progress: "{b} dərsdən {a}-i tamamlanıb",
      continue: "Davam edin",
      open: "Açın",
      locked: "Bağlıdır",
      notInEnrollment: "Qeydiyyatınıza daxil deyil.",
      requestAccess: "Giriş barədə soruşun",
      accessUntil: "Giriş müddəti:",
    },
    course: { backToPortal: "Portala qayıdın", modules: "Modullar" },
    module: { lessons: "{n} dərs", backToCourse: "Kursa qayıdın" },
    lesson: {
      materials: "Materiallar",
      noVideo: "Bu dərsin videosu yoxdur. Aşağıdakı materiallardan istifadə edin.",
      externalVideo: "Bu video xarici platformada yerləşir.",
      openVideo: "Videonu açın",
      markComplete: "Tamamlandı kimi qeyd edin",
      completed: "Tamamlandı",
      previous: "Əvvəlki dərs",
      next: "Növbəti dərs",
      progressNote: "İrəliləyiş bu cihazda saxlanılır.",
      types: { video: "Video", reading: "Oxu", worksheet: "İş vərəqi", quiz: "Test", project: "Layihə" },
      help: "Dərslə bağlı köməyə ehtiyacınız var? Yazın:",
    },
    verify: {
      title: "Girişi tamamlayın.",
      body: "Təhlükəsizliyiniz üçün girişi bu cihazdan təsdiqləyin.",
      button: "Portala daxil olun",
      for: "Daxil olan hesab:",
    },
    email: {
      subject: "ANLYTICS giriş linkiniz",
      greeting: "Salam,",
      body: "ANLYTICS tədris portalına daxil olmaq üçün aşağıdakı linkdən istifadə edin. Link bir dəfə işləyir və 15 dəqiqə ərzində etibarlıdır.",
      footer: "Bu sorğunu siz göndərməmisinizsə, bu məktuba məhəl qoymaya bilərsiniz.",
    },
    denied: {
      title: "Bu modul qeydiyyatınıza daxil deyil.",
      body: "Bunun səhv olduğunu düşünürsünüzsə və ya bu modulu əlavə etmək istəyirsinizsə, bizimlə əlaqə saxlayın.",
    },
  },

  faq: { eyebrow: "Suallar", title: "Tez-tez verilən suallar." },

  finalCta: {
    consultingTitle: "Komandanız üçün dashboard-lara, hesabatların avtomatlaşdırılmasına və ya analitika təliminə ehtiyacınız var?",
    consultingCta: "Konsultasiya təyin edin",
    coursesTitle: "Komandanızın güvəndiyi analitik olun.",
    coursesCta: "Kurslara baxın",
  },

  footer: {
    tagline: "Şirkətlər üçün analitika konsaltinqi və peşəkarlar üçün praktik analitika təlimləri.",
    courses: "Kurslar",
    consulting: "Konsaltinq",
    company: "Şirkət",
    resources: "Resurslar",
    privacy: "Məxfilik",
    terms: "Şərtlər",
    rights: "Bütün hüquqlar qorunur.",
    builtBy: "Mursal Hajiyev və Alish Niftaliyev tərəfindən hazırlanıb.",
    language: "Dil",
    links: {
      allCourses: "Bütün kurslar",
      corporateTraining: "Korporativ təlimlər",
      dashboardBuilds: "Dashboard-ların qurulması",
      reportingAutomation: "Hesabatların avtomatlaşdırılması",
      analyticsAudit: "Analitika auditi",
      bookConsultation: "Konsultasiya təyin edin",
      about: "Haqqımızda",
      contact: "Əlaqə",
      studentHub: "Tələbə mərkəzi",
      portal: "Tədris portalı",
      journal: "Analitika jurnalı",
    },
  },

  notFound: {
    eyebrow: "404",
    title: "Bu səhifə hələ modelləşdirilməyib.",
    body: "Link köhnəlmiş ola bilər və ya səhifənin ünvanı dəyişib.",
    home: "Ana səhifəyə qayıdın",
    courses: "Kurslara baxın",
  },

  legal: {
    updated: "Son yenilənmə",
    privacy: {
      title: "Məxfilik.",
      intro: "Bu bildiriş ANLYTICS-in bu sayt vasitəsilə hansı şəxsi məlumatları topladığını və onlardan necə istifadə etdiyini izah edir.",
      sections: [
        {
          h: "Nələri toplayırıq",
          p: "Mesaj göndərdikdə, kursa müraciət etdikdə, gözləmə siyahısına yazıldıqda, uyğun vaxtlarınızı bildirdikdə və ya bülletenə abunə olduqda daxil etdiyiniz məlumatları alırıq: adətən adınız, e-poçt ünvanınız və mesajınız. Tədris portalına daxil olduqda qeydiyyatınızı yoxlamaq üçün e-poçt ünvanınızı emal edirik.",
        },
        {
          h: "Necə istifadə edirik",
          p: "Məlumatlarınızdan yalnız sizə cavab vermək, müraciət və qeydiyyatları emal etmək, giriş icazəniz olan kurs məzmununu təqdim etmək və abunə olmusunuzsa bülleten göndərmək üçün istifadə edirik. Şəxsi məlumatları satmırıq.",
        },
        {
          h: "Kukilər",
          p: "Dil seçiminizi yadda saxlamaq üçün bir kukidən, qeydiyyatda olan tələbələr üçün isə hesabda qalmağı təmin edən təhlükəsiz sessiya kukisindən istifadə edirik. Reklam kukilərindən istifadə etmirik.",
        },
        {
          h: "Xidmət təminatçıları",
          p: "Sayt Vercel-də yerləşir. Məzmun Sanity vasitəsilə idarə olunur. E-poçtlar e-poçt xidməti vasitəsilə göndərilir. Bu təminatçılar məlumatları bizim adımızdan emal edir.",
        },
        {
          h: "Hüquqlarınız",
          p: "İstənilən vaxt bizə yazaraq şəxsi məlumatlarınıza baxmağı, onları düzəltməyi və ya silməyi xahiş edə bilərsiniz.",
        },
      ],
    },
    terms: {
      title: "Şərtlər.",
      intro: "Bu şərtlər ANLYTICS saytından, kurslarından və xidmətlərindən istifadəyə şamil olunur.",
      sections: [
        {
          h: "Kurslar və giriş",
          p: "Kursa giriş ödəniş təsdiqləndikdən sonra qeydiyyatda olan tələbəyə şəxsən verilir. Giriş linklərini, yazıları və ya materialları başqaları ilə paylaşmaq qadağandır.",
        },
        {
          h: "Konsaltinq",
          p: "Konsaltinq layihələri iş başlamazdan əvvəl yazılı razılaşdırılan həcm və şərtlərlə tənzimlənir.",
        },
        {
          h: "Məzmun",
          p: "Başqa cür qeyd edilmədikdə, kurs materialları, yazılar və saytın məzmunu ANLYTICS-ə məxsusdur. Saytdakı nümunə dashboard-lar nümunə məlumatlardan istifadə edir.",
        },
        {
          h: "Dəyişikliklər",
          p: "Bu şərtləri yeniləyə bilərik. Cari versiya həmişə bu səhifədə dərc olunur.",
        },
      ],
    },
  },
};
