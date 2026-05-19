import { type ColorPalette,type PatientRecord } from "./types";



export const UI_STRINGS = {
  appName: 'ذاتي',
  tagline: 'مساحة آمنة لاكتشاف ذاتكِ والنمو بهدوء',
  startJourney: 'ابدئي رحلتكِ الآن',
  browseContent: 'تصفحي المكتبة',
  subscribeNow: 'اشتركي الآن',
  videos: 'فيديوهات',
  books: 'كتب',
  articles: 'مقالات',
  sessions: 'جلسات خاصة',
  privateSection: 'الاستشارات الخاصة',
  lockedContent: 'محتوى حصري للمشتركات',
  priceLabel: 'للحصول على كامل المحتوى:',
  login: 'تسجيل الدخول',
  logout: 'تسجيل الخروج',
  profile: 'الملف الشخصي',
  admin: 'لوحة التحكم',
  addToFavorites: 'أضيفي للمفضلة',
  bookNow: 'احجزي جلستكِ الآن',
  confirmBooking: 'تأكيد الحجز',
  monthlySubscription: 'اشتراك شهري',
  annualSubscription: 'اشتراك سنوي',
  dollar: 'دولار',
  back: 'رجوع',
  save: 'حفظ',
  edit: 'تعديل',
  delete: 'حذف',
  addContent: 'إضافة محتوى جديد',
  chooseTherapist: 'اختاري المختصة المناسبة لكِ',
  availableSlots: 'المواعيد المتاحة',
  specialistDashboard: 'لوحة إدارة المختصة',
  mySessions: 'جلساتي الخاصة',
  patientDetails: 'تفاصيل الحالة',
  joinSession: 'انضمام للجلسة المباشرة',
  pastReports: 'التقارير السابقة',
  currentReport: 'تقرير جلسة اليوم',
  saveReport: 'حفظ التقرير',
  buyContent: 'شراء هذا المحتوى',
  accessLibrary: 'اشتركي للوصول إلى كل المكتبة',
  contentLocked: 'هذا المحتوى حصري للمشتركات. ابدئي الاشتراك للوصول للمحتوى الكامل.',
};

export const PALETTES: ColorPalette[] = [
  { id: 'rose', name: 'الوردي الهادئ', primary: '#ec4899', secondary: '#fdf2f8', accent: '#fbcfe8' },
  { id: 'ocean', name: 'البحر الهادئ', primary: '#0d9488', secondary: '#f0fdfa', accent: '#99f6e4' },
  { id: 'lavender', name: 'اللافندر الملكي', primary: '#8b5cf6', secondary: '#f5f3ff', accent: '#ddd6fe' },
  { id: 'sunset', name: 'شروق الشمس', primary: '#f59e0b', secondary: '#fffbeb', accent: '#fef3c7' },
];

export const MOCK_PATIENTS: PatientRecord[] = [
  {
    id: 'p1',
    name: 'سارة محمد',
    email: 'sara@example.com',
    lastSession: '٢٠٢٣/١٠/٠٥',
    nextSession: 'اليوم - ١٠:٠٠ ص',
    notes: 'تعاني من قلق اجتماعي بسيط وتحتاج لتركيز على تمارين التنفس.',
    sessionLink: 'https://meet.google.com/mock-link-1',
    reports: [
      {
        id: 'r1',
        date: '٢٠٢٣/١٠/٠٥',
        summary: 'تحدثنا عن مخاوفها من التجمعات الكبيرة.',
        recommendations: 'القيام بتمرين التنفس العميق ٥ مرات يومياً.'
      },
      {
        id: 'r2',
        date: '٢٠٢٣/٠٩/٢٠',
        summary: 'الجلسة الافتتاحية والتعارف على الحالة.',
        recommendations: 'بدء تدوين المشاعر يومياً.'
      }
    ]
  },
  {
    id: 'p2',
    name: 'أمل العلي',
    email: 'amal@example.com',
    lastSession: '٢٠٢٣/٠٩/٢٨',
    nextSession: 'غداً - ٠٤:٠٠ م',
    notes: 'تقدم ملحوظ في تقدير الذات. ننتقل لمرحلة ترتيب الأولويات.',
    sessionLink: 'https://meet.google.com/mock-link-2',
    reports: [
      {
        id: 'r3',
        date: '٢٠٢٣/٠٩/٢٨',
        summary: 'ناقشنا مهارات إدارة الوقت.',
        recommendations: 'تحديد أهم ٣ مهام يومية فقط.'
      }
    ]
  }
];

// export const MOCK_THERAPISTS: Therapist[] = [
//   {
//     id: 't1',
//     name: 'د. حصة العتيبي',
//     specialty: 'مختصة في العلاج السلوكي والمعرفي',
//     bio: 'خبيرة في مساعدة النساء على تجاوز صدمات الماضي وبناء تقدير ذاتي قوي.',
//     rating: 4.9,
//     image_url: 'https://i.pravatar.cc/150?u=hessa',
//     sessionPrice: 350
//   },
//   {
//     id: 't2',
//     name: 'أ. ليلى منصور',
//     specialty: 'لايف كوتش ومعالجة شعورية',
//     bio: 'أساعدكِ في ترتيب أولوياتكِ والوصول للتوازن بين حياتكِ المهنية والشخصية.',
//     rating: 4.8,
//     image_url: 'https://i.pravatar.cc/150?u=layla',
//     sessionPrice: 250
//   }
// ];

// export const MOCK_CONTENT: ContentItem[] = [
//   {
//     id: '1',
//     title: 'فن التصالح مع الذات',
//     description: 'رحلة بصرية تأخذكِ إلى أعماق نفسكِ لتفهمي مشاعركِ بوضوح.',
//     image_url: 'https://picsum.photos/seed/self1/800/450',
//     type: ContentType.VIDEO,
//     price: 49,
//     duration: '15:20',
//     fullContent: 'محتوى الفيديو الكامل الحصري متاح هنا...'
//   },
//   {
//     id: '2',
//     title: 'دليل المرأة للتوازن النفسي',
//     description: 'كتاب شامل يجمع بين العلم والتجربة الشخصية لتنظيم حياتكِ العاطفية.',
//     image_url: 'https://picsum.photos/seed/book1/800/450',
//     type: ContentType.BOOK,
//     price: 35,
//     author: 'د. ليلى أحمد',
//     fullContent: 'هذا الكتاب يهدف لمساعدتكِ في العثور على التوازن الضائع...'
//   },
//   {
//     id: '3',
//     title: 'كيف تتعاملين مع القلق اليومي؟',
//     description: 'خطوات عملية وبسيطة لتهدئة العقل في عالم مزدحم.',
//     image_url: 'https://picsum.photos/seed/article1/800/450',
//     type: ContentType.ARTICLE,
//     price: 15,
//     fullContent: 'القلق هو استجابة طبيعية، ولكن عندما يصبح عائقاً يجب التدخل بممارسات يومية...'
//   },
//   {
//     id: '4',
//     title: 'جلسة استشارية خاصة - 45 دقيقة',
//     description: 'تحدثي مع المختصة في جو من السرية التامة والدعم المطلق.',
//     image_url: 'https://picsum.photos/seed/session1/800/450',
//     type: ContentType.SESSION,
//     price: 250,
//     fullContent: 'جلسة مباشرة عبر الفيديو لمدة 45 دقيقة لمناقشة تحدياتكِ الشخصية.'
//   },
//   {
//     id: '5',
//     title: 'التأمل الصباحي للسلام',
//     description: 'ابدئي يومكِ بطاقة إيجابية وهدوء نفسي لا مثيل له.',
//     image_url: 'https://picsum.photos/seed/meditation/800/450',
//     type: ContentType.VIDEO,
//     price: 20,
//     duration: '10:00',
//     fullContent: 'اجلسي في وضعية مريحة، وأغمضي عينيكِ...'
//   }
// ];
