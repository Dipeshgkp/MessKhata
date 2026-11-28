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
  markAllAsRead: string;
  recentAlerts: string;
  allCaughtUp: string;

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
  specialMealBadge: string;
  specialMealNameLabel: string;
  specialMealPriceLabel: string;
  specialMealPriceTag: string;
  specialMealDifferenceTag: string;
  specialMealIncludedTag: string;
  monthlyPlanMembersHeading: string;
  monthlyPlanIncludedOption: string;
  monthlyPlanSurchargeOption: string;

  // Paneer & Chicken Specials
  paneerSpecial: string;
  chickenSpecial: string;
  paneerSpecialPriceTag: string;
  chickenSpecialPriceTag: string;
  paneerSpecialDifferenceTag: string;
  chickenSpecialDifferenceTag: string;
  paneerPlatesLabel: string;
  chickenPlatesLabel: string;
  firstTimeSpecialPromptTitle: string;
  firstTimeSpecialPromptSubtitle: string;
  defaultSpecialChoiceLabel: string;
  specialPreferenceSavedToast: string;
  selectSpecialDish: string;

  // Student Passbook & Khata
  passbookTitle: string;
  monthDueLabel: string;
  monthlyBillDueTitle: string;
  monthlyBillDueCardTitle: string;
  itemizedSummaryTitle: string;
  regularMealsLabel: string;
  specialMealsLabel: string;
  skipsDiscountLabel: string;
  paidAmountLabel: string;
  totalNetDueLabel: string;
  previousMonthFinalBill: string;
  currentMonthRunningCharges: string;
  sendBillOnWhatsApp: string;
  monthlyBillsGeneratedTitle: string;
  billingCycleRuleTitle: string;
  billingCycleRuleSubtitle: string;
  billingCycleCalendarFirstTitle: string;
  billingCycleCalendarFirstSubtitle: string;
  billingCycleCalendarFirstBadge: string;
  billingCycleJoiningAnniversaryTitle: string;
  billingCycleJoiningAnniversarySubtitle: string;
  billingCycleLabel: string;
  cycleFirstOfMonth: string;
  nextBillingDateLabel: string;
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
  backToKitchen: string;
  close: string;

  // Owner Mess Setup Wizard & Stepper
  ownerMessSetupWizard: string;
  printQr: string;
  printQrStandee: string;
  setupProgress: string;
  readyToPublish: string;
  stepOfFiveCompleted: string;
  stepBasicsTitle: string;
  stepBasicsSubtitle: string;
  stepScheduleTitle: string;
  stepScheduleSubtitle: string;
  stepPortionsTitle: string;
  stepPortionsSubtitle: string;
  stepPlansTitle: string;
  stepPlansSubtitle: string;
  stepRulesTitle: string;
  stepRulesSubtitle: string;

  // Step 1: Basics
  step1Heading: string;
  step1Subheading: string;
  messNameLabel: string;
  messNamePlaceholder: string;
  messLocationLabel: string;
  messLocationPlaceholder: string;
  ownerContactPhoneLabel: string;
  studentQuickJoinCode: string;
  directLink: string;
  viewQrStandee: string;
  listInStudentDiscovery: string;
  publicBadge: string;
  inviteOnlyBadge: string;
  discoveryDescription: string;
  areaLandmarkLabel: string;
  dietTypeLabel: string;
  pureVeg: string;
  vegNonVeg: string;

  // Step 2: Schedule
  step2Heading: string;
  step2Subheading: string;
  addCustomSlot: string;
  quickPresets: string;
  servingStartTime: string;
  servingEndTime: string;
  openWeekdays: string;
  presetLunchOnly: string;
  presetDinnerOnly: string;
  presetLunchDinner: string;
  presetThreeSlots: string;
  morningBreakfast: string;
  lunch: string;
  eveningSnacks: string;
  dinner: string;

  // Step 3: Portions
  step3Heading: string;
  step3Subheading: string;
  slotPortionsHeading: string;
  primaryDietPortions: string;
  defaultBadge: string;
  customSpecialHeading: string;
  customSpecialSub: string;
  addCustomOption: string;
  portionNamePlaceholder: string;
  pricePlaceholder: string;
  shortNotePlaceholder: string;

  // Step 4: Plans
  step4Heading: string;
  step4Subheading: string;
  payPerMealHeading: string;
  mostFlexible: string;
  payPerMealDesc: string;
  monthlyFlatHeading: string;
  predictableRevenue: string;
  monthlyFlatDesc: string;
  monthlyPackagePriceLabel: string;
  enableSkipCredit: string;
  creditPerSkipLabel: string;
  maxSkipsCreditedLabel: string;

  // Step 5: Rules & Cutoffs
  step5Heading: string;
  step5Subheading: string;
  skipCutoffRuleSuffix: string;
  servingPrefix: string;
  cutoffDayLabel: string;
  sameDayCutoffBadge: string;
  previousDayCutoffBadge: string;
  sameDayOption: string;
  previousDayOption: string;
  cutoffDeadlineTimeLabel: string;
  studentsMustSkipBefore: string;
  onThePreviousDay: string;
  onTheSameDay: string;
  afterCutoffLockedDesc: string;
  walkInGuestHeading: string;
  walkInGuestDesc: string;
  allowSelfPauseHeading: string;
  allowSelfPauseDesc: string;
  ownerUpiIdLabel: string;
  ownerUpiIdHint: string;

  // Review & Navigation
  configReview: string;
  configReviewDesc: string;
  editRules: string;
  publishMessAndActivate: string;
  previousStep: string;
  reviewAndFinish: string;
  stepPrefix: string;
  stepOf: string;
  openDaysWeek: string;
  customSpecialsPrefix: string;
  weekdayMon: string;
  weekdayTue: string;
  weekdayWed: string;
  weekdayThu: string;
  weekdayFri: string;
  weekdaySat: string;
  weekdaySun: string;

  // Settings & Kitchen extras
  settingsSubtitle: string;
  messProfile: string;
  copyLink: string;
  copied: string;
  upiPaymentTitle: string;
  uploadQrImage: string;
  manageHolidays: string;
  deleteMessRequest: string;
  needSupportHelp: string;
  contactSupportDesk: string;
  allMembers: string;
  pendingMark: string;
  allEating: string;
  searchMemberPlaceholder: string;
  markAllExpectedEaten: string;
  realtimeKitchenSync: string;
  updatedJustNow: string;
  markedEatenRevenue: string;
  totalExpectedRevenue: string;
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
    markAllAsRead: "Mark all as read",
    recentAlerts: "Recent Alerts",
    allCaughtUp: "All caught up! No unread notifications.",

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
    specialMealBadge: "Special Meal",
    specialMealNameLabel: "Special Meal Name",
    specialMealPriceLabel: "Special Meal Price (₹)",
    specialMealPriceTag: "Special Meal • ₹{price}",
    specialMealDifferenceTag: "Special • +₹{diff} Extra",
    specialMealIncludedTag: "Special Meal • Included (₹0)",
    monthlyPlanMembersHeading: "Monthly Plan Members",
    monthlyPlanIncludedOption: "Included (₹0 extra)",
    monthlyPlanSurchargeOption: "Charge Difference (+₹{diff})",

    // Paneer & Chicken Specials
    paneerSpecial: "Paneer Special",
    chickenSpecial: "Chicken Special",
    paneerSpecialPriceTag: "Paneer Special • ₹{price}",
    chickenSpecialPriceTag: "Chicken Special • ₹{price}",
    paneerSpecialDifferenceTag: "Paneer • +₹{diff} Extra",
    chickenSpecialDifferenceTag: "Chicken • +₹{diff} Extra",
    paneerPlatesLabel: "Paneer Plates",
    chickenPlatesLabel: "Chicken Plates",
    firstTimeSpecialPromptTitle: "First-time setup: Which dish should we select by default on Special Days?",
    firstTimeSpecialPromptSubtitle: "You can change your selection anytime before cutoff.",
    defaultSpecialChoiceLabel: "Default Special Meal Preference",
    specialPreferenceSavedToast: "Special meal preference saved successfully.",
    selectSpecialDish: "Choose Your Special Dish",

    // Student Passbook & Khata
    passbookTitle: "Passbook & Ledger",
    monthDueLabel: "This Month's Due",
    monthlyBillDueTitle: "Monthly Mess Bill Ready",
    monthlyBillDueCardTitle: "Monthly Bill Due",
    itemizedSummaryTitle: "Itemized Bill Summary",
    regularMealsLabel: "Regular Meals",
    specialMealsLabel: "Special Meals",
    skipsDiscountLabel: "Skips Saved / Credit",
    paidAmountLabel: "Paid Amount",
    totalNetDueLabel: "Total Net Due",
    previousMonthFinalBill: "Previous Month Final Bill",
    currentMonthRunningCharges: "Current Month Running",
    sendBillOnWhatsApp: "Send Bill on WhatsApp",
    monthlyBillsGeneratedTitle: "Monthly Bills Ready",
    billingCycleRuleTitle: "Monthly Billing & Reminder Rule",
    billingCycleRuleSubtitle: "Choose how monthly dues are generated and when students receive payment reminders.",
    billingCycleCalendarFirstTitle: "1st of Every Month",
    billingCycleCalendarFirstSubtitle: "All students get billed & notified on the 1st of every month. Mid-month joiners are automatically prorated.",
    billingCycleCalendarFirstBadge: "Recommended for Register Messes",
    billingCycleJoiningAnniversaryTitle: "1 Month from Joining Date",
    billingCycleJoiningAnniversarySubtitle: "Each student gets billed & notified automatically when 1 month completes from their join date (e.g., joined 9th -> billed next 9th).",
    billingCycleLabel: "Billing Cycle",
    cycleFirstOfMonth: "1st of Every Month",
    nextBillingDateLabel: "Next Bill",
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
    backToKitchen: "Back to Kitchen",
    close: "Close",

    // Owner Mess Setup Wizard & Stepper
    ownerMessSetupWizard: "Owner Mess Setup Wizard",
    printQr: "Print QR",
    printQrStandee: "Print QR Standee",
    setupProgress: "Setup Progress",
    readyToPublish: "Ready to Publish",
    stepOfFiveCompleted: "of 5 Completed",
    stepBasicsTitle: "Basics",
    stepBasicsSubtitle: "Name, address & QR standee",
    stepScheduleTitle: "Schedule",
    stepScheduleSubtitle: "Meal slots & 7-day timings",
    stepPortionsTitle: "Portions & Rates",
    stepPortionsSubtitle: "Half and Full plate pricing",
    stepPlansTitle: "Billing Plans",
    stepPlansSubtitle: "Pay-per-meal or monthly flat",
    stepRulesTitle: "Rules & Cutoffs",
    stepRulesSubtitle: "Skip cutoff, pause & UPI ID",

    // Step 1: Basics
    step1Heading: "Mess Basics & Quick Join",
    step1Subheading: "Your unique mess identifier, address, and printable QR standee for hostel dining tables.",
    messNameLabel: "Mess / Tiffin Name",
    messNamePlaceholder: "e.g. Sai Krupa Tiffin & Mess",
    messLocationLabel: "Mess Location / Campus Area",
    messLocationPlaceholder: "e.g. Lane 4, Near MIT World Peace University, Kothrud, Pune",
    ownerContactPhoneLabel: "Owner Contact Phone (WhatsApp)",
    studentQuickJoinCode: "Student Quick-Join Code",
    directLink: "Direct Link:",
    viewQrStandee: "View QR Standee",
    listInStudentDiscovery: "List my mess in student discovery",
    publicBadge: "Public",
    inviteOnlyBadge: "Invite-Only",
    discoveryDescription:
      "When ON, students can find your mess name, landmark, and veg/non-veg tag. Your phone number and UPI ID stay private until you approve them.",
    areaLandmarkLabel: "Area / Campus Landmark",
    dietTypeLabel: "Diet Type",
    pureVeg: "Pure Veg",
    vegNonVeg: "Veg / Non-Veg",

    // Step 2: Schedule
    step2Heading: "Meal Slots & Weekday Schedule",
    step2Subheading: "Configure serving timings and days open. Supports 1, 2, or 3+ custom meal slots.",
    addCustomSlot: "Add Custom Slot",
    quickPresets: "Quick Preset Configurations",
    servingStartTime: "Serving Start Time",
    servingEndTime: "Serving End Time",
    openWeekdays: "Open Weekdays",
    presetLunchOnly: "Lunch Only",
    presetDinnerOnly: "Dinner Only",
    presetLunchDinner: "Lunch & Dinner",
    presetThreeSlots: "Morning, Lunch & Dinner",
    morningBreakfast: "Breakfast / Morning",
    lunch: "Lunch",
    eveningSnacks: "Evening Snacks",
    dinner: "Dinner",

    // Step 3: Portions
    step3Heading: "Portion Types & Pricing",
    step3Subheading: "Define Half ₹60, Full ₹80, or custom meal options for each configured slot.",
    slotPortionsHeading: "Slot Portions",
    primaryDietPortions: "Primary Diet Portions",
    defaultBadge: "Default",
    customSpecialHeading: "Custom Meal & Special Thalis (Optional)",
    customSpecialSub: "Hidden by default. Toggle ON per day in the Daily Menu Manager.",
    addCustomOption: "Add Custom Option",
    portionNamePlaceholder: "Portion Name",
    pricePlaceholder: "Price (₹)",
    shortNotePlaceholder: "Short note (e.g. extra curry & sweet)",

    // Step 4: Plans
    step4Heading: "Billing Plan Styles",
    step4Subheading: "Enable one or more customer billing options for your mess.",
    payPerMealHeading: "Pay-Per-Meal (Actual Consumed)",
    mostFlexible: "Most Flexible",
    payPerMealDesc: "Billed per plate eaten or expected. ₹0 charged when student skips before cutoff.",
    monthlyFlatHeading: "Monthly Flat Package (Fixed Advance)",
    predictableRevenue: "Predictable Revenue",
    monthlyFlatDesc: "Fixed monthly subscription fee paid at beginning of cycle.",
    monthlyPackagePriceLabel: "Monthly Package Price (₹)",
    enableSkipCredit: "Enable Skip Credit Deduction Rule",
    creditPerSkipLabel: "Credit per meal skipped (₹)",
    maxSkipsCreditedLabel: "Max skips credited / month",

    // Step 5: Rules & Cutoffs
    step5Heading: "Cutoff Rules & Operations",
    step5Subheading: "Prevent food waste and late skip disputes with automated cutoff enforcement.",
    skipCutoffRuleSuffix: "Skip Cutoff Rule",
    servingPrefix: "Serving:",
    cutoffDayLabel: "Cutoff Day",
    sameDayCutoffBadge: "Same Day Cutoff",
    previousDayCutoffBadge: "Previous Day Cutoff",
    sameDayOption: "Same Day",
    previousDayOption: "Previous Day",
    cutoffDeadlineTimeLabel: "Cutoff Deadline Time",
    studentsMustSkipBefore: "Students must skip before",
    onThePreviousDay: "on the previous day",
    onTheSameDay: "on the same day",
    afterCutoffLockedDesc: "After cutoff, student app disables skip toggle and kitchen plate count is locked.",
    walkInGuestHeading: "Walk-in Guest Mode",
    walkInGuestDesc: "Allow one-time walk-ins or guest eaters without monthly membership.",
    allowSelfPauseHeading: "Allow Student Self-Pause",
    allowSelfPauseDesc: "Students can declare 3-15 day pauses during semester exams or vacation.",
    ownerUpiIdLabel: "Owner UPI ID (for Auto QR Bill Payments)",
    ownerUpiIdHint: "Students scan and pay dues directly to this VPA",

    // Review & Navigation
    configReview: "Configuration Review",
    configReviewDesc: "Review your setup rules. Click \"Publish Mess\" to make your join code and live headcount active.",
    editRules: "Edit Rules",
    publishMessAndActivate: "Publish Mess & Activate",
    previousStep: "Previous Step",
    reviewAndFinish: "Review & Finish",
    stepPrefix: "Step",
    stepOf: "Step",
    openDaysWeek: "Open 7 Days a week",
    customSpecialsPrefix: "Custom Specials:",
    weekdayMon: "Mon",
    weekdayTue: "Tue",
    weekdayWed: "Wed",
    weekdayThu: "Thu",
    weekdayFri: "Fri",
    weekdaySat: "Sat",
    weekdaySun: "Sun",

    // Settings & Kitchen extras
    settingsSubtitle: "Manage operating rules, portion prices, UPI QR code, and student cutoff enforcement.",
    messProfile: "Mess Profile",
    copyLink: "Copy Link",
    copied: "Copied",
    upiPaymentTitle: "UPI ID & Payment Collection",
    uploadQrImage: "Upload New QR Image",
    manageHolidays: "Manage Holidays",
    deleteMessRequest: "Request Mess Deletion",
    needSupportHelp: "Need assistance with your mess setup?",
    contactSupportDesk: "Contact the dedicated MessKhata owner support desk",
    allMembers: "All Members",
    pendingMark: "Pending Mark",
    allEating: "All Eating",
    searchMemberPlaceholder: "Search member by name...",
    markAllExpectedEaten: "Mark All Remaining Expected as Eaten",
    realtimeKitchenSync: "Realtime Kitchen Sync",
    updatedJustNow: "Updated just now",
    markedEatenRevenue: "Marked Eaten Revenue",
    totalExpectedRevenue: "Total Expected Slot Revenue",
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
    navToday: "आज",
    navKitchen: "रसोई",
    navMembers: "सदस्य",
    navMenu: "व्यंजन",
    navDues: "खाता",
    navPassbook: "पासबुक",
    navSettings: "सेटिंग",
    navAccount: "खाता",
    navHolidays: "छुट्टियां",
    activeMessLabel: "सक्रिय मेस",
    managedMessLabel: "प्रबंधित मेस",
    codePrefix: "कोड:",
    studentRoleBadge: "छात्र",
    ownerRoleBadge: "मालिक",
    notificationsTitle: "सूचनाएं",
    noNotifications: "कोई नई सूचना नहीं है",
    markAllAsRead: "सभी को पढ़ा हुआ चिन्हित करें",
    recentAlerts: "हाल की सूचनाएं",
    allCaughtUp: "सब कुछ देखा गया! कोई नई सूचना नहीं है।",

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
    specialMealBadge: "विशेष भोजन",
    specialMealNameLabel: "विशेष दावत का नाम",
    specialMealPriceLabel: "विशेष थाली मूल्य (₹)",
    specialMealPriceTag: "विशेष भोजन • ₹{price}",
    specialMealDifferenceTag: "विशेष • +₹{diff} अतिरिक्त",
    specialMealIncludedTag: "विशेष भोजन • शामिल (₹0)",
    monthlyPlanMembersHeading: "मासिक प्लान सदस्य",
    monthlyPlanIncludedOption: "शामिल (₹0 अतिरिक्त)",
    monthlyPlanSurchargeOption: "अंतर शुल्क (+₹{diff})",

    // Paneer & Chicken Specials
    paneerSpecial: "पनीर विशेष",
    chickenSpecial: "चिकन विशेष",
    paneerSpecialPriceTag: "पनीर विशेष • ₹{price}",
    chickenSpecialPriceTag: "चिकन विशेष • ₹{price}",
    paneerSpecialDifferenceTag: "पनीर • +₹{diff} अतिरिक्त",
    chickenSpecialDifferenceTag: "चिकन • +₹{diff} अतिरिक्त",
    paneerPlatesLabel: "पनीर थालियां",
    chickenPlatesLabel: "चिकन थालियां",
    firstTimeSpecialPromptTitle: "पहली बार चयन: विशेष दिनों पर आपके लिए कौन सा व्यंजन पहले से चुना जाए?",
    firstTimeSpecialPromptSubtitle: "आप इसे अंतिम समय से पहले कभी भी बदल सकते हैं।",
    defaultSpecialChoiceLabel: "विशेष भोजन की स्थायी पसंद",
    specialPreferenceSavedToast: "विशेष भोजन की पसंद सुरक्षित की गई।",
    selectSpecialDish: "अपना विशेष व्यंजन चुनें",

    // Student Passbook & Khata
    passbookTitle: "हिसाब-किताब",
    monthDueLabel: "इस महीने का बकाया",
    monthlyBillDueTitle: "मासिक मेस बिल तैयार",
    monthlyBillDueCardTitle: "मासिक बिल बकाया",
    itemizedSummaryTitle: "बिल का विवरण",
    regularMealsLabel: "नियमित भोजन",
    specialMealsLabel: "विशेष भोजन",
    skipsDiscountLabel: "खाना रद्द छूट",
    paidAmountLabel: "जमा राशि",
    totalNetDueLabel: "कुल बकाया",
    previousMonthFinalBill: "पिछले माह का अंतिम बिल",
    currentMonthRunningCharges: "चालू माह का खर्च",
    sendBillOnWhatsApp: "व्हाट्सएप पर बिल भेजें",
    monthlyBillsGeneratedTitle: "मासिक बिल तैयार",
    billingCycleRuleTitle: "मासिक बिल और रिमाइंडर नियम",
    billingCycleRuleSubtitle: "चुनें कि मासिक देय राशि कैसे बनती है और छात्रों को भुगतान का रिमाइंडर कब भेजा जाता है।",
    billingCycleCalendarFirstTitle: "हर महीने की 1 तारीख",
    billingCycleCalendarFirstSubtitle: "सभी छात्रों का बिल हर महीने की 1 तारीख को बनता है और सूचना मिलती है। बीच महीने में जुड़ने वालों का शुल्क आनुपातिक होता है।",
    billingCycleCalendarFirstBadge: "रजिस्टर मेस के लिए अनुशंसित",
    billingCycleJoiningAnniversaryTitle: "जुड़ने की तारीख से 1 महीना",
    billingCycleJoiningAnniversarySubtitle: "प्रत्येक छात्र को जुड़ने की तारीख से 1 महीना पूरा होने पर स्वतः बिल और सूचना मिलती है (जैसे 9 को जुड़े -> अगले महीने 9 को बिल)।",
    billingCycleLabel: "बिलिंग चक्र",
    cycleFirstOfMonth: "हर महीने की 1 तारीख",
    nextBillingDateLabel: "अगला बिल",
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
    backToKitchen: "रसोई पर वापस जाएं",
    close: "बंद करें",

    // Owner Mess Setup Wizard & Stepper
    ownerMessSetupWizard: "मेस सेटअप मार्गदर्शक",
    printQr: "QR कार्ड प्रिंट करें",
    printQrStandee: "QR कार्ड प्रिंट करें",
    setupProgress: "सेटअप प्रगति",
    readyToPublish: "प्रकाशित करने के लिए तैयार",
    stepOfFiveCompleted: "5 में से चरण पूरे",
    stepBasicsTitle: "बुनियादी जानकारी",
    stepBasicsSubtitle: "नाम, पता और QR कार्ड",
    stepScheduleTitle: "भोजन का समय",
    stepScheduleSubtitle: "भोजन की पाली और साप्ताहिक समय",
    stepPortionsTitle: "थाली और दर",
    stepPortionsSubtitle: "आधी और पूरी थाली के दाम",
    stepPlansTitle: "बिलिंग योजना",
    stepPlansSubtitle: "प्रति थाली या मासिक शुल्क",
    stepRulesTitle: "नियम और अंतिम समय",
    stepRulesSubtitle: "भोजन रद्द समय, छुट्टी और UPI",

    // Step 1: Basics
    step1Heading: "मेस की बुनियादी जानकारी और त्वरित कोड",
    step1Subheading: "आपकी मेस का विशिष्ट कोड, पता और भोजन टेबल हेतु प्रिंट करने योग्य QR कार्ड।",
    messNameLabel: "मेस / टिफिन का नाम",
    messNamePlaceholder: "उदा. साई कृपा टिफिन व मेस",
    messLocationLabel: "मेस का पता / परिसर",
    messLocationPlaceholder: "उदा. गली नंबर 4, कॉलेज के पास, पुणे",
    ownerContactPhoneLabel: "मालिक का संपर्क फोन (व्हाट्सएप)",
    studentQuickJoinCode: "छात्रों के जुड़ने का कोड",
    directLink: "सीधा लिंक:",
    viewQrStandee: "QR कार्ड देखें",
    listInStudentDiscovery: "छात्र खोज में मेरी मेस दिखाएं",
    publicBadge: "सार्वजनिक",
    inviteOnlyBadge: "केवल आमंत्रण",
    discoveryDescription:
      "चालू करने पर छात्र आपकी मेस का नाम, मुख्य स्थान और शाकाहारी/मांसाहारी देख सकेंगे। आपका फोन नंबर और UPI मंज़ूरी मिलने तक निजी रहेंगे।",
    areaLandmarkLabel: "क्षेत्र / मुख्य पहचान स्थान",
    dietTypeLabel: "भोजन का प्रकार",
    pureVeg: "शुद्ध शाकाहारी",
    vegNonVeg: "शाकाहारी व मांसाहारी",

    // Step 2: Schedule
    step2Heading: "भोजन का समय और साप्ताहिक दिवस",
    step2Subheading: "परोसने का समय और चालू दिन तय करें। 1, 2 या 3+ समय जोड़ सकते हैं।",
    addCustomSlot: "नया भोजन समय जोड़ें",
    quickPresets: "त्वरित पूर्व-निर्धारित समय",
    servingStartTime: "परोसना शुरू होने का समय",
    servingEndTime: "परोसना समाप्त होने का समय",
    openWeekdays: "सप्ताह के खुले दिन",
    presetLunchOnly: "केवल दोपहर का भोजन",
    presetDinnerOnly: "केवल रात का भोजन",
    presetLunchDinner: "दोपहर व रात का भोजन",
    presetThreeSlots: "सुबह, दोपहर व रात",
    morningBreakfast: "सुबह का नाश्ता",
    lunch: "दोपहर का भोजन",
    eveningSnacks: "शाम का नाश्ता",
    dinner: "रात का भोजन",

    // Step 3: Portions
    step3Heading: "थाली के प्रकार और दाम",
    step3Subheading: "प्रत्येक समय के लिए आधी थाली ₹60, पूरी थाली ₹80 या अन्य विकल्प तय करें।",
    slotPortionsHeading: "थाली के प्रकार",
    primaryDietPortions: "मुख्य थालियां",
    defaultBadge: "मुख्य थाली",
    customSpecialHeading: "विशेष थालियां व व्यंजन (वैकल्पिक)",
    customSpecialSub: "दैनिक मेन्यू में आवश्यकतानुसार चालू कर सकते हैं।",
    addCustomOption: "विशेष थाली जोड़ें",
    portionNamePlaceholder: "थाली का नाम",
    pricePlaceholder: "दाम (₹)",
    shortNotePlaceholder: "संक्षिप्त विवरण (उदा. अतिरिक्त सब्ज़ी व मीठा)",

    // Step 4: Plans
    step4Heading: "बिलिंग और सदस्यता योजनाएं",
    step4Subheading: "अपनी मेस के लिए एक या अधिक भुगतान योजनाएं चालू करें।",
    payPerMealHeading: "प्रति थाली भुगतान (खाए अनुसार)",
    mostFlexible: "सबसे सुविधाजनक",
    payPerMealDesc: "जितनी थालियां खाई जाएं केवल उतना बिल। समय से पहले छुट्टी बताने पर ₹0 शुल्क।",
    monthlyFlatHeading: "मासिक एकमुश्त पैकेज (निश्चित अग्रिम)",
    predictableRevenue: "निश्चित मासिक आय",
    monthlyFlatDesc: "महीने की शुरुआत में निश्चित शुल्क लिया जाता है।",
    monthlyPackagePriceLabel: "मासिक पैकेज दर (₹)",
    enableSkipCredit: "छुट्टी पर बिल में छूट (क्रेडिट) नियम चालू करें",
    creditPerSkipLabel: "प्रति छुट्टी छूट राशि (₹)",
    maxSkipsCreditedLabel: "महीने में अधिकतम छूट योग्य छुट्टियां",

    // Step 5: Rules & Cutoffs
    step5Heading: "अंतिम समय और संचालन नियम",
    step5Subheading: "तय समय के बाद भोजन रद्द होने से रोकें और खाना बर्बाद होने से बचाएं।",
    skipCutoffRuleSuffix: "रद्द करने का अंतिम समय",
    servingPrefix: "परोसने का समय:",
    cutoffDayLabel: "छुट्टी बताने का दिन",
    sameDayCutoffBadge: "उसी दिन का अंतिम समय",
    previousDayCutoffBadge: "एक दिन पहले का अंतिम समय",
    sameDayOption: "उसी दिन",
    previousDayOption: "एक दिन पहले",
    cutoffDeadlineTimeLabel: "रद्द करने की अंतिम समय-सीमा",
    studentsMustSkipBefore: "छात्रों को",
    onThePreviousDay: "एक दिन पहले तक भोजन रद्द करना होगा।",
    onTheSameDay: "उसी दिन तक भोजन रद्द करना होगा।",
    afterCutoffLockedDesc: "अंतिम समय के बाद छात्र भोजन रद्द नहीं कर पाएंगे और रसोई की गिनती लॉक हो जाएगी।",
    walkInGuestHeading: "अतिरिक्त अतिथि / मेहमान मोड",
    walkInGuestDesc: "बिना मासिक सदस्यता वाले नए व कभी-कभार आने वाले मेहमानों की अनुमति दें।",
    allowSelfPauseHeading: "छात्रों को लंबी छुट्टी (पॉज़) की अनुमति दें",
    allowSelfPauseDesc: "परीक्षा या छुट्टियों के दौरान छात्र 3-15 दिनों की छुट्टी दर्ज कर सकते हैं।",
    ownerUpiIdLabel: "मालिक का UPI ID (QR बिल भुगतान हेतु)",
    ownerUpiIdHint: "छात्र QR कोड स्कैन करके सीधे इस पते पर बकाया राशि का भुगतान करेंगे",

    // Review & Navigation
    configReview: "नियम समीक्षा",
    configReviewDesc: "अपने बनाए नियमों की जांच करें। मेस कोड और रसोई की गिनती चालू करने के लिए \"मेस प्रकाशित करें\" पर क्लिक करें।",
    editRules: "नियम बदलें",
    publishMessAndActivate: "मेस प्रकाशित करें और चालू करें",
    previousStep: "पिछला चरण",
    reviewAndFinish: "समीक्षा करें और पूरा करें",
    stepPrefix: "चरण",
    stepOf: "चरण",
    openDaysWeek: "सप्ताह के सातों दिन खुला",
    customSpecialsPrefix: "विशेष थालियां:",
    weekdayMon: "सोम",
    weekdayTue: "मंगल",
    weekdayWed: "बुध",
    weekdayThu: "गुरु",
    weekdayFri: "शुक्र",
    weekdaySat: "शनि",
    weekdaySun: "रवि",

    // Settings & Kitchen extras
    settingsSubtitle: "नियम, थाली की दरें, UPI QR और अंतिम समय का प्रबंधन करें।",
    messProfile: "मेस विवरण",
    copyLink: "लिंक कॉपी करें",
    copied: "कॉपी हो गया",
    upiPaymentTitle: "UPI और भुगतान प्राप्ति",
    uploadQrImage: "नया QR फोटो लगाएं",
    manageHolidays: "छुट्टियों का प्रबंधन करें",
    deleteMessRequest: "मेस हटाने का अनुरोध",
    needSupportHelp: "मेस व्यवस्था में सहायता चाहिए?",
    contactSupportDesk: "मेसखाता सहायता केंद्र से संपर्क करें",
    allMembers: "सभी सदस्य",
    pendingMark: "बाकी सदस्य",
    allEating: "खाना खाने वाले",
    searchMemberPlaceholder: "सदस्य का नाम खोजें...",
    markAllExpectedEaten: "बाकी सभी को खाना खिलाया दर्ज करें",
    realtimeKitchenSync: "रसोई का सीधा मिलान",
    updatedJustNow: "अभी-अभी अपडेट हुआ",
    markedEatenRevenue: "खाए गए भोजन की राशि",
    totalExpectedRevenue: "अपेक्षित कुल राशि",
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
    navToday: "आज",
    navKitchen: "स्वयंपाक",
    navMembers: "सभासद",
    navMenu: "पदार्थ",
    navDues: "खाते",
    navPassbook: "पासबुक",
    navSettings: "सेटिंग्ज",
    navAccount: "खाते",
    navHolidays: "सुट्ट्या",
    activeMessLabel: "सक्रिय मेस",
    managedMessLabel: "व्यवस्थापित मेस",
    codePrefix: "कोड:",
    studentRoleBadge: "विद्यार्थी",
    ownerRoleBadge: "मालक",
    notificationsTitle: "सूचना",
    noNotifications: "कोणतीही नवीन सूचना नाही",
    markAllAsRead: "सर्व वाचलेले म्हणून चिन्हांकित करा",
    recentAlerts: "अलीकडील सूचना",
    allCaughtUp: "सर्व पाहिले! कोणतीही न वाचलेली सूचना नाही.",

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
    specialMealBadge: "विशेष जेवण",
    specialMealNameLabel: "विशेष मेजवानीचे नाव",
    specialMealPriceLabel: "विशेष ताटाचा दर (₹)",
    specialMealPriceTag: "विशेष जेवण • ₹{price}",
    specialMealDifferenceTag: "विशेष • +₹{diff} जादा",
    specialMealIncludedTag: "विशेष जेवण • समाविष्ट (₹0)",
    monthlyPlanMembersHeading: "मासिक योजना सदस्य",
    monthlyPlanIncludedOption: "समाविष्ट (₹0 जादा)",
    monthlyPlanSurchargeOption: "फरक शुल्क (+₹{diff})",

    // Paneer & Chicken Specials
    paneerSpecial: "पनीर विशेष",
    chickenSpecial: "चिकन विशेष",
    paneerSpecialPriceTag: "पनीर विशेष • ₹{price}",
    chickenSpecialPriceTag: "चिकन विशेष • ₹{price}",
    paneerSpecialDifferenceTag: "पनीर • +₹{diff} जादा",
    chickenSpecialDifferenceTag: "चिकन • +₹{diff} जादा",
    paneerPlatesLabel: "पनीर ताटे",
    chickenPlatesLabel: "चिकन ताटे",
    firstTimeSpecialPromptTitle: "पहिल्या वेळची निवड: विशेष दिवशी तुमच्यासाठी कोणता पदार्थ आधी निवडलेला असावा?",
    firstTimeSpecialPromptSubtitle: "तुम्ही ही निवड अंतिम वेळेपूर्वी कधीही बदलू शकता.",
    defaultSpecialChoiceLabel: "विशेष जेवणाची प्राथमिक निवड",
    specialPreferenceSavedToast: "विशेष जेवणाची निवड जतन केली.",
    selectSpecialDish: "तुमचा विशेष पदार्थ निवडा",

    // Student Passbook & Khata
    passbookTitle: "हिशोब वही",
    monthDueLabel: "या महिन्याची बाकी",
    monthlyBillDueTitle: "मासिक मेस बिल तयार",
    monthlyBillDueCardTitle: "मासिक बिल बाकी",
    itemizedSummaryTitle: "बिलाचा तपशील",
    regularMealsLabel: "नियमित जेवण",
    specialMealsLabel: "स्पेशल जेवण",
    skipsDiscountLabel: "जेवण रद्द सूट",
    paidAmountLabel: "जमा रक्कम",
    totalNetDueLabel: "एकूण बाकी",
    previousMonthFinalBill: "मागील महिन्याचे अंतिम बिल",
    currentMonthRunningCharges: "चालू महिन्याचा खर्च",
    sendBillOnWhatsApp: "व्हॉट्सॲपवर बिल पाठवा",
    monthlyBillsGeneratedTitle: "मासिक बिल तयार",
    billingCycleRuleTitle: "मासिक बिल आणि आठवण नियम",
    billingCycleRuleSubtitle: "मासिक देय रक्कम कशी तयार होते आणि विद्यार्थ्यांना देयकाची आठवण कधी पाठवली जाते ते निवडा.",
    billingCycleCalendarFirstTitle: "प्रत्येक महिन्याची 1 तारीख",
    billingCycleCalendarFirstSubtitle: "सर्व विद्यार्थ्यांचे बिल प्रत्येक महिन्याच्या 1 तारखेला तयार होते व सूचना मिळते. महिन्याच्या मध्ये जोडल्या गेलेल्यांचे शुल्क प्रमाणशीर आकारले जाते.",
    billingCycleCalendarFirstBadge: "नोंदणी मेससाठी शिफारस केलेले",
    billingCycleJoiningAnniversaryTitle: "प्रवेश तारखेपासून 1 महिना",
    billingCycleJoiningAnniversarySubtitle: "प्रत्येक विद्यार्थ्याला प्रवेशाच्या तारखेपासून 1 महिना पूर्ण झाल्यावर आपोआप बिल आणि सूचना मिळते (उदा. 9 ला जोडले -> पुढील 9 ला बिल).",
    billingCycleLabel: "बिलिंग सायकल",
    cycleFirstOfMonth: "प्रत्येक महिन्याची 1 तारीख",
    nextBillingDateLabel: "पुढील बिल",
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
    backToKitchen: "स्वयंपाकघराकडे परत जा",
    close: "बंद करा",

    // Owner Mess Setup Wizard & Stepper
    ownerMessSetupWizard: "मेस सेटअप मार्गदर्शक",
    printQr: "QR कार्ड प्रिंट करा",
    printQrStandee: "QR कार्ड प्रिंट करा",
    setupProgress: "सेटअप प्रगती",
    readyToPublish: "प्रकाशित करण्यासाठी तयार",
    stepOfFiveCompleted: "५ पैकी टप्पे पूर्ण",
    stepBasicsTitle: "प्राथमिक माहिती",
    stepBasicsSubtitle: "नाव, पत्ता आणि QR कार्ड",
    stepScheduleTitle: "जेवणाची वेळ",
    stepScheduleSubtitle: "जेवणाच्या वेळा आणि साप्ताहिक दिवस",
    stepPortionsTitle: "थाळी आणि दर",
    stepPortionsSubtitle: "अर्धी आणि पूर्ण थाळीचे दर",
    stepPlansTitle: "बिलिंग योजना",
    stepPlansSubtitle: "प्रति थाळी किंवा मासिक शुल्क",
    stepRulesTitle: "नियम आणि अंतिम वेळ",
    stepRulesSubtitle: "जेवण रद्द वेळ, सुट्टी आणि UPI",

    // Step 1: Basics
    step1Heading: "मेसची प्राथमिक माहिती आणि कोड",
    step1Subheading: "आपल्या मेसचा विशिष्ट कोड, पत्ता आणि टेबलवर ठेवण्यासाठी प्रिंट करण्यायोग्य QR कार्ड.",
    messNameLabel: "मेस / टिफिनचे नाव",
    messNamePlaceholder: "उदा. साई कृपा टिफिन व मेस",
    messLocationLabel: "मेसचा पत्ता / परिसर",
    messLocationPlaceholder: "उदा. गल्ली क्र. ४, कॉलेज जवळ, पुणे",
    ownerContactPhoneLabel: "मालकाचा संपर्क फोन (व्हॉट्सॲप)",
    studentQuickJoinCode: "विद्यार्थी जोडणी कोड",
    directLink: "थेट लिंक:",
    viewQrStandee: "QR कार्ड पहा",
    listInStudentDiscovery: "विद्यार्थी शोधात माझी मेस दाखवा",
    publicBadge: "सार्वजनिक",
    inviteOnlyBadge: "फक्त निमंत्रण",
    discoveryDescription:
      "सुरू केल्यास विद्यार्थी मेसचे नाव, पत्ता आणि शाकाहारी/मांसाहारी पाहू शकतील. आपला फोन व UPI मंजूर करेपर्यंत गोपनीय राहील.",
    areaLandmarkLabel: "परिसर / मुख्य ओळख",
    dietTypeLabel: "जेवणाचा प्रकार",
    pureVeg: "शुद्ध शाकाहारी",
    vegNonVeg: "शाकाहारी व मांसाहारी",

    // Step 2: Schedule
    step2Heading: "जेवणाची वेळ आणि साप्ताहिक दिवस",
    step2Subheading: "वाढण्याची वेळ आणि सुरू दिवस ठरवा. १, २ किंवा ३+ वेळा जोडता येतात.",
    addCustomSlot: "नवीन जेवणाची वेळ जोडा",
    quickPresets: "त्वरित पर्याय",
    servingStartTime: "सुरू होण्याची वेळ",
    servingEndTime: "समाप्त होण्याची वेळ",
    openWeekdays: "आठवड्याचे सुरू दिवस",
    presetLunchOnly: "फक्त दुपारचे जेवण",
    presetDinnerOnly: "फक्त रात्रीचे जेवण",
    presetLunchDinner: "दुपार आणि रात्रीचे जेवण",
    presetThreeSlots: "सकाळ, दुपार आणि रात्र",
    morningBreakfast: "सकाळचा नाश्ता",
    lunch: "दुपारचे जेवण",
    eveningSnacks: "संध्याकाळचा नाश्ता",
    dinner: "रात्रीचे जेवण",

    // Step 3: Portions
    step3Heading: "थाळीचे प्रकार आणि दर",
    step3Subheading: "प्रत्येक वेळेसाठी अर्धी थाळी ₹६०, पूर्ण थाळी ₹८० किंवा इतर दर ठरवा.",
    slotPortionsHeading: "थाळीचे प्रकार",
    primaryDietPortions: "मुख्य थाळ्या",
    defaultBadge: "मुख्य थाळी",
    customSpecialHeading: "विशेष थाळ्या व पदार्थ (ऐच्छिक)",
    customSpecialSub: "दैनिक मेन्यूमध्ये गरजेनुसार सुरू करू शकता.",
    addCustomOption: "विशेष थाळी जोडा",
    portionNamePlaceholder: "थाळीचे नाव",
    pricePlaceholder: "दर (₹)",
    shortNotePlaceholder: "थोडक्यात माहिती (उदा. जास्तीची भाजी व गोड)",

    // Step 4: Plans
    step4Heading: "बिलिंग आणि सभासदत्व योजना",
    step4Subheading: "आपल्या मेससाठी एक किंवा अधिक पेमेंट योजना सुरू करा.",
    payPerMealHeading: "प्रति थाळी पेमेंट (खाल्ल्यानुसार)",
    mostFlexible: "सर्वात सोपे",
    payPerMealDesc: "जितक्या थाळ्या खाल तेवढेच बिल. वेळेपूर्वी सुट्टी कळवल्यास ₹० आकारणी.",
    monthlyFlatHeading: "मासिक एकरकमी पॅकेज (निश्चित आगाऊ)",
    predictableRevenue: "निश्चित मासिक उत्पन्न",
    monthlyFlatDesc: "महिन्याच्या सुरुवातीला निश्चित शुल्क घेतले जाते.",
    monthlyPackagePriceLabel: "मासिक पॅकेज दर (₹)",
    enableSkipCredit: "सुट्टीवर बिलात सूट (क्रेडिट) नियम सुरू करा",
    creditPerSkipLabel: "प्रति सुट्टी सूट रक्कम (₹)",
    maxSkipsCreditedLabel: "महिन्यात जास्तीत जास्त सूट मिळणाऱ्या सुट्ट्या",

    // Step 5: Rules & Cutoffs
    step5Heading: "अंतिम वेळ आणि कामकाज नियम",
    step5Subheading: "ठरलेल्या वेळेनंतर जेवण रद्द होणे थांबवा आणि अन्न वाया जाणे टाळा.",
    skipCutoffRuleSuffix: "रद्द करण्याची अंतिम वेळ",
    servingPrefix: "वाढण्याची वेळ:",
    cutoffDayLabel: "सुट्टी कळवण्याचा दिवस",
    sameDayCutoffBadge: "त्याच दिवसाची अंतिम वेळ",
    previousDayCutoffBadge: "आदल्या दिवसाची अंतिम वेळ",
    sameDayOption: "त्याच दिवशी",
    previousDayOption: "आदल्या दिवशी",
    cutoffDeadlineTimeLabel: "रद्द करण्याची अंतिम वेळ",
    studentsMustSkipBefore: "विद्यार्थ्यांना",
    onThePreviousDay: "आदल्या दिवशीपर्यंत जेवण रद्द करावे लागेल.",
    onTheSameDay: "त्याच दिवशीपर्यंत जेवण रद्द करावे लागेल.",
    afterCutoffLockedDesc: "अंतिम वेळेनंतर विद्यार्थ्यांना जेवण रद्द करता येणार नाही आणि स्वयंपाकघरातील मोजणी लॉक होईल.",
    walkInGuestHeading: "बाहेरचे पाहुणे मोड",
    walkInGuestDesc: "विना मासिक सभासदत्व असलेल्या पाहुण्यांची सोय करा.",
    allowSelfPauseHeading: "विद्यार्थ्यांना लांब सुट्टीची मुभा द्या",
    allowSelfPauseDesc: "परीक्षेच्या काळात किंवा सुट्ट्यांमध्ये विद्यार्थी ३-१५ दिवसांची सुट्टी नोंदवू शकतात.",
    ownerUpiIdLabel: "मालकाचा UPI ID (QR बिल पेमेंटसाठी)",
    ownerUpiIdHint: "विद्यार्थी QR कोड स्कॅन करून थेट या पत्त्यावर बाकी रक्कम भरतील",

    // Review & Navigation
    configReview: "नियम तपासणी",
    configReviewDesc: "आपल्या नियमांची खात्री करा. मेस कोड आणि स्वयंपाकघरातील मोजणी सुरू करण्यासाठी \"मेस प्रकाशित करा\" वर क्लिक करा.",
    editRules: "नियम बदला",
    publishMessAndActivate: "मेस प्रकाशित करा आणि सुरू करा",
    previousStep: "मागील टप्पा",
    reviewAndFinish: "तपासा आणि पूर्ण करा",
    stepPrefix: "टप्पा",
    stepOf: "टप्पा",
    openDaysWeek: "आठवड्याचे सातही दिवस सुरू",
    customSpecialsPrefix: "विशेष थाळ्या:",
    weekdayMon: "सोम",
    weekdayTue: "मंगळ",
    weekdayWed: "बुध",
    weekdayThu: "गुरू",
    weekdayFri: "शुक्र",
    weekdaySat: "शनि",
    weekdaySun: "रवि",

    // Settings & Kitchen extras
    settingsSubtitle: "नियम, ताटांचे दर, UPI QR आणि अंतिम वेळेचे व्यवस्थापन करा.",
    messProfile: "मेस तपशील",
    copyLink: "लिंक कॉपी करा",
    copied: "कॉपी झाले",
    upiPaymentTitle: "UPI आणि पैसे जमा",
    uploadQrImage: "नवीन QR फोटो लावा",
    manageHolidays: "सुट्ट्यांचे व्यवस्थापन करा",
    deleteMessRequest: "मेस बंद करण्याची विनंती",
    needSupportHelp: "मेस व्यवस्थेत मदत हवी आहे का?",
    contactSupportDesk: "मेसखाता मदत केंद्राशी संपर्क साधा",
    allMembers: "सर्व सदस्य",
    pendingMark: "शिल्लक सदस्य",
    allEating: "जेवणारे सर्व",
    searchMemberPlaceholder: "सदस्याचे नाव शोधा...",
    markAllExpectedEaten: "उर्वरित सर्वांना जेवले नोंदवा",
    realtimeKitchenSync: "स्वयंपाकघर थेट ताळमेळ",
    updatedJustNow: "आत्ताच ताजे केले",
    markedEatenRevenue: "जेवलेल्या अन्नाची रक्कम",
    totalExpectedRevenue: "अपेक्षित एकूण रक्कम",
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
