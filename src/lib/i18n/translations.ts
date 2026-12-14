export type Language = "en" | "ar";

export type TranslationKeys = {
  brandName: string;
  brandSubtitle: string;
  navMenu: string;
  navAdmin: string;
  langSwitchLabel: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  menuHeading: string;
  menuSubheading: string;
  menuLoading: string;
  menuError: string;
  menuRetry: string;
  menuEmpty: string;
  addToOrder: string;
  inCartLabel: string;
  currency: string;
  cartHeading: string;
  cartEmptyTitle: string;
  cartEmptyBody: string;
  clearCart: string;
  removeItem: string;
  decreaseQty: string;
  increaseQty: string;
  promoLabel: string;
  promoPlaceholder: string;
  applyPromo: string;
  applyingPromo: string;
  removePromo: string;
  promoAppliedBadge: string;
  subtotalLabel: string;
  discountLabel: string;
  totalLabel: string;
  placeOrder: string;
  placingOrder: string;
  orderSuccessEyebrow: string;
  orderSuccessTitle: string;
  orderSuccessSubtitle: string;
  orderIdLabel: string;
  orderStatusLabel: string;
  orderStatusPlaced: string;
  orderDateLabel: string;
  orderItemsHeading: string;
  startNewOrder: string;
  // Admin
  adminEyebrow: string;
  adminTitle: string;
  adminSubtitle: string;
  adminSignInTitle: string;
  adminSignInSubtitle: string;
  emailLabel: string;
  passwordLabel: string;
  signInButton: string;
  signingInButton: string;
  signOutButton: string;
  adminSignedInAs: string;
  adminUnauthorizedTitle: string;
  adminUnauthorizedBody: string;
  adminLoading: string;
  adminEmpty: string;
  createPromoTitle: string;
  editPromoTitle: string;
  newPromoButton: string;
  cancelButton: string;
  savePromoButton: string;
  savingPromoButton: string;
  codeFieldLabel: string;
  codeFieldHint: string;
  discountFieldLabel: string;
  maxUsesFieldLabel: string;
  activeFieldLabel: string;
  statusActive: string;
  statusInactive: string;
  usageLabel: string;
  editButton: string;
  activateButton: string;
  deactivateButton: string;
  promoCreatedSuccess: string;
  promoUpdatedSuccess: string;
  authInvalidCredentials: string;
  authSignInFailed: string;
  // Errors
  genericError: string;
  zeroDiscountError: string;
  invalidPromoInput: string;
  invalidAdminForm: string;
};

const en: TranslationKeys = {
  brandName: "Al-Majlis",
  brandSubtitle: "Specialty Coffee & Hospitality",
  navMenu: "Menu & Checkout",
  navAdmin: "Admin",
  langSwitchLabel: "العربية",
  heroEyebrow: "Artisanal Cafe Selection",
  heroTitle: "Curated for the Majlis Table",
  heroSubtitle:
    "Single-origin pours, slow-brewed karak, and warm pastries prepared to order.",
  menuHeading: "The Menu",
  menuSubheading: "Select items to build your order.",
  menuLoading: "Preparing the menu...",
  menuError: "We could not load the menu right now.",
  menuRetry: "Try Again",
  menuEmpty: "No menu items are currently available.",
  addToOrder: "Add to Order",
  inCartLabel: "in order",
  currency: "AED",
  cartHeading: "Your Order",
  cartEmptyTitle: "Your tray is empty",
  cartEmptyBody: "Choose coffee, tea, or pastries from the menu to begin.",
  clearCart: "Clear",
  removeItem: "Remove",
  decreaseQty: "Decrease quantity",
  increaseQty: "Increase quantity",
  promoLabel: "Promo Code",
  promoPlaceholder: "e.g. WELCOME10",
  applyPromo: "Apply",
  applyingPromo: "Checking...",
  removePromo: "Remove",
  promoAppliedBadge: "Applied",
  subtotalLabel: "Subtotal",
  discountLabel: "Discount",
  totalLabel: "Total",
  placeOrder: "Place Order",
  placingOrder: "Placing Order...",
  orderSuccessEyebrow: "Order Confirmed",
  orderSuccessTitle: "Thank you for your order",
  orderSuccessSubtitle: "Your selection is being prepared fresh.",
  orderIdLabel: "Order Reference",
  orderStatusLabel: "Status",
  orderStatusPlaced: "Placed",
  orderDateLabel: "Placed At",
  orderItemsHeading: "Order Summary",
  startNewOrder: "Start New Order",
  // Admin
  adminEyebrow: "Management Portal",
  adminTitle: "Promo Code Administration",
  adminSubtitle: "Create, update, and monitor promotional redemptions.",
  adminSignInTitle: "Admin Sign In",
  adminSignInSubtitle: "Sign in with your authorized administrator account.",
  emailLabel: "Email Address",
  passwordLabel: "Password",
  signInButton: "Sign In",
  signingInButton: "Signing In...",
  signOutButton: "Sign Out",
  adminSignedInAs: "Signed in as",
  adminUnauthorizedTitle: "Administrator Access Required",
  adminUnauthorizedBody:
    "Your account is authenticated, but it does not have administrator permissions.",
  adminLoading: "Loading promo codes...",
  adminEmpty: "No promo codes have been created yet.",
  createPromoTitle: "Create Promo Code",
  editPromoTitle: "Edit Promo Code",
  newPromoButton: "New Promo Code",
  cancelButton: "Cancel",
  savePromoButton: "Save Promo Code",
  savingPromoButton: "Saving...",
  codeFieldLabel: "Promo Code",
  codeFieldHint: "1–32 characters: letters, numbers, _ or -",
  discountFieldLabel: "Discount (%)",
  maxUsesFieldLabel: "Max Uses",
  activeFieldLabel: "Active",
  statusActive: "Active",
  statusInactive: "Inactive",
  usageLabel: "Uses",
  editButton: "Edit",
  activateButton: "Activate",
  deactivateButton: "Deactivate",
  promoCreatedSuccess: "Promo code created.",
  promoUpdatedSuccess: "Promo code updated.",
  authInvalidCredentials: "Invalid email or password.",
  authSignInFailed: "Unable to sign in right now. Please try again.",
  // Errors
  genericError: "Something went wrong. Please try again.",
  zeroDiscountError: "This promo code produces a zero discount for your current order.",
  invalidPromoInput: "Enter a valid promo code (letters, numbers, _ or -).",
  invalidAdminForm: "Please check all fields and try again.",
};

const ar: TranslationKeys = {
  brandName: "المجلس",
  brandSubtitle: "قهوة مختصة وضيافة أصيلة",
  navMenu: "القائمة والطلب",
  navAdmin: "الإدارة",
  langSwitchLabel: "English",
  heroEyebrow: "مختارات المقهى الفاخرة",
  heroTitle: "نكهات مُعدّة لمائدة المجلس",
  heroSubtitle:
    "قهوة مختصة، شاي كرك مُحضّر على مهل، ومخبوزات طازجة تُقدّم عند الطلب.",
  menuHeading: "القائمة",
  menuSubheading: "اختر الأصناف لإضافتها إلى طلبك.",
  menuLoading: "جارٍ تحضير القائمة...",
  menuError: "تعذر تحميل القائمة في الوقت الحالي.",
  menuRetry: "إعادة المحاولة",
  menuEmpty: "لا توجد أصناف متاحة حالياً.",
  addToOrder: "أضف للطلب",
  inCartLabel: "في الطلب",
  currency: "د.إ",
  cartHeading: "طلبك",
  cartEmptyTitle: "سلة الطلب فارغة",
  cartEmptyBody: "اختر من القهوة أو الشاي أو المخبوزات للبدء.",
  clearCart: "إفراغ",
  removeItem: "إزالة",
  decreaseQty: "إنقاص الكمية",
  increaseQty: "زيادة الكمية",
  promoLabel: "رمز الخصم",
  promoPlaceholder: "مثال: WELCOME10",
  applyPromo: "تطبيق",
  applyingPromo: "جارٍ التحقق...",
  removePromo: "إزالة",
  promoAppliedBadge: "مُطبّق",
  subtotalLabel: "المجموع الفرعي",
  discountLabel: "الخصم",
  totalLabel: "الإجمالي",
  placeOrder: "إتمام الطلب",
  placingOrder: "جارٍ إرسال الطلب...",
  orderSuccessEyebrow: "تم تأكيد الطلب",
  orderSuccessTitle: "شكراً لطلبك",
  orderSuccessSubtitle: "يتم الآن تحضير طلبك طازجاً.",
  orderIdLabel: "رقم المرجع",
  orderStatusLabel: "الحالة",
  orderStatusPlaced: "تم الطلب",
  orderDateLabel: "وقت الطلب",
  orderItemsHeading: "ملخص الطلب",
  startNewOrder: "بدء طلب جديد",
  // Admin
  adminEyebrow: "بوابة الإدارة",
  adminTitle: "إدارة رموز الخصم",
  adminSubtitle: "إنشاء وتحديث ومتابعة استخدامات رموز الخصم.",
  adminSignInTitle: "تسجيل دخول المشرف",
  adminSignInSubtitle: "سجّل الدخول بحساب المشرف المصرّح له.",
  emailLabel: "البريد الإلكتروني",
  passwordLabel: "كلمة المرور",
  signInButton: "تسجيل الدخول",
  signingInButton: "جارٍ تسجيل الدخول...",
  signOutButton: "تسجيل الخروج",
  adminSignedInAs: "تم تسجيل الدخول باسم",
  adminUnauthorizedTitle: "صلاحية المشرف مطلوبة",
  adminUnauthorizedBody:
    "تم التحقق من حسابك، ولكن لا يملك صلاحيات الإدارة.",
  adminLoading: "جارٍ تحميل رموز الخصم...",
  adminEmpty: "لم يتم إنشاء أي رموز خصم بعد.",
  createPromoTitle: "إنشاء رمز خصم",
  editPromoTitle: "تعديل رمز الخصم",
  newPromoButton: "رمز خصم جديد",
  cancelButton: "إلغاء",
  savePromoButton: "حفظ رمز الخصم",
  savingPromoButton: "جارٍ الحفظ...",
  codeFieldLabel: "رمز الخصم",
  codeFieldHint: "1–32 حرفاً: أحرف إنجليزية، أرقام، _ أو -",
  discountFieldLabel: "نسبة الخصم (%)",
  maxUsesFieldLabel: "الحد الأقصى للاستخدام",
  activeFieldLabel: "مفعّل",
  statusActive: "مفعّل",
  statusInactive: "غير مفعّل",
  usageLabel: "الاستخدامات",
  editButton: "تعديل",
  activateButton: "تفعيل",
  deactivateButton: "إيقاف",
  promoCreatedSuccess: "تم إنشاء رمز الخصم.",
  promoUpdatedSuccess: "تم تحديث رمز الخصم.",
  authInvalidCredentials: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
  authSignInFailed: "تعذر تسجيل الدخول حالياً. يرجى المحاولة مرة أخرى.",
  // Errors
  genericError: "حدث خطأ ما. يرجى المحاولة مرة أخرى.",
  zeroDiscountError: "رمز الخصم هذا لا يوفّر خصماً على طلبك الحالي.",
  invalidPromoInput: "أدخل رمز خصم صالحاً (أحرف، أرقام، _ أو -).",
  invalidAdminForm: "يرجى التحقق من جميع الحقول والمحاولة مرة أخرى.",
};

export const translations: Record<Language, TranslationKeys> = { en, ar };

const apiErrorMessages: Record<string, Record<Language, string>> = {
  INVALID_REQUEST: {
    en: "Please check your input and try again.",
    ar: "يرجى التحقق من البيانات المدخلة والمحاولة مرة أخرى.",
  },
  PROMO_INVALID: {
    en: "This promo code is not valid.",
    ar: "رمز الخصم هذا غير صالح.",
  },
  PROMO_INACTIVE: {
    en: "This promo code is currently inactive.",
    ar: "رمز الخصم هذا غير مفعّل حالياً.",
  },
  PROMO_USAGE_LIMIT_REACHED: {
    en: "This promo code has reached its usage limit.",
    ar: "وصل رمز الخصم هذا إلى الحد الأقصى للاستخدام.",
  },
  PROMO_DISCOUNT_ZERO: {
    en: "This promo code results in a AED 0.00 discount for this order.",
    ar: "ينتج عن رمز الخصم هذا خصم بقيمة 0.00 د.إ لهذا الطلب.",
  },
  PROMO_CODE_EXISTS: {
    en: "A promo code with that code already exists.",
    ar: "يوجد رمز خصم بنفس الاسم مسبقاً.",
  },
  PROMO_NOT_FOUND: {
    en: "Promo code not found.",
    ar: "لم يتم العثور على رمز الخصم.",
  },
  PROMO_MAX_USES_BELOW_USED_COUNT: {
    en: "Max uses cannot be lower than the current usage count.",
    ar: "لا يمكن أن يكون الحد الأقصى أقل من عدد الاستخدامات الحالي.",
  },
  PRODUCT_NOT_FOUND: {
    en: "One or more items in your cart are no longer available.",
    ar: "أحد الأصناف في سلتك لم يعد متوفراً.",
  },
  CHECKOUT_REQUOTE_REQUIRED: {
    en: "Menu prices or promo details changed. Please review your updated total and try again.",
    ar: "تغيّرت الأسعار أو تفاصيل الخصم. يرجى مراجعة الإجمالي والمحاولة مجدداً.",
  },
  UNAUTHORIZED: {
    en: "Your session has expired. Please sign in again.",
    ar: "انتهت جلستك. يرجى تسجيل الدخول مرة أخرى.",
  },
  FORBIDDEN: {
    en: "You do not have administrator permissions.",
    ar: "ليس لديك صلاحيات المشرف.",
  },
  DATABASE_ERROR: {
    en: "We are experiencing a temporary service issue. Please try again.",
    ar: "نواجه مشكلة مؤقتة في الخدمة. يرجى المحاولة مرة أخرى.",
  },
  SERVER_CONFIGURATION_ERROR: {
    en: "Service is temporarily unavailable. Please try again later.",
    ar: "الخدمة غير متاحة مؤقتاً. يرجى المحاولة لاحقاً.",
  },
  INTERNAL_ERROR: {
    en: "Something went wrong. Please try again.",
    ar: "حدث خطأ ما. يرجى المحاولة مرة أخرى.",
  },
};

export function translateApiError(
  code: string | undefined,
  lang: Language,
): string {
  if (code && apiErrorMessages[code]) {
    return apiErrorMessages[code][lang];
  }
  return translations[lang].genericError;
}

const productTranslations: Record<
  string,
  { nameAr: string; descriptionAr: string }
> = {
  Espresso: {
    nameAr: "إسبريسو",
    descriptionAr: "جرعة مضاعفة من قهوة الإسبريسو الخاصة بنا.",
  },
  Americano: {
    nameAr: "أمريكانو",
    descriptionAr: "إسبريسو ممزوج بالماء الساخن.",
  },
  "Signature Latte": {
    nameAr: "لاتيه المجلس الخاص",
    descriptionAr: "إسبريسو مع حليب مبخر ناعم.",
  },
  "Karak Tea": {
    nameAr: "شاي كرك",
    descriptionAr: "شاي بالحليب والتوابل مُحضّر على نار هادئة.",
  },
  "Butter Croissant": {
    nameAr: "كرواسون بالزبدة",
    descriptionAr: "كرواسون مقرمش مخبوز طازجاً في المقهى.",
  },
  "Date Cake": {
    nameAr: "كيكة التمر",
    descriptionAr: "كيكة التمر والهيل الغنية.",
  },
};

export function getLocalizedProduct(
  product: { name: string; description: string | null },
  lang: Language,
): { name: string; description: string | null } {
  if (lang === "en") {
    return product;
  }
  const match = productTranslations[product.name];
  if (!match) {
    return product;
  }
  return {
    name: match.nameAr,
    description: match.descriptionAr,
  };
}
