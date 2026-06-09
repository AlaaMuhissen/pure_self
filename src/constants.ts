export const API_BASE = (import.meta).env?.VITE_API_BASE_URL ?? "http://localhost:8080";

export const CLERK_ERRORS: Record<string, string> = {
  'Username must be between 4 and 64 characters long.':
    'يجب أن يكون اسم المستخدم بين 4 و 64 حرفاً.',
  'Password is too short':
    'كلمة المرور قصيرة جداً.',
  'Password has been found in an online data breach':
    'كلمة المرور غير آمنة، يرجى اختيار كلمة مرور أخرى.',
  'Password has been found in an online data breach. For account safety, please use a different password.':
    'كلمة المرور غير آمنة، يرجى اختيار كلمة مرور أخرى.',
  'That username is taken. Please try another.':
    'اسم المستخدم مستخدم بالفعل.',
  'Password is incorrect. Try again, or use another method.':
    'كلمة المرور غير صحيحة. جربي مرة أخرى، أو استخدمي طريقة أخرى.',
  "Couldn't find your account.":
    'تعذر العثور على حسابك. يرجى التحقق من اسم المستخدم أو البريد الإلكتروني وإعادة المحاولة.',
  'Identifier is invalid':
    'اسم المستخدم أو كلمة المرور غير صحيحة.',
  'Password is incorrect':
    'كلمة المرور غير صحيحة.',
  'Session already exists':
    'يوجد تسجيل دخول بالفعل.',
  'Please enter a valid username':
    'يرجى إدخال اسم مستخدم صحيح.',
  'Form param password is required':
    'كلمة المرور مطلوبة.',
  'Form param username is required':
    'اسم المستخدم مطلوب.',
  "That email address is taken. Please try another.":
    'البريد الإلكتروني مستخدم بالفعل.',
  "Incorrect password. Please try again.":
    'كلمة المرور غير صحيحة. يرجى المحاولة مرة أخرى.',
  "Your email address isn't verified. Please check your inbox and click the verification link.":
    'بريدك الإلكتروني غير مُحقق. يرجى التحقق من صندوق الوارد والنقر على رابط التحقق.',
  "You need to provide additional verification to perform this operation.":
    'تحتاج إلى تقديم تحقق إضافي لأداء هذا الإجراء.',
  
};


export const UI_STRINGS = {
  appName: 'أنا',
  tagline: 'مساحة آمنة لاكتشاف ذاتكِ والنمو بهدوء',
  startJourney: 'ابدئي رحلتكِ الآن',
  browseContent: 'تصفحي المكتبة',
  subscribeNow: 'اشتركي الآن',
  videos: 'فيديوهات',
  books: 'كُتيّبات',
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

