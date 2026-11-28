/**
 * Canonical Notification Helpers for MessKhata
 * Handles database persistence, owner/student routing, and i18n localization.
 */

import { createAdminClient } from "@/lib/supabase/admin";
import { formatTime12h } from "@/lib/utils/timeFormat";

export interface SendNotificationParams {
  userId: string;
  messId?: string;
  type: string;
  title: string;
  message: string;
  actionUrl?: string;
  metadata?: Record<string, any>;
}

/**
 * Send a notification to a specific user.
 */
export async function sendNotification({
  userId,
  messId,
  type,
  title,
  message,
  actionUrl,
  metadata = {},
}: SendNotificationParams): Promise<boolean> {
  try {
    const admin: any = createAdminClient();
    const payload = {
      ...metadata,
      action_url: actionUrl,
      message,
    };

    const { error } = await admin.from("notifications").insert({
      user_id: userId,
      mess_id: messId || null,
      type,
      title,
      body: message,
      payload,
      read_at: null,
    });

    if (error) {
      console.warn("sendNotification DB error:", error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.warn("sendNotification exception:", err);
    return false;
  }
}

/**
 * Send a notification to the owner of a mess.
 */
export async function sendOwnerNotification({
  messId,
  type,
  title,
  message,
  actionUrl,
  metadata = {},
}: Omit<SendNotificationParams, "userId"> & { messId: string }): Promise<boolean> {
  try {
    const admin: any = createAdminClient();
    const { data: mess } = await admin
      .from("messes")
      .select("owner_id")
      .eq("id", messId)
      .maybeSingle();

    if (mess?.owner_id) {
      return await sendNotification({
        userId: mess.owner_id,
        messId,
        type,
        title,
        message,
        actionUrl,
        metadata,
      });
    }
    return false;
  } catch (err) {
    console.warn("sendOwnerNotification error:", err);
    return false;
  }
}

/**
 * Broadcast a notification to all active student members of a mess.
 */
export async function sendBulkMessNotification({
  messId,
  type,
  title,
  message,
  actionUrl,
  metadata = {},
}: Omit<SendNotificationParams, "userId"> & { messId: string }): Promise<number> {
  try {
    const admin: any = createAdminClient();
    const { data: members } = await admin
      .from("memberships")
      .select("customer_id")
      .eq("mess_id", messId)
      .eq("status", "approved");

    if (!members || members.length === 0) return 0;

    const rows = members.map((m: any) => ({
      user_id: m.customer_id,
      mess_id: messId,
      type,
      title,
      body: message,
      payload: {
        ...metadata,
        action_url: actionUrl,
        message,
      },
      read_at: null,
    }));

    const { error } = await admin.from("notifications").insert(rows);
    if (error) {
      console.warn("sendBulkMessNotification error:", error.message);
      return 0;
    }
    return rows.length;
  } catch (err) {
    console.warn("sendBulkMessNotification exception:", err);
    return 0;
  }
}

/**
 * Format relative time in IST with language support:
 * "5m ago", "10:15 AM", "Yesterday, 10:15 AM", etc.
 */
export function formatNotificationRelativeTime(
  isoDateStr: string,
  lang: "en" | "hi" | "mr" = "en"
): string {
  try {
    const date = new Date(isoDateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffSecs = Math.floor(diffMs / 1000);
    const diffMins = Math.floor(diffSecs / 60);
    const diffHours = Math.floor(diffMins / 60);

    if (diffSecs < 60) {
      if (lang === "hi") return "अभी";
      if (lang === "mr") return "आत्ताच";
      return "Just now";
    }

    if (diffMins < 60) {
      if (lang === "hi") return `${diffMins} मि. पहले`;
      if (lang === "mr") return `${diffMins} मि. पूर्वी`;
      return `${diffMins}m ago`;
    }

    const timeStr = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }).format(date);

    if (diffHours < 24) {
      // Check if same IST day
      const todayIST = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);
      const dateIST = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(date);
      if (todayIST === dateIST) {
        return timeStr;
      }
      if (lang === "hi") return `कल, ${timeStr}`;
      if (lang === "mr") return `काल, ${timeStr}`;
      return `Yesterday, ${timeStr}`;
    }

    const datePart = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "numeric",
      month: "short",
    }).format(date);

    return `${datePart}, ${timeStr}`;
  } catch {
    return isoDateStr;
  }
}

/**
 * Get localized title and body for notification item based on user language.
 */
export function getLocalizedNotification(
  item: {
    type: string;
    title: string;
    message: string;
    metadata?: Record<string, any>;
  },
  lang: "en" | "hi" | "mr" = "en"
): { title: string; message: string } {
  if (lang === "en") {
    return { title: item.title, message: item.message };
  }

  const meta = item.metadata || {};
  const studentName = meta.studentName || meta.student_name || "";
  const slotName = meta.slotName || meta.slot || "";
  const dateStr = meta.dateStr || meta.date || "";
  const amountRupees = meta.amountRupees || (meta.amountPaise ? (meta.amountPaise / 100).toFixed(0) : "");
  const portion = meta.portion || "";
  const fromDate = meta.fromDate || "";
  const toDate = meta.toDate || "";

  switch (item.type) {
    case "join_request":
      if (lang === "hi") {
        return {
          title: "जुड़ने का नया अनुरोध",
          message: studentName
            ? `${studentName} ने आपकी मेस से जुड़ने का अनुरोध भेजा है।`
            : "एक नए छात्र ने आपकी मेस से जुड़ने का अनुरोध भेजा है।",
        };
      }
      return {
        title: "सामील होण्याची विनंती",
        message: studentName
          ? `${studentName} ने आपल्या मेसमध्ये सामील होण्याची विनंती पाठवली आहे.`
          : "नवीन विद्यार्थ्याने आपल्या मेसमध्ये सामील होण्याची विनंती पाठवली आहे.",
      };

    case "meal_skipped":
      if (lang === "hi") {
        return {
          title: "खाना रद्द किया",
          message: studentName
            ? `${studentName} ने ${slotName || "आगामी"} खाना रद्द किया (${dateStr || "आज"})।`
            : `एक छात्र ने खाना रद्द किया (${dateStr || "आज"})।`,
        };
      }
      return {
        title: "जेवण रद्द केले",
        message: studentName
          ? `${studentName} ने ${slotName || "पुढील"} जेवण रद्द केले (${dateStr || "आज"}).`
          : `एका विद्यार्थ्याने जेवण रद्द केले (${dateStr || "आज"}).`,
      };

    case "meal_unskipped":
      if (lang === "hi") {
        return {
          title: "रद्द खाना वापस लिया",
          message: studentName
            ? `${studentName} ने ${slotName || "आगामी"} खाने का रद्द होना वापस लिया (${dateStr || "आज"})।`
            : `खाने का रद्द होना वापस लिया गया (${dateStr || "आज"})।`,
        };
      }
      return {
        title: "रद्द जेवण पूर्ववत केले",
        message: studentName
          ? `${studentName} ने ${slotName || "पुढील"} जेवणाचा रद्द आदेश मागे घेतला (${dateStr || "आज"}).`
          : `जेवणाचा रद्द आदेश मागे घेतला गेला (${dateStr || "आज"}).`,
      };

    case "portion_changed":
      if (lang === "hi") {
        return {
          title: "खुराक में बदलाव",
          message: studentName
            ? `${studentName} ने खुराक बदलकर ${portion === "HALF" ? "हाफ (आधा)" : "फुल (पूरा)"} की।`
            : "छात्र ने अपनी खुराक में बदलाव किया।",
        };
      }
      return {
        title: "आहारात बदल",
        message: studentName
          ? `${studentName} ने आहार बदलून ${portion === "HALF" ? "हाफ (अर्धा)" : "फुल (पूर्ण)"} केला.`
          : "विद्यार्थ्याने आपल्या आहारात बदल केला.",
      };

    case "pause_declared":
      if (lang === "hi") {
        return {
          title: "छुट्टी / पॉज घोषित",
          message: studentName
            ? `${studentName} ने ${fromDate} से ${toDate} तक मेस में छुट्टी घोषित की।`
            : `मेस में ${fromDate} से ${toDate} तक छुट्टी घोषित की गई।`,
        };
      }
      return {
        title: "सुट्टी / पॉज जाहीर",
        message: studentName
          ? `${studentName} ने ${fromDate} ते ${toDate} दरम्यान सुट्टी जाहीर केली.`
          : `मेसमध्ये ${fromDate} ते ${toDate} दरम्यान सुट्टी जाहीर केली गेली.`,
      };

    case "payment_claimed":
    case "payment_claim":
      if (lang === "hi") {
        return {
          title: "भुगतान की सूचना",
          message: studentName
            ? `${studentName} ने ₹${amountRupees} का भुगतान करने की सूचना दी है। बकाया में जांचें।`
            : `₹${amountRupees} के भुगतान की सूचना मिली है।`,
        };
      }
      return {
        title: "पेमेंटची सूचना",
        message: studentName
          ? `${studentName} ने ₹${amountRupees} चे पेमेंट केल्याची नोंद केली आहे. थकबाकीमध्ये तपासा.`
          : `₹${amountRupees} च्या पेमेंटची सूचना मिळाली आहे.`,
      };

    case "membership_approved":
      if (lang === "hi") {
        return {
          title: "सदस्यता स्वीकृत! 🎉",
          message: "मेस में आपका स्वागत है! आपका खाना चालू हो गया है।",
        };
      }
      return {
        title: "सदस्यत्व मंजूर! 🎉",
        message: "मेसमध्ये आपले स्वागत आहे! आपले जेवण सुरू झाले आहे.",
      };

    case "membership_rejected":
      if (lang === "hi") {
        return {
          title: "आवेदन अस्वीकृत",
          message: "मेस में जुड़ने का आपका अनुरोध अस्वीकृत कर दिया गया है।",
        };
      }
      return {
        title: "अर्ज नाकारला",
        message: "मेसमध्ये सामील होण्याची आपली विनंती नाकारली गेली आहे.",
      };

    case "monthly_bill_due":
      if (lang === "hi") {
        return {
          title: "मासिक मेस बिल तैयार",
          message: `${meta.monthName || "माह"} का आपका बिल ₹${meta.totalDue || ""} है। कृपया भुगतान कर पुष्टि भेजें।`,
        };
      }
      if (lang === "mr") {
        return {
          title: "मासिक मेस बिल तयार",
          message: `${meta.monthName || "महिना"} चे आपले बिल ₹${meta.totalDue || ""} आहे. कृपया पेमेंट करून पुष्टी पाठवा.`,
        };
      }
      return {
        title: item.title,
        message: item.message,
      };

    case "monthly_bills_generated":
      if (lang === "hi") {
        return {
          title: "मासिक बिल तैयार",
          message: `₹${meta.grandTotal || 0} के कुल ${meta.count || 0} छात्रों के मासिक बिल संग्रह हेतु तैयार हैं।`,
        };
      }
      if (lang === "mr") {
        return {
          title: "मासिक बिल तयार",
          message: `₹${meta.grandTotal || 0} चे एकूण ${meta.count || 0} विद्यार्थ्यांचे मासिक बिल संकलनासाठी तयार आहेत.`,
        };
      }
      return {
        title: item.title,
        message: item.message,
      };

    case "menu_published":
      if (meta.isSpecial) {
        if (lang === "hi") {
          return {
            title: "विशेष दावत मेन्यू जारी! 🌟",
            message: `${slotName || "भोजन"} के लिए विशेष मेन्यू: ${meta.dishes || "विशेष व्यंजन"} (₹${meta.specialPrice || 120}/थाली)। यदि नहीं खाना है तो ${meta.cutoffTime || "समय"} से पहले छोड़ें।`,
          };
        }
        if (lang === "mr") {
          return {
            title: "विशेष मेजवानी मेनू प्रसिद्ध! 🌟",
            message: `${slotName || "जेवण"} साठी विशेष मेनू: ${meta.dishes || "विशेष पदार्थ"} (₹${meta.specialPrice || 120}/थाळी). नको असल्यास ${meta.cutoffTime || "वेळेपूर्वी"} वगळा.`,
          };
        }
        return {
          title: "Special Feast Menu Published! 🌟",
          message: `Special Menu Published for ${slotName || "Today"}: ${meta.dishes || "Special Dishes"} (₹${meta.specialPrice || 120}/plate). Skip before ${meta.cutoffTime || "cutoff"} if not eating.`,
        };
      }
      if (lang === "hi") {
        return {
          title: "आज का मेन्यू जारी 🍽️",
          message: "रसोई में आज का मेन्यू तैयार है। देखें आज क्या बन रहा है!",
        };
      }
      return {
        title: "आजचा मेनू प्रसिद्ध 🍽️",
        message: "स्वयंपाकघरात आजचा मेनू तयार आहे. पहा आज काय शिजत आहे!",
      };

    case "payment_recorded":
      if (lang === "hi") {
        return {
          title: `भुगतान दर्ज ₹${amountRupees} ✅`,
          message: `मेस मालिक द्वारा ₹${amountRupees} का भुगतान दर्ज किया गया। पासबुक अपडेट हो गया है।`,
        };
      }
      return {
        title: `पेमेंट नोंदवले ₹${amountRupees} ✅`,
        message: `मेस मालकाने ₹${amountRupees} चे पेमेंट नोंदवले आहे. पासबुक अपडेट झाले आहे.`,
      };

    case "holiday_declared":
      if (lang === "hi") {
        return {
          title: "मेस की छुट्टी 🏖️",
          message: `${dateStr || "निर्धारित दिन"} को मेस बंद रहेगा। ₹0 शुल्क लगेगा।`,
        };
      }
      return {
        title: "मेसची सुट्टी 🏖️",
        message: `${dateStr || "ठरलेल्या दिवशी"} मेस बंद राहील. ₹0 आकारले जाईल.`,
      };

    default:
      return { title: item.title, message: item.message };
  }
}
