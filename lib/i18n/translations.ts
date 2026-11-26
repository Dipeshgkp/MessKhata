export type Language = "en" | "hi" | "mr";

export interface TranslationDictionary {
  // Brand & Public Landing
  brandTagline: string;
  forStudents: string;
  forOwners: string;
  registerMess: string;
  findJoinMess: string;
  signIn: string;
  signOut: string;
  submitJoinRequest: string;
  approvalPending: string;
  heroHeadline: string;
  heroSubheadline: string;
  enterMessCodePlaceholder: string;
  searchButton: string;
  openDinerApp: string;
  openOwnerApp: string;
  homeLink: string;
  privacyLink: string;
  termsLink: string;
  supportLink: string;

  // Auth / Login
  loginTitle: string;
  loginSubtitle: string;
  tabStudent: string;
  tabOwner: string;
  studentLoginNotice: string;
  ownerLoginNotice: string;
  continueWithGoogle: string;
  orContinueWithEmail: string;
  emailLabel: string;
  sendMagicLink: string;
  sendingMagicLink: string;
  checkEmailNotice: string;

  // Onboarding
  onboardingTitle: string;
  onboardingSubtitle: string;
  fullNameLabel: string;
  phoneLabel: string;
  selectedRoleLabel: string;
  completeProfile: string;

  // Join & Membership Request
  joinTitle: string;
  joinSubtitle: string;
  choosePortionsForSlots: string;
  slotNotIncluded: string;
  monthlyPlanOption: string;
  payPerMealOption: string;
  selectAtLeastOneSlot: string;
  requestSentNotice: string;
  pendingNoticeDescription: string;
  checkStatusLater: string;

  // AppShell & Navigation
  navToday: string;
  navKitchen: string;
  navMembers: string;
  navMenu: string;
  navDues: string;
  navPassbook: string;
  navSettings: string;
  navAccount: string;
  navHolidays: string;
  activeMessLabel: string;
  managedMessLabel: string;
  codePrefix: string;
  studentRoleBadge: string;
  ownerRoleBadge: string;
  notificationsTitle: string;
  noNotifications: string;

  // Owner Kitchen
  kitchenTitle: string;
  todayCountLabel: string;
  expectedLabel: string;
  eatenLabel: string;
  skippedLabel: string;
  markEaten: string;
  markedEaten: string;
  walkInGuest: string;
  addWalkIn: string;
  cookSlip: string;
  printStandee: string;
  copyStandeeLink: string;
  liveHeadcount: string;
  noMealsToday: string;
  servingTime: string;
  shareCookSlip: string;

  // Owner Members
  membersTitle: string;
  pendingRequestsTab: string;
  activeMembersTab: string;
  pausedMembersTab: string;
  approve: string;
  reject: string;
  pauseMember: string;
  reactivateMember: string;
  removeMember: string;
  noPendingRequests: string;
  noActiveMembers: string;
  portionLabel: string;
  phoneCall: string;

  // Owner Dues & Khata
  duesTitle: string;
  totalDue: string;
  totalCollected: string;
  recordPayment: string;
  sendWhatsappReminder: string;
  amountInRupees: string;
  paymentMode: string;
  savePayment: string;
  allClear: string;
  paymentSaved: string;

  // Owner Holidays
  holidaysTitle: string;
  declareHoliday: string;
  holidayDate: string;
  holidaySlot: string;
  holidayReason: string;
  saveHoliday: string;
  noUpcomingHolidays: string;
  shareNoticeOnWhatsApp: string;
  sameDayHoliday: string;

  // Owner Settings & Setup
  settingsTitle: string;
  saveAndContinue: string;
  saveChanges: string;
  messBasics: string;
  scheduleSlots: string;
  portionsPrices: string;
  plansPricing: string;
  cutoffRules: string;
  walkInGuestMode: string;
  allowStudentPause: string;
  ownerUpiId: string;
  publishMess: string;
  savedSuccessfully: string;
  sameDay: string;
  previousDay: string;
  cutoffHelperText: string;

  // Student Today & Skips
  todayMealsTitle: string;
  mealsEatenCount: string;
  skipsSavedCount: string;
  khataDueCount: string;
  skipCutoffLabel: string;
  cutoffInLabel: string;
  cutoffPassed: string;
  skipMorning: string;
  skipLunch: string;
  skipDinner: string;
  undoMorningSkip: string;
  undoLunchSkip: string;
  undoDinnerSkip: string;
  confirmSkipTitle: string;
  confirmSkipButton: string;
  cancelButton: string;
  vacationPauseButton: string;
  pauseFromDate: string;
  pauseToDate: string;
  confirmPause: string;
  halfDiet: string;
  fullDiet: string;
  specialMealOptIn: string;

  // Student Passbook & Khata
  passbookTitle: string;
  monthDueLabel: string;
  iHavePaidButton: string;
  paymentNoticeSent: string;
  ledgerHistory: string;
  noTransactions: string;
  debitEntry: string;
  creditEntry: string;

  // Customer Account
  accountTitle: string;
  profileDetails: string;
  languageSettingTitle: string;
  languageSettingSubtitle: string;
  contactSupport: string;
  logOutButton: string;

  // Common UI
  loading: string;
  retry: string;
  viewAll: string;
  back: string;
  close: string;
}

export const TRANSLATIONS: Record<Language, TranslationDictionary> = {
  en: {
    // Brand & Public Landing
    brandTagline: "Digital Mess & Tiffin Khata",
    forStudents: "For Students & Diners",
    forOwners: "For Mess & Tiffin Owners",
    registerMess: "Register Your Mess",
    findJoinMess: "Find & Join Mess",
    signIn: "Sign In",
    signOut: "Sign Out",
    submitJoinRequest: "Submit Join Request",
    approvalPending: "Approval Pending",
    heroHeadline: "No More Food Waste. Transparent Tiffin Khata.",
    heroSubheadline:
      "Automated meal skips before cutoff, live kitchen plate counts, and zero-dispute monthly registers for student hostels and local messes.",
    enterMessCodePlaceholder: "Enter 6-letter mess code",
    searchButton: "Search",
    openDinerApp: "Open Diner Portal",
    openOwnerApp: "Open Owner Kitchen",
    homeLink: "Home",
    privacyLink: "Privacy",
    termsLink: "Terms",
    supportLink: "Support",

    // Auth / Login
    loginTitle: "Welcome to MessKhata",
    loginSubtitle: "Sign in with your Google account or email magic link",
    tabStudent: "Student / Diner",
    tabOwner: "Mess Owner",
    studentLoginNotice: "Sign in to skip meals, track daily thalis, and check your khata balance.",
    ownerLoginNotice: "Sign in to manage kitchen headcounts, record payments, and handle members.",
    continueWithGoogle: "Continue with Google",
    orContinueWithEmail: "Or continue with email",
    emailLabel: "Email Address",
    sendMagicLink: "Send Sign-in Link",
    sendingMagicLink: "Sending Link...",
    checkEmailNotice: "We sent a sign-in link to your email inbox.",

    // Onboarding
    onboardingTitle: "Set Up Your Profile",
    onboardingSubtitle: "Enter your contact details so your mess owner or diners can identify you.",
    fullNameLabel: "Full Name",
    phoneLabel: "WhatsApp / Mobile Number",
    selectedRoleLabel: "Your Selected Role",
    completeProfile: "Complete Profile",

    // Join & Membership Request
    joinTitle: "Join Mess",
    joinSubtitle: "Select your daily meals and diet portions to join.",
    choosePortionsForSlots: "Choose Diet Portions per Slot",
    slotNotIncluded: "Not Included",
    monthlyPlanOption: "Monthly Membership Plan",
    payPerMealOption: "Pay-Per-Meal (Daily Rate)",
    selectAtLeastOneSlot: "Please select at least 1 meal slot to join.",
    requestSentNotice: "Join Request Sent!",
    pendingNoticeDescription:
      "Your mess owner will review and approve your membership. You will be able to skip meals once approved.",
    checkStatusLater: "Check Status",

    // AppShell & Navigation
    navToday: "Today",
    navKitchen: "Kitchen",
    navMembers: "Members",
    navMenu: "Menu",
    navDues: "Dues",
    navPassbook: "Passbook",
    navSettings: "Settings",
    navAccount: "Account",
    navHolidays: "Holidays",
    activeMessLabel: "Active Mess",
    managedMessLabel: "Managed Mess",
    codePrefix: "Code:",
    studentRoleBadge: "Student",
    ownerRoleBadge: "Owner",
    notificationsTitle: "Notifications",
    noNotifications: "No new notifications",

    // Owner Kitchen
    kitchenTitle: "Kitchen",
    todayCountLabel: "Today's Plate Count",
    expectedLabel: "Expected",
    eatenLabel: "Eaten",
    skippedLabel: "Skipped",
    markEaten: "Mark Eaten",
    markedEaten: "Marked",
    walkInGuest: "Walk-in Guest",
    addWalkIn: "Add Walk-in Plate",
    cookSlip: "Cook Slip",
    printStandee: "Print QR Standee",
    copyStandeeLink: "Copy Link",
    liveHeadcount: "Live Kitchen Headcount",
    noMealsToday: "No meals scheduled for this slot today.",
    servingTime: "Serving Time",
    shareCookSlip: "Share Cook Slip on WhatsApp",

    // Owner Members
    membersTitle: "Members",
    pendingRequestsTab: "Pending Approval",
    activeMembersTab: "Active Members",
    pausedMembersTab: "Paused Members",
    approve: "Approve",
    reject: "Reject",
    pauseMember: "Pause Member",
    reactivateMember: "Reactivate",
    removeMember: "Remove",
    noPendingRequests: "No pending join requests.",
    noActiveMembers: "No active members currently.",
    portionLabel: "Diet Portion",
    phoneCall: "Call",

    // Owner Dues & Khata
    duesTitle: "Dues & Khata",
    totalDue: "Total Due",
    totalCollected: "Collected This Month",
    recordPayment: "Record Payment",
    sendWhatsappReminder: "WhatsApp Reminder",
    amountInRupees: "Amount (₹)",
    paymentMode: "Payment Method (Cash / UPI)",
    savePayment: "Save Payment",
    allClear: "Zero dues. All settled!",
    paymentSaved: "Payment recorded successfully.",

    // Owner Holidays
    holidaysTitle: "Mess Holidays",
    declareHoliday: "Declare Holiday",
    holidayDate: "Holiday Date",
    holidaySlot: "Meal Slot (All / Lunch / Dinner)",
    holidayReason: "Reason (e.g. Festival, Cleaning)",
    saveHoliday: "Announce Holiday",
    noUpcomingHolidays: "No upcoming holidays declared.",
    shareNoticeOnWhatsApp: "Share Notice on WhatsApp",
    sameDayHoliday: "Today (Emergency Closure)",

    // Owner Settings & Setup
    settingsTitle: "Mess Settings",
    saveAndContinue: "Save & Continue",
    saveChanges: "Save Changes",
    messBasics: "Mess Basics",
    scheduleSlots: "Schedule & Timings",
    portionsPrices: "Portions & Rates",
    plansPricing: "Membership Plans",
    cutoffRules: "Cutoff Rules",
    walkInGuestMode: "Walk-in Guest Mode",
    allowStudentPause: "Allow Student Self-Pause",
    ownerUpiId: "Owner UPI ID (for QR Payments)",
    publishMess: "Publish Mess & Activate",
    savedSuccessfully: "Settings saved successfully.",
    sameDay: "Same Day",
    previousDay: "Previous Day",
    cutoffHelperText: "After cutoff, diners cannot skip meals and headcounts lock.",

    // Student Today & Skips
    todayMealsTitle: "Today's Meals",
    mealsEatenCount: "Meals Eaten",
    skipsSavedCount: "Skips Saved",
    khataDueCount: "Khata Due",
    skipCutoffLabel: "Skip Cutoff",
    cutoffInLabel: "Cutoff in",
    cutoffPassed: "Cutoff Passed (Locked)",
    skipMorning: "Skip Morning",
    skipLunch: "Skip Lunch",
    skipDinner: "Skip Dinner",
    undoMorningSkip: "Undo Morning Skip",
    undoLunchSkip: "Undo Lunch Skip",
    undoDinnerSkip: "Undo Dinner Skip",
    confirmSkipTitle: "Confirm Meal Skip",
    confirmSkipButton: "Yes, Skip Meal",
    cancelButton: "Cancel",
    vacationPauseButton: "Going Home / Vacation Pause",
    pauseFromDate: "Pause From",
    pauseToDate: "Pause To",
    confirmPause: "Confirm Vacation Pause",
    halfDiet: "Half Diet",
    fullDiet: "Full Diet",
    specialMealOptIn: "Special Dish Opt-in",

    // Student Passbook & Khata
    passbookTitle: "Passbook & Ledger",
    monthDueLabel: "This Month's Due",
    iHavePaidButton: "I Have Paid",
    paymentNoticeSent: "Payment notice sent to mess owner.",
    ledgerHistory: "Transaction & Meal History",
    noTransactions: "No transactions recorded yet.",
    debitEntry: "Meal Charge",
    creditEntry: "Payment Received",

    // Customer Account
    accountTitle: "My Account",
    profileDetails: "Profile Details",
    languageSettingTitle: "Language / भाषा / भाषा निवडा",
    languageSettingSubtitle: "Choose your preferred display language",
    contactSupport: "Need Help? Contact Support",
    logOutButton: "Sign Out",

    // Common UI
    loading: "Loading...",
    retry: "Retry",
    viewAll: "View All",
    back: "Back",
    close: "Close",
  },

  hi: {
    // Brand & Public Landing
    brandTagline: "डिजिटल मेस और टिफिन खाता",
    forStudents: "छात्रों और खाने वालों के लिए",
    forOwners: "मेस और टिफिन मालिकों के लिए",
    registerMess: "अपनी मेस जोड़ें",
    findJoinMess: "मेस खोजें और जुड़ें",
    signIn: "लॉग इन करें",
    signOut: "बाहर निकलें",
    submitJoinRequest: "जुड़ने का अनुरोध भेजें",
    approvalPending: "मालिक की मंज़ूरी बाकी है",
    heroHeadline: "अन्न की बर्बादी रोकें। पारदर्शी टिफिन खाता।",
    heroSubheadline:
      "समय सीमा से पहले भोजन रद्द करने की सुविधा, रसोई में थालियों की सही गिनती, और छात्रों व मेस मालिकों के बीच बिना विवाद का मासिक हिसाब-किताब।",
    enterMessCodePlaceholder: "6 अक्षरों का मेस कोड दर्ज करें",
    searchButton: "खोजें",
    openDinerApp: "छात्र खाता खोलें",
    openOwnerApp: "रसोई खाता खोलें",
    homeLink: "होम",
    privacyLink: "गोपनीयता नीति",
    termsLink: "नियम व शर्तें",
    supportLink: "सहायता",

    // Auth / Login
    loginTitle: "मेसखाता में आपका स्वागत है",
    loginSubtitle: "अपने गूगल खाते या ईमेल लिंक से आसानी से प्रवेश करें",
    tabStudent: "छात्र / भोजन करने वाले",
    tabOwner: "मेस / टिफिन मालिक",
    studentLoginNotice: "छुट्टी दर्ज करने, दैनिक थाली देखने और बकाया जांचने के लिए लॉग इन करें।",
    ownerLoginNotice: "रसोई की गिनती देखने, भुगतान दर्ज करने और ग्राहकों के प्रबंधन के लिए लॉग इन करें।",
    continueWithGoogle: "गूगल से प्रवेश करें",
    orContinueWithEmail: "या ईमेल द्वारा प्रवेश करें",
    emailLabel: "ईमेल पता",
    sendMagicLink: "प्रवेश लिंक भेजें",
    sendingMagicLink: "लिंक भेजा जा रहा है...",
    checkEmailNotice: "हमने आपके ईमेल पर प्रवेश लिंक भेज दिया है।",

    // Onboarding
    onboardingTitle: "अपनी जानकारी दर्ज करें",
    onboardingSubtitle: "अपना नाम और संपर्क नंबर लिखें ताकि मेस मालिक या ग्राहक आपको पहचान सकें।",
    fullNameLabel: "पूरा नाम",
    phoneLabel: "व्हाट्सएप / मोबाइल नंबर",
    selectedRoleLabel: "आपकी भूमिका",
    completeProfile: "पंजीकरण पूरा करें",

    // Join & Membership Request
    joinTitle: "मेस से जुड़ें",
    joinSubtitle: "जुड़ने के लिए अपने भोजन का समय और थाली का प्रकार चुनें।",
    choosePortionsForSlots: "भोजन के समय अनुसार थाली चुनें",
    slotNotIncluded: "शामिल नहीं",
    monthlyPlanOption: "मासिक सदस्यता योजना",
    payPerMealOption: "प्रति थाली भुगतान (दैनिक दर)",
    selectAtLeastOneSlot: "कृपया कम से कम 1 समय का भोजन चुनें।",
    requestSentNotice: "अनुरोध सफलतापूर्वक भेजा गया!",
    pendingNoticeDescription:
      "मेस मालिक आपके अनुरोध की जांच करके मंज़ूरी देंगे। मंज़ूरी मिलते ही आप छुट्टी दर्ज कर सकेंगे।",
    checkStatusLater: "स्थिति देखें",

    // AppShell & Navigation
    navToday: "आज का भोजन",
    navKitchen: "रसोई (आज की गिनती)",
    navMembers: "सदस्य / ग्राहक",
    navMenu: "आज के व्यंजन",
    navDues: "बकाया खाता",
    navPassbook: "हिसाब-किताब",
    navSettings: "मेस नियम व सेटिंग",
    navAccount: "मेरा खाता",
    navHolidays: "मेस की छुट्टियां",
    activeMessLabel: "सक्रिय मेस",
    managedMessLabel: "प्रबंधित मेस",
    codePrefix: "कोड:",
    studentRoleBadge: "छात्र",
    ownerRoleBadge: "मालिक",
    notificationsTitle: "सूचनाएं",
    noNotifications: "कोई नई सूचना नहीं है",

    // Owner Kitchen
    kitchenTitle: "रसोई (आज की गिनती)",
    todayCountLabel: "आज की कुल थालियां",
    expectedLabel: "खाने वाले",
    eatenLabel: "खा लिया",
    skippedLabel: "छुट्टी पर",
    markEaten: "खाया दर्ज करें",
    markedEaten: "खा लिया",
    walkInGuest: "अतिरिक्त मेहमान",
    addWalkIn: "मेहमान थाली जोड़ें",
    cookSlip: "रसोईए की पर्ची",
    printStandee: "QR कार्ड प्रिंट करें",
    copyStandeeLink: "लिंक कॉपी करें",
    liveHeadcount: "रसोई की जीवंत गिनती",
    noMealsToday: "आज इस समय के लिए कोई भोजन निर्धारित नहीं है।",
    servingTime: "परोसने का समय",
    shareCookSlip: "व्हाट्सएप पर रसोईए की पर्ची भेजें",

    // Owner Members
    membersTitle: "सदस्य / ग्राहक",
    pendingRequestsTab: "मंज़ूरी बाकी",
    activeMembersTab: "सक्रिय सदस्य",
    pausedMembersTab: "अस्थायी रुके हुए",
    approve: "मंज़ूर करें",
    reject: "मना करें",
    pauseMember: "सदस्यता अस्थायी रोकें",
    reactivateMember: "पुनः चालू करें",
    removeMember: "हटाएं",
    noPendingRequests: "कोई नया अनुरोध लंबित नहीं है।",
    noActiveMembers: "वर्तमान में कोई सक्रिय सदस्य नहीं हैं।",
    portionLabel: "थाली का प्रकार",
    phoneCall: "कॉल करें",

    // Owner Dues & Khata
    duesTitle: "बकाया खाता",
    totalDue: "कुल बकाया",
    totalCollected: "इस महीने की कुल जमा",
    recordPayment: "जमा राशि दर्ज करें",
    sendWhatsappReminder: "व्हाट्सएप पर याद दिलाएं",
    amountInRupees: "राशि (₹)",
    paymentMode: "भुगतान का प्रकार (नकद / UPI)",
    savePayment: "जमा राशि सेव करें",
    allClear: "सब चुकता है! कोई बकाया नहीं।",
    paymentSaved: "जमा राशि सफलतापूर्वक दर्ज हुई।",

    // Owner Holidays
    holidaysTitle: "मेस की छुट्टियां",
    declareHoliday: "मेस की छुट्टी घोषित करें",
    holidayDate: "छुट्टी की तारीख",
    holidaySlot: "भोजन का समय (पूरा दिन / दोपहर / रात)",
    holidayReason: "छुट्टी का कारण (त्योहार, साफ-सफाई)",
    saveHoliday: "छुट्टी की सूचना जारी करें",
    noUpcomingHolidays: "कोई आगामी छुट्टी घोषित नहीं है।",
    shareNoticeOnWhatsApp: "व्हाट्सएप पर सूचना भेजें",
    sameDayHoliday: "आज (आकस्मिक छुट्टी)",

    // Owner Settings & Setup
    settingsTitle: "मेस नियम व सेटिंग",
    saveAndContinue: "सेव करें और आगे बढ़ें",
    saveChanges: "बदलाव सेव करें",
    messBasics: "मेस की बुनियादी जानकारी",
    scheduleSlots: "भोजन का समय व दिन",
    portionsPrices: "थाली के प्रकार व दरें",
    plansPricing: "सदस्यता योजनाएं",
    cutoffRules: "छुट्टी बताने का अंतिम समय",
    walkInGuestMode: "अतिरिक्त मेहमान की अनुमति",
    allowStudentPause: "छात्रों को लंबी छुट्टी की अनुमति दें",
    ownerUpiId: "मालिक का UPI पता (QR भुगतान हेतु)",
    publishMess: "मेस प्रकाशित करें और चालू करें",
    savedSuccessfully: "नियम सफलतापूर्वक सुरक्षित किए गए।",
    sameDay: "उसी दिन",
    previousDay: "पिछले दिन",
    cutoffHelperText: "अंतिम समय बीतने के बाद भोजन रद्द नहीं किया जा सकेगा और थालियों की गिनती तय हो जाएगी।",

    // Student Today & Skips
    todayMealsTitle: "आज का भोजन",
    mealsEatenCount: "खाया गया भोजन",
    skipsSavedCount: "बचाई गई छुट्टियां",
    khataDueCount: "कुल बकाया राशि",
    skipCutoffLabel: "छुट्टी बताने का अंतिम समय",
    cutoffInLabel: "अंतिम समय शेष",
    cutoffPassed: "समय समाप्त (गिनती बंद)",
    skipMorning: "सुबह का नाश्ता रद्द करें",
    skipLunch: "दोपहर का खाना रद्द करें",
    skipDinner: "रात का खाना रद्द करें",
    undoMorningSkip: "रद्द नाश्ता वापस जोड़ें",
    undoLunchSkip: "रद्द दोपहर का खाना वापस जोड़ें",
    undoDinnerSkip: "रद्द रात का खाना वापस जोड़ें",
    confirmSkipTitle: "भोजन रद्द करने की पुष्टि",
    confirmSkipButton: "हाँ, आज का खाना रद्द करें",
    cancelButton: "रहने दें",
    vacationPauseButton: "घर जा रहे हैं / लंबी छुट्टी पर रोकें",
    pauseFromDate: "कब से",
    pauseToDate: "कब तक",
    confirmPause: "छुट्टी की पुष्टि करें",
    halfDiet: "आधी थाली",
    fullDiet: "पूरी थाली",
    specialMealOptIn: "विशेष व्यंजन चाहिए",

    // Student Passbook & Khata
    passbookTitle: "हिसाब-किताब",
    monthDueLabel: "इस महीने का बकाया",
    iHavePaidButton: "मैंने पैसे भेज दिए हैं",
    paymentNoticeSent: "भुगतान की सूचना मेस मालिक को भेज दी गई है।",
    ledgerHistory: "लेन-देन और भोजन का इतिहास",
    noTransactions: "अभी तक कोई लेन-देन नहीं हुआ है।",
    debitEntry: "भोजन का शुल्क",
    creditEntry: "जमा भुगतान",

    // Customer Account
    accountTitle: "मेरा खाता",
    profileDetails: "मेरी जानकारी",
    languageSettingTitle: "भाषा चुनें / Select Language",
    languageSettingSubtitle: "ऐप में अपनी पसंदीदा भाषा चुनें",
    contactSupport: "सहायता चाहिए? हमसे संपर्क करें",
    logOutButton: "बाहर निकलें (लॉग आउट)",

    // Common UI
    loading: "कृपया प्रतीक्षा करें...",
    retry: "पुनः प्रयास करें",
    viewAll: "सभी देखें",
    back: "वापस जाएं",
    close: "बंद करें",
  },

  mr: {
    // Brand & Public Landing
    brandTagline: "डिजिटल मेस आणि टिफिन खाते",
    forStudents: "विद्यार्थी आणि जेवणाऱ्यांसाठी",
    forOwners: "मेस आणि टिफिन मालकांसाठी",
    registerMess: "तुमची मेस नोंदवा",
    findJoinMess: "मेस शोधा आणि जोडा",
    signIn: "लॉग इन करा",
    signOut: "बाहेर पडा",
    submitJoinRequest: "सामील होण्याची विनंती पाठवा",
    approvalPending: "मालकाची मंजुरी बाकी आहे",
    heroHeadline: "अन्नाची नासाडी थांबवा. पारदर्शक टिफिन खाते.",
    heroSubheadline:
      "वेळेच्या आत जेवण रद्द करण्याची सोय, स्वयंपाकघरातील ताटांची अचूक मोजणी, आणि विद्यार्थी व मेस मालकांमधील विनाविरोध मासिक हिशोब.",
    enterMessCodePlaceholder: "६ अक्षरी मेस कोड टाका",
    searchButton: "शोधा",
    openDinerApp: "विद्यार्थी खाते उघडा",
    openOwnerApp: "रसोई खाते उघडा",
    homeLink: "मुख्य पान",
    privacyLink: "गोपनीयता धोरण",
    termsLink: "नियम व अटी",
    supportLink: "मदत व संपर्क",

    // Auth / Login
    loginTitle: "मेसखाता मध्ये आपले स्वागत आहे",
    loginSubtitle: "आपल्या गुगल खात्याने किंवा ईमेल लिंकने सहज प्रवेश करा",
    tabStudent: "विद्यार्थी / जेवणारे",
    tabOwner: "मेस / टिफिन मालक",
    studentLoginNotice: "सुट्टी नोंदवण्यासाठी, दररोजचे जेवण पाहण्यासाठी आणि बाकी तपासण्यासाठी लॉग इन करा.",
    ownerLoginNotice: "ताटांची मोजणी पाहण्यासाठी, जमा रक्कम नोंदवण्यासाठी आणि ग्राहकांच्या व्यवस्थापनासाठी लॉग इन करा.",
    continueWithGoogle: "गुगलने प्रवेश करा",
    orContinueWithEmail: "किंवा ईमेलने प्रवेश करा",
    emailLabel: "ईमेल पत्ता",
    sendMagicLink: "प्रवेश लिंक पाठवा",
    sendingMagicLink: "दुवा पाठवत आहे...",
    checkEmailNotice: "आम्ही आपल्या ईमेलवर प्रवेश दुवा पाठवला आहे.",

    // Onboarding
    onboardingTitle: "आपली माहिती नोंदवा",
    onboardingSubtitle: "आपले नाव आणि संपर्क क्रमांक लिहा जेणेकरून मेस मालक किंवा ग्राहक आपल्याला ओळखू शकतील.",
    fullNameLabel: "पूर्ण नाव",
    phoneLabel: "व्हॉट्सॲप / मोबाईल नंबर",
    selectedRoleLabel: "आपली भूमिका",
    completeProfile: "नोंदणी पूर्ण करा",

    // Join & Membership Request
    joinTitle: "मेसशी जोडा",
    joinSubtitle: "सामील होण्यासाठी आपल्या जेवणाची वेळ आणि थाळीचा प्रकार निवडा.",
    choosePortionsForSlots: "वेळेनुसार थाळीचा प्रकार निवडा",
    slotNotIncluded: "समाविष्ट नाही",
    monthlyPlanOption: "मासिक सभासदत्व योजना",
    payPerMealOption: "दर ताट दर (दैनिक दर)",
    selectAtLeastOneSlot: "कृपया किमान एका वेळेचे जेवण निवडा.",
    requestSentNotice: "विनंती यशस्वीपणे पाठवली!",
    pendingNoticeDescription:
      "मेस मालक आपल्या विनंतीची पडताळणी करून मंजुरी देतील. मंजुरी मिळताच आपण सुट्टी नोंदवू शकाल.",
    checkStatusLater: "स्थिती पहा",

    // AppShell & Navigation
    navToday: "आजचे जेवण",
    navKitchen: "स्वयंपाकघर (आजची मोजणी)",
    navMembers: "सभासद / ग्राहक",
    navMenu: "आजचे पदार्थ",
    navDues: "बाकी खाते",
    navPassbook: "हिशोब वही",
    navSettings: "मेस नियम व सेटिंग्ज",
    navAccount: "माझे खाते",
    navHolidays: "मेसच्या सुट्ट्या",
    activeMessLabel: "सक्रिय मेस",
    managedMessLabel: "व्यवस्थापित मेस",
    codePrefix: "कोड:",
    studentRoleBadge: "विद्यार्थी",
    ownerRoleBadge: "मालक",
    notificationsTitle: "सूचना",
    noNotifications: "कोणतीही नवीन सूचना नाही",

    // Owner Kitchen
    kitchenTitle: "स्वयंपाकघर (आजची मोजणी)",
    todayCountLabel: "आजची एकूण ताटे",
    expectedLabel: "जेवणारे",
    eatenLabel: "जेवले",
    skippedLabel: "सुट्टीवर",
    markEaten: "जेवले नोंदवा",
    markedEaten: "नोंदवले",
    walkInGuest: "बाहेरचा पाहुणा",
    addWalkIn: "पाहुणा ताट जोडा",
    cookSlip: "स्वयंपाक्याची चिठ्ठी",
    printStandee: "QR कार्ड प्रिंट करा",
    copyStandeeLink: "लिंक कॉपी करा",
    liveHeadcount: "स्वयंपाकघरातील थेट मोजणी",
    noMealsToday: "आज या वेळेसाठी कोणतेही जेवण नियोजित नाही.",
    servingTime: "वाढण्याची वेळ",
    shareCookSlip: "व्हॉट्सॲपवर स्वयंपाक्याची चिठ्ठी पाठवा",

    // Owner Members
    membersTitle: "सभासद / ग्राहक",
    pendingRequestsTab: "मंजुरी बाकी",
    activeMembersTab: "सक्रिय सभासद",
    pausedMembersTab: "तात्पुरते थांबवलेले",
    approve: "मंजूर करा",
    reject: "नकार द्या",
    pauseMember: "सभासदत्व तात्पुरते थांबवा",
    reactivateMember: "पुन्हा सुरू करा",
    removeMember: "काढून टाका",
    noPendingRequests: "कोणतीही नवीन विनंती प्रलंबित नाही.",
    noActiveMembers: "सध्या कोणतेही सक्रिय सभासद नाहीत.",
    portionLabel: "थाळीचा प्रकार",
    phoneCall: "कॉल करा",

    // Owner Dues & Khata
    duesTitle: "बाकी खाते",
    totalDue: "एकूण बाकी",
    totalCollected: "या महिन्याची एकूण जमा",
    recordPayment: "जमा रक्कम नोंदवा",
    sendWhatsappReminder: "व्हॉट्सॲपवर आठवण पाठवा",
    amountInRupees: "रक्कम (₹)",
    paymentMode: "देण्याची पद्धत (रोख / UPI)",
    savePayment: "जमा रक्कम सेव्ह करा",
    allClear: "सर्व हिशोब चुकता आहे!",
    paymentSaved: "जमा रक्कम यशस्वीपणे नोंदवली.",

    // Owner Holidays
    holidaysTitle: "मेसच्या सुट्ट्या",
    declareHoliday: "मेसची सुट्टी जाहीर करा",
    holidayDate: "सुट्टीची तारीख",
    holidaySlot: "जेवणाची वेळ (पूर्ण दिवस / दुपार / रात्र)",
    holidayReason: "सुट्टीचे कारण (सण, स्वच्छता)",
    saveHoliday: "सुट्टी जाहीर करा",
    noUpcomingHolidays: "कोणतीही आगामी सुट्टी जाहीर केलेली नाही.",
    shareNoticeOnWhatsApp: "व्हॉट्सॲपवर सूचना पाठवा",
    sameDayHoliday: "आज (तातडीची सुट्टी)",

    // Owner Settings & Setup
    settingsTitle: "मेस नियम व सेटिंग्ज",
    saveAndContinue: "सेव्ह करा आणि पुढे जा",
    saveChanges: "बदल सेव्ह करा",
    messBasics: "मेसची प्राथमिक माहिती",
    scheduleSlots: "जेवणाची वेळ आणि दिवस",
    portionsPrices: "थाळीचे प्रकार आणि दर",
    plansPricing: "सभासदत्व योजना",
    cutoffRules: "सुट्टी कळवण्याची अंतिम वेळ",
    walkInGuestMode: "बाहेरच्या पाहुण्यांची सोय",
    allowStudentPause: "विद्यार्थ्यांना लांब सुट्टीची मुभा",
    ownerUpiId: "मालकाचा UPI पत्ता (QR पेमेंटसाठी)",
    publishMess: "मेस प्रकाशित करा आणि सुरू करा",
    savedSuccessfully: "नियम यशस्वीपणे जतन केले.",
    sameDay: "त्याच दिवशी",
    previousDay: "मागच्या दिवशी",
    cutoffHelperText: "अंतिम वेळ संपल्यानंतर जेवण रद्द करता येणार नाही आणि ताटांची मोजणी निश्चित होईल.",

    // Student Today & Skips
    todayMealsTitle: "आजचे जेवण",
    mealsEatenCount: "जेवलेली ताटे",
    skipsSavedCount: "वाचवलेल्या सुट्ट्या",
    khataDueCount: "एकूण बाकी रक्कम",
    skipCutoffLabel: "सुट्टी कळवण्याची अंतिम वेळ",
    cutoffInLabel: "अंतिम वेळ बाकी",
    cutoffPassed: "वेळ संपली (नोंदणी बंद)",
    skipMorning: "सकाळचा नाश्ता रद्द करा",
    skipLunch: "दुपारचे जेवण रद्द करा",
    skipDinner: "रात्रीचे जेवण रद्द करा",
    undoMorningSkip: "रद्द नाश्ता पुन्हा जोडा",
    undoLunchSkip: "रद्द दुपारचे जेवण पुन्हा जोडा",
    undoDinnerSkip: "रद्द रात्रीचे जेवण पुन्हा जोडा",
    confirmSkipTitle: "जेवण रद्द करण्याची खात्री",
    confirmSkipButton: "होय, आजचे जेवण रद्द करा",
    cancelButton: "रद्द करा",
    vacationPauseButton: "गावी जात आहात / लांब सुट्टी",
    pauseFromDate: "कधीपासून",
    pauseToDate: "कधीपर्यंत",
    confirmPause: "सुट्टी निश्चित करा",
    halfDiet: "अर्धी थाळी",
    fullDiet: "पूर्ण थाळी",
    specialMealOptIn: "विशेष पदार्थ हवा आहे",

    // Student Passbook & Khata
    passbookTitle: "हिशोब वही",
    monthDueLabel: "या महिन्याची बाकी",
    iHavePaidButton: "मी पैसे पाठवले आहेत",
    paymentNoticeSent: "पेमेंट केल्याची सूचना मेस मालकाला पाठवली आहे.",
    ledgerHistory: "व्यवहार आणि जेवणाचा इतिहास",
    noTransactions: "अद्याप कोणतेही व्यवहार झालेले नाहीत.",
    debitEntry: "जेवणाचे शुल्क",
    creditEntry: "जमा रक्कम",

    // Customer Account
    accountTitle: "माझे खाते",
    profileDetails: "माझी माहिती",
    languageSettingTitle: "भाषा निवडा / Select Language",
    languageSettingSubtitle: "अ‍ॅपसाठी आपली भाषा निवडा",
    contactSupport: "मदत हवी आहे? आमच्याशी संपर्क साधा",
    logOutButton: "बाहेर पडा (लॉग आउट)",

    // Common UI
    loading: "कृपया थांबा...",
    retry: "पुन्हा प्रयत्न करा",
    viewAll: "सर्व पहा",
    back: "मागे जा",
    close: "बंद करा",
  },
};

/**
 * Generate localized Cook Slip text for WhatsApp sharing
 */
export function formatCookSlipWhatsApp(params: {
  messName: string;
  slotName: string;
  dateStr: string;
  expectedCount: number;
  halfCount: number;
  fullCount: number;
  customList: { name: string; count: number }[];
  walkInCount: number;
  language: Language;
}): string {
  const {
    messName,
    slotName,
    dateStr,
    expectedCount,
    halfCount,
    fullCount,
    customList,
    walkInCount,
    language,
  } = params;

  if (language === "hi") {
    let msg = `*रसोईए की पर्ची (खाना बनाने की गिनती)* 🍲\n`;
    msg += `मेस: *${messName}*\n`;
    msg += `तारीख: *${dateStr}*\n`;
    msg += `समय: *${slotName}*\n`;
    msg += `----------------------------\n`;
    msg += `👥 कुल थालियां: *${expectedCount}*\n`;
    msg += `🥣 आधी थाली: *${halfCount}*\n`;
    msg += `🍽️ पूरी थाली: *${fullCount}*\n`;
    if (walkInCount > 0) {
      msg += `🚶 अतिरिक्त मेहमान: *${walkInCount}*\n`;
    }
    if (customList.length > 0) {
      msg += `✨ विशेष व्यंजन:\n`;
      customList.forEach((c) => {
        msg += `   • ${c.name}: ${c.count}\n`;
      });
    }
    msg += `----------------------------\n`;
    msg += `_मेसखाता द्वारा प्रेषित (MessKhata App)_`;
    return msg;
  }

  if (language === "mr") {
    let msg = `*स्वयंपाक्याची चिठ्ठी (जेवण बनवण्याची मोजणी)* 🍲\n`;
    msg += `मेस: *${messName}*\n`;
    msg += `तारीख: *${dateStr}*\n`;
    msg += `वेळ: *${slotName}*\n`;
    msg += `----------------------------\n`;
    msg += `👥 एकूण ताटे: *${expectedCount}*\n`;
    msg += `🥣 अर्धी थाळी: *${halfCount}*\n`;
    msg += `🍽️ पूर्ण थाळी: *${fullCount}*\n`;
    if (walkInCount > 0) {
      msg += `🚶 बाहेरचे पाहुणे: *${walkInCount}*\n`;
    }
    if (customList.length > 0) {
      msg += `✨ विशेष पदार्थ:\n`;
      customList.forEach((c) => {
        msg += `   • ${c.name}: ${c.count}\n`;
      });
    }
    msg += `----------------------------\n`;
    msg += `_मेसखाता द्वारे पाठवले (MessKhata App)_`;
    return msg;
  }

  // English fallback
  let msg = `*MessKhata Kitchen Cook Slip* 🍲\n`;
  msg += `Mess: *${messName}*\n`;
  msg += `Date: *${dateStr}*\n`;
  msg += `Slot: *${slotName}*\n`;
  msg += `----------------------------\n`;
  msg += `👥 Total Headcount: *${expectedCount}*\n`;
  msg += `🥣 Half Diet: *${halfCount}*\n`;
  msg += `🍽️ Full Diet: *${fullCount}*\n`;
  if (walkInCount > 0) {
    msg += `🚶 Walk-ins / Guests: *${walkInCount}*\n`;
  }
  if (customList.length > 0) {
    msg += `✨ Special Portions:\n`;
    customList.forEach((c) => {
      msg += `   • ${c.name}: ${c.count}\n`;
    });
  }
  msg += `----------------------------\n`;
  msg += `_Generated via MessKhata PWA_`;
  return msg;
}

/**
 * Generate localized WhatsApp Payment Reminder
 */
export function formatDuesReminderWhatsApp(params: {
  studentName: string;
  messName: string;
  dueAmountRupees: string;
  monthName: string;
  upiId?: string;
  language: Language;
}): string {
  const { studentName, messName, dueAmountRupees, monthName, upiId, language } =
    params;

  if (language === "hi") {
    let msg = `नमस्ते *${studentName}* जी,\n\n`;
    msg += `*${messName}* से आपका *${monthName}* का मेस शुल्क बकाया है:\n`;
    msg += `💰 कुल बकाया राशि: *₹${dueAmountRupees}*\n\n`;
    if (upiId) {
      msg += `आप सीधे इस UPI पते पर भुगतान कर सकते हैं:\n`;
      msg += `📲 UPI: *${upiId}*\n\n`;
    }
    msg += `कृपया समय पर भुगतान करें ताकि मेस सेवा सुचारू रूप से चलती रहे।\n`;
    msg += `धन्यवाद,\n*${messName}*`;
    return msg;
  }

  if (language === "mr") {
    let msg = `नमस्कार *${studentName}*,\n\n`;
    msg += `*${messName}* कडून आपल्या *${monthName}* महिन्याचे मेसचे बिल बाकी आहे:\n`;
    msg += `💰 एकूण बाकी रक्कम: *₹${dueAmountRupees}*\n\n`;
    if (upiId) {
      msg += `आपण थेट खालील UPI पत्त्यावर पैसे पाठवू शकता:\n`;
      msg += `📲 UPI: *${upiId}*\n\n`;
    }
    msg += `कृपया वेळेत पैसे जमा करावेत ही नम्र विनंती.\n`;
    msg += `धन्यवाद,\n*${messName}*`;
    return msg;
  }

  let msg = `Hello *${studentName}*,\n\n`;
  msg += `Friendly reminder from *${messName}* regarding your pending dues for *${monthName}*:\n`;
  msg += `💰 Total Due: *₹${dueAmountRupees}*\n\n`;
  if (upiId) {
    msg += `You can pay directly via UPI to:\n`;
    msg += `📲 UPI ID: *${upiId}*\n\n`;
  }
  msg += `Please settle the dues at your earliest convenience.\n`;
  msg += `Thank you,\n*${messName}*`;
  return msg;
}
