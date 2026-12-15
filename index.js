// ============================================================
// Padma College, Rajshahi — Backend Server (single file)
// পদ্মা কলেজ, রাজশাহী — ব্যাকএন্ড সার্ভার (একটাই ফাইল)
//
// - No MONGODB_URI  -> Demo mode: in-memory seed data, সবকিছু চলে
// - MONGODB_URI set -> MongoDB (native driver), first run-এ seed বসে
// - Admin auth: demo token (demo mode only) অথবা Better Auth
//   session cookie যাচাই করে MongoDB থেকে (user.role: admin|editor)
// ============================================================

import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { MongoClient, ObjectId } from "mongodb";

dotenv.config();

const PORT = process.env.PORT || 5050;
const MONGODB_URI = (process.env.MONGODB_URI || "").trim();
const CLIENT_URL = (process.env.CLIENT_URL || "http://localhost:3000").trim();
const IS_DEMO = !MONGODB_URI;
const DEMO_TOKENS_ALLOWED = IS_DEMO && process.env.DEMO_MODE !== "false";
const MODE = IS_DEMO ? "demo" : "mongodb";
// Cumulative build phase (parent rewrites per phase snapshot):
// admin APIs from phase 5, backup export from phase 8.
const BUILD_PHASE = 8;

// ------------------------------------------------------------
// Seed data (demo) — client-এর seed-এর সাথে মিলিয়ে
// ------------------------------------------------------------
const DEMO_PLACEHOLDER = "Demo — আসল তথ্য Admin Panel থেকে বসাতে হবে";

const seedSettings = {
  collegeName: "পদ্মা কলেজ, রাজশাহী",
  collegeNameEn: "Padma College, Rajshahi",
  motto: "জীবনদক্ষতাপূর্ণ শিক্ষায় শাশ্বত মানবিকতা",
  address: DEMO_PLACEHOLDER,
  addressEn: "Demo — set the real address from the Admin Panel",
  phone: DEMO_PLACEHOLDER,
  email: "Demo — আসল ইমেইল Admin Panel থেকে বসাতে হবে",
  officeHours: DEMO_PLACEHOLDER,
  facebookUrl: "",
  youtubeUrl: "",
  mapEmbedUrl:
    "https://www.google.com/maps?q=Padma+College+Rajshahi&output=embed",
  principalName: "মোঃ আবদুল্লাহ্ হেল শাফী",
  principalNameEn: "Md. Abdullah Hel Shafi",
  presidentName:
    "Prof. Md. Nazrul Islam (retired), Accounting, Rajshahi University",
  presidentNameEn:
    "Prof. Md. Nazrul Islam (retired), Accounting, Rajshahi University",
};

const seedNotices = [
  {
    id: "notice-hsc-admission-2026-27",
    slug: "hsc-2026-27-session-admission-notice",
    title: "HSC (2026-27 Session) Admission Notice",
    titleEn: "HSC (2026-27 Session) Admission Notice",
    category: "Admission",
    date: "2026-09-17",
    deadline: "",
    summary: "HSC (2026-27 Session) ভর্তি সংক্রান্ত বিজ্ঞপ্তি।",
    summaryEn: "Admission notice for the HSC (2026-27 Session).",
    body: "HSC (2026-27 Session) ভর্তি সংক্রান্ত বিজ্ঞপ্তি প্রকাশিত হয়েছে। বিস্তারিত তথ্যের জন্য কলেজ অফিসে যোগাযোগ করুন অথবা মূল বিজ্ঞপ্তিটি দেখুন।",
    bodyEn:
      "The admission notice for the HSC (2026-27 Session) has been published. Please contact the college office or see the original notice for details.",
    downloadUrl: "",
    isDemo: false,
  },
  {
    id: "notice-demo-exam",
    slug: "demo-exam-routine-notice",
    title: "ডেমো: পরীক্ষার রুটিন প্রকাশ",
    titleEn: "Demo: Exam Routine Published",
    category: "Exam",
    date: "2026-09-10",
    deadline: "",
    summary:
      "এটি একটি ডেমো বিজ্ঞপ্তি — আসল বিজ্ঞপ্তি Admin Panel থেকে যোগ করুন।",
    summaryEn: "This is a demo notice — add real notices from the Admin Panel.",
    body: "এটি ডেমো তথ্য। পরীক্ষার আসল রুটিন প্রকাশ হলে Admin Panel থেকে এই বিজ্ঞপ্তি বদলে দিন।",
    bodyEn:
      "This is demo data. Replace it from the Admin Panel when the real exam routine is published.",
    downloadUrl: "",
    isDemo: true,
  },
  {
    id: "notice-demo-holiday",
    slug: "demo-holiday-notice",
    title: "ডেমো: ছুটির বিজ্ঞপ্তি",
    titleEn: "Demo: Holiday Notice",
    category: "Holiday",
    date: "2026-09-05",
    deadline: "",
    summary: "এটি একটি ডেমো ছুটির বিজ্ঞপ্তি।",
    summaryEn: "This is a demo holiday notice.",
    body: "এটি ডেমো তথ্য। আসল ছুটির বিজ্ঞপ্তি Admin Panel থেকে বসান।",
    bodyEn:
      "This is demo data. Set the real holiday notice from the Admin Panel.",
    downloadUrl: "",
    isDemo: true,
  },
  {
    id: "notice-demo-result",
    slug: "demo-result-notice",
    title: "ডেমো: ফলাফল প্রকাশ",
    titleEn: "Demo: Result Published",
    category: "Result",
    date: "2026-08-28",
    deadline: "",
    summary: "এটি একটি ডেমো ফলাফলের বিজ্ঞপ্তি।",
    summaryEn: "This is a demo result notice.",
    body: "এটি ডেমো তথ্য। আসল ফলাফল প্রকাশের বিজ্ঞপ্তি Admin Panel থেকে বসান।",
    bodyEn:
      "This is demo data. Set the real result notice from the Admin Panel.",
    downloadUrl: "",
    isDemo: true,
  },
  {
    id: "notice-demo-scholarship",
    slug: "demo-scholarship-notice",
    title: "ডেমো: বৃত্তির আবেদন",
    titleEn: "Demo: Scholarship Application",
    category: "Scholarship",
    date: "2026-08-20",
    deadline: "2026-09-30",
    summary: "এটি একটি ডেমো বৃত্তির বিজ্ঞপ্তি।",
    summaryEn: "This is a demo scholarship notice.",
    body: "এটি ডেমো তথ্য। আসল বৃত্তির বিজ্ঞপ্তি ও শেষ তারিখ Admin Panel থেকে বসান।",
    bodyEn:
      "This is demo data. Set the real scholarship notice and deadline from the Admin Panel.",
    downloadUrl: "",
    isDemo: true,
  },
  {
    id: "notice-demo-general",
    slug: "demo-general-notice",
    title: "ডেমো: সাধারণ বিজ্ঞপ্তি",
    titleEn: "Demo: General Notice",
    category: "General",
    date: "2026-08-15",
    deadline: "",
    summary: "এটি একটি ডেমো সাধারণ বিজ্ঞপ্তি।",
    summaryEn: "This is a demo general notice.",
    body: "এটি ডেমো তথ্য। আসল বিজ্ঞপ্তি Admin Panel থেকে যোগ করুন।",
    bodyEn: "This is demo data. Add real notices from the Admin Panel.",
    downloadUrl: "",
    isDemo: true,
  },
];

const seedNews = [
  {
    id: "news-demo-1",
    slug: "demo-news-1",
    title: "ডেমো সংবাদ ১: কলেজে নতুন শিক্ষাবর্ষ শুরু",
    titleEn: "Demo News 1: New Academic Year Begins",
    date: "2026-09-12",
    summary: "এটি একটি ডেমো সংবাদ — আসল সংবাদ Admin Panel থেকে যোগ করুন।",
    summaryEn: "This is demo news — add real news from the Admin Panel.",
    body: "এটি ডেমো তথ্য। কলেজের আসল সংবাদ প্রকাশ হলে Admin Panel থেকে বসান।",
    imageUrl: "/gallery/campus.svg",
    isDemo: true,
  },
  {
    id: "news-demo-2",
    slug: "demo-news-2",
    title: "ডেমো সংবাদ ২: সাংস্কৃতিক অনুষ্ঠান",
    titleEn: "Demo News 2: Cultural Programme",
    date: "2026-09-01",
    summary: "এটি একটি ডেমো সংবাদ।",
    summaryEn: "This is demo news.",
    body: "এটি ডেমো তথ্য। আসল সংবাদ Admin Panel থেকে বসান।",
    imageUrl: "/gallery/students.svg",
    isDemo: true,
  },
  {
    id: "news-demo-3",
    slug: "demo-news-3",
    title: "ডেমো সংবাদ ৩: ক্রীড়া প্রতিযোগিতা",
    titleEn: "Demo News 3: Sports Competition",
    date: "2026-08-22",
    summary: "এটি একটি ডেমো সংবাদ।",
    summaryEn: "This is demo news.",
    body: "এটি ডেমো তথ্য। আসল সংবাদ Admin Panel থেকে বসান।",
    imageUrl: "/gallery/library.svg",
    isDemo: true,
  },
  {
    id: "news-demo-4",
    slug: "demo-news-4",
    title: "ডেমো সংবাদ ৪: বিজ্ঞান মেলা",
    titleEn: "Demo News 4: Science Fair",
    date: "2026-08-10",
    summary: "এটি একটি ডেমো সংবাদ।",
    summaryEn: "This is demo news.",
    body: "এটি ডেমো তথ্য। আসল সংবাদ Admin Panel থেকে বসান।",
    imageUrl: "/gallery/culture.svg",
    isDemo: true,
  },
];

const BN_DIGITS = ["১", "২", "৩", "৪", "৫", "৬", "৭", "৮"];

const seedTeachers = [
  ...[
    ["সহকারী অধ্যাপক", "Assistant Professor", "বাংলা", "Bangla"],
    ["সহকারী অধ্যাপক", "Assistant Professor", "ইংরেজি", "English"],
    ["প্রভাষক", "Lecturer", "গণিত", "Mathematics"],
    ["প্রভাষক", "Lecturer", "পদার্থবিজ্ঞান", "Physics"],
    ["প্রভাষক", "Lecturer", "রসায়ন", "Chemistry"],
    ["প্রভাষক", "Lecturer", "হিসাববিজ্ঞান", "Accounting"],
    ["প্রভাষক", "Lecturer", "তথ্য ও যোগাযোগ প্রযুক্তি", "ICT"],
    ["প্রভাষক", "Lecturer", "ইতিহাস", "History"],
  ].map(([designation, designationEn, department, departmentEn], i) => ({
    id: `teacher-demo-${i + 1}`,
    name: `ডেমো শিক্ষক ${BN_DIGITS[i]}`,
    nameEn: `Demo Teacher ${i + 1}`,
    designation,
    designationEn,
    department,
    departmentEn,
    email: "",
    phone: "",
    photoUrl: "",
    type: "teacher",
    isDemo: true,
  })),
  ...[
    ["অফিস সহকারী", "Office Assistant", "অফিস", "Office"],
    ["হিসাব সহকারী", "Accounts Assistant", "হিসাব শাখা", "Accounts"],
    ["ল্যাব সহকারী", "Lab Assistant", "ল্যাবরেটরি", "Laboratory"],
  ].map(([designation, designationEn, department, departmentEn], i) => ({
    id: `staff-demo-${i + 1}`,
    name: `ডেমো কর্মচারী ${BN_DIGITS[i]}`,
    nameEn: `Demo Staff ${i + 1}`,
    designation,
    designationEn,
    department,
    departmentEn,
    email: "",
    phone: "",
    photoUrl: "",
    type: "staff",
    isDemo: true,
  })),
];

const seedDepartments = [
  {
    id: "dept-bangla",
    slug: "bangla",
    name: "বাংলা বিভাগ",
    nameEn: "Department of Bangla",
    levels: ["HSC", "Degree"],
    description: "ডেমো তথ্য — বিভাগের আসল বিবরণ Admin Panel থেকে বসান।",
    descriptionEn:
      "Demo data — set the real department description from the Admin Panel.",
    subjects: ["বাংলা ১ম পত্র", "বাংলা ২য় পত্র"],
    isDemo: true,
  },
  {
    id: "dept-english",
    slug: "english",
    name: "ইংরেজি বিভাগ",
    nameEn: "Department of English",
    levels: ["HSC", "Degree"],
    description: "ডেমো তথ্য — বিভাগের আসল বিবরণ Admin Panel থেকে বসান।",
    descriptionEn:
      "Demo data — set the real department description from the Admin Panel.",
    subjects: ["English 1st Paper", "English 2nd Paper"],
    isDemo: true,
  },
  {
    id: "dept-mathematics",
    slug: "mathematics",
    name: "গণিত বিভাগ",
    nameEn: "Department of Mathematics",
    levels: ["HSC"],
    description: "ডেমো তথ্য — বিভাগের আসল বিবরণ Admin Panel থেকে বসান।",
    descriptionEn:
      "Demo data — set the real department description from the Admin Panel.",
    subjects: ["উচ্চতর গণিত ১ম পত্র", "উচ্চতর গণিত ২য় পত্র"],
    isDemo: true,
  },
  {
    id: "dept-physics",
    slug: "physics",
    name: "পদার্থবিজ্ঞান বিভাগ",
    nameEn: "Department of Physics",
    levels: ["HSC"],
    description: "ডেমো তথ্য — বিভাগের আসল বিবরণ Admin Panel থেকে বসান।",
    descriptionEn:
      "Demo data — set the real department description from the Admin Panel.",
    subjects: ["পদার্থবিজ্ঞান ১ম পত্র", "পদার্থবিজ্ঞান ২য় পত্র"],
    isDemo: true,
  },
  {
    id: "dept-chemistry",
    slug: "chemistry",
    name: "রসায়ন বিভাগ",
    nameEn: "Department of Chemistry",
    levels: ["HSC"],
    description: "ডেমো তথ্য — বিভাগের আসল বিবরণ Admin Panel থেকে বসান।",
    descriptionEn:
      "Demo data — set the real department description from the Admin Panel.",
    subjects: ["রসায়ন ১ম পত্র", "রসায়ন ২য় পত্র"],
    isDemo: true,
  },
  {
    id: "dept-accounting",
    slug: "accounting",
    name: "হিসাববিজ্ঞান বিভাগ",
    nameEn: "Department of Accounting",
    levels: ["HSC", "Degree"],
    description: "ডেমো তথ্য — বিভাগের আসল বিবরণ Admin Panel থেকে বসান।",
    descriptionEn:
      "Demo data — set the real department description from the Admin Panel.",
    subjects: ["হিসাববিজ্ঞান ১ম পত্র", "হিসাববিজ্ঞান ২য় পত্র"],
    isDemo: true,
  },
];

const seedGallery = [1, 2, 3, 4, 5, 6].map((n) => ({
  id: `gallery-demo-${n}`,
  title: `ডেমো ছবি ${BN_DIGITS[n - 1]}`,
  titleEn: `Demo Photo ${n}`,
  category: "Demo",
  imageUrl: `/gallery/${["campus", "students", "library", "culture", "sports", "graduation"][n - 1]}.svg`,
  isDemo: true,
}));

const seedRoutines = [
  ["রবিবার", "Sunday", "৯:০০ – ৯:৪৫", "বাংলা", "১০১"],
  ["রবিবার", "Sunday", "৯:৪৫ – ১০:৩০", "ইংরেজি", "১০১"],
  ["সোমবার", "Monday", "৯:০০ – ৯:৪৫", "গণিত", "১০২"],
  ["সোমবার", "Monday", "৯:৪৫ – ১০:৩০", "পদার্থবিজ্ঞান", "১০২"],
  ["মঙ্গলবার", "Tuesday", "৯:০০ – ৯:৪৫", "রসায়ন", "১০৩"],
  ["মঙ্গলবার", "Tuesday", "৯:৪৫ – ১০:৩০", "ICT", "ল্যাব"],
  ["বুধবার", "Wednesday", "৯:০০ – ৯:৪৫", "বাংলা", "১০১"],
  ["বুধবার", "Wednesday", "৯:৪৫ – ১০:৩০", "হিসাববিজ্ঞান", "১০৪"],
  ["বৃহস্পতিবার", "Thursday", "৯:০০ – ৯:৪৫", "ইংরেজি", "১০১"],
  ["বৃহস্পতিবার", "Thursday", "৯:৪৫ – ১০:৩০", "গণিত", "১০২"],
].map(([day, dayEn, time, subject, room], i) => ({
  id: `routine-demo-${i + 1}`,
  title: `ডেমো রুটিন: ${day} — ${subject}`,
  titleEn: `Demo Routine: ${dayEn} — ${subject}`,
  level: "HSC 1st Year",
  group: "Science",
  day,
  time,
  subject,
  room,
  isDemo: true,
}));

const seedForms = [
  {
    id: "form-demo-admission",
    title: "ডেমো: ভর্তি ফরম",
    titleEn: "Demo: Admission Form",
    category: "form",
    level: "HSC",
    date: "2026-09-17",
    fileUrl: "/demo-file.txt",
    description: "ডেমো ফাইল — আসল ফরম Admin Panel থেকে বসান।",
    isDemo: true,
  },
  {
    id: "form-demo-application",
    title: "ডেমো: আবেদন ফরম",
    titleEn: "Demo: Application Form",
    category: "form",
    level: "All",
    date: "2026-09-01",
    fileUrl: "/demo-file.txt",
    description: "ডেমো ফাইল — আসল ফরম Admin Panel থেকে বসান।",
    isDemo: true,
  },
  {
    id: "form-demo-syllabus",
    title: "ডেমো: সিলেবাস",
    titleEn: "Demo: Syllabus",
    category: "syllabus",
    level: "HSC",
    date: "2026-08-25",
    fileUrl: "/demo-file.txt",
    description: "ডেমো ফাইল — আসল সিলেবাস Admin Panel থেকে বসান।",
    isDemo: true,
  },
  {
    id: "form-demo-calendar",
    title: "ডেমো: একাডেমিক ক্যালেন্ডার",
    titleEn: "Demo: Academic Calendar",
    category: "calendar",
    level: "All",
    date: "2026-08-20",
    fileUrl: "/demo-file.txt",
    description: "ডেমো ফাইল — আসল ক্যালেন্ডার Admin Panel থেকে বসান।",
    isDemo: true,
  },
  {
    id: "form-demo-result",
    title: "ডেমো: ফলাফল শিট",
    titleEn: "Demo: Result Sheet",
    category: "result",
    level: "HSC",
    date: "2026-08-15",
    fileUrl: "/demo-file.txt",
    description: "ডেমো ফাইল — আসল ফলাফল Admin Panel থেকে বসান।",
    isDemo: true,
  },
  {
    id: "form-demo-result-2",
    title: "ডেমো: পরীক্ষার ফলাফল",
    titleEn: "Demo: Exam Result",
    category: "result",
    level: "Degree",
    date: "2026-08-10",
    fileUrl: "/demo-file.txt",
    description: "ডেমো ফাইল — আসল ফলাফল Admin Panel থেকে বসান।",
    isDemo: true,
  },
];

const SEED = {
  notices: seedNotices,
  news: seedNews,
  teachers: seedTeachers,
  departments: seedDepartments,
  gallery: seedGallery,
  routines: seedRoutines,
  forms: seedForms,
};

const COLLECTIONS = Object.keys(SEED);

// ------------------------------------------------------------
// Field whitelist per collection (client contract)
// ------------------------------------------------------------
const FIELDS = {
  notices: [
    "slug",
    "title",
    "titleEn",
    "category",
    "date",
    "deadline",
    "summary",
    "summaryEn",
    "body",
    "bodyEn",
    "downloadUrl",
    "isDemo",
  ],
  news: [
    "slug",
    "title",
    "titleEn",
    "date",
    "summary",
    "summaryEn",
    "body",
    "imageUrl",
    "isDemo",
  ],
  teachers: [
    "name",
    "nameEn",
    "designation",
    "designationEn",
    "department",
    "departmentEn",
    "email",
    "phone",
    "photoUrl",
    "type",
    "isDemo",
  ],
  departments: [
    "slug",
    "name",
    "nameEn",
    "levels",
    "description",
    "descriptionEn",
    "subjects",
    "isDemo",
  ],
  gallery: ["title", "titleEn", "category", "imageUrl", "isDemo"],
  routines: [
    "title",
    "titleEn",
    "level",
    "group",
    "day",
    "time",
    "subject",
    "room",
    "isDemo",
  ],
  forms: [
    "title",
    "titleEn",
    "category",
    "level",
    "date",
    "fileUrl",
    "description",
    "isDemo",
  ],
};

const SETTINGS_FIELDS = [
  "collegeName",
  "collegeNameEn",
  "motto",
  "address",
  "addressEn",
  "phone",
  "email",
  "officeHours",
  "facebookUrl",
  "youtubeUrl",
  "mapEmbedUrl",
  "principalName",
  "principalNameEn",
  "presidentName",
  "presidentNameEn",
];

const REQUIRED_FIELD = {
  notices: "title",
  news: "title",
  teachers: "name",
  departments: "name",
  gallery: "title",
  routines: "title",
  forms: "title",
};

const SLUG_COLLECTIONS = ["notices", "news", "departments"];

// ------------------------------------------------------------
// Helpers
// ------------------------------------------------------------
const clone = (v) => JSON.parse(JSON.stringify(v));

function cleanString(value, max = 500) {
  if (value === null || value === undefined) return "";
  return String(value).trim().slice(0, max);
}

function slugify(text) {
  return cleanString(text, 200)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function makeId(collection) {
  const prefix = collection.replace(/s$/, "");
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

// শুধু whitelist field নেওয়া হয়, string trim + length cap
function sanitizeItem(collection, body, { partial = false } = {}) {
  const out = {};
  for (const field of FIELDS[collection]) {
    if (!(field in body)) continue;
    const value = body[field];
    if (field === "isDemo") {
      out[field] = value === true;
    } else if (field === "levels" || field === "subjects") {
      out[field] = Array.isArray(value)
        ? value
            .slice(0, 50)
            .map((v) => cleanString(v, 200))
            .filter(Boolean)
        : cleanString(value, 1000)
            .split(",")
            .map((v) => v.trim())
            .filter(Boolean);
    } else if (field === "body" || field === "bodyEn") {
      out[field] = cleanString(value, 20000);
    } else if (
      field === "summary" ||
      field === "summaryEn" ||
      field === "description" ||
      field === "descriptionEn"
    ) {
      out[field] = cleanString(value, 3000);
    } else if (field === "slug") {
      out[field] = slugify(value);
    } else {
      out[field] = cleanString(value, 500);
    }
  }
  if (!partial) {
    // missing field-গুলোতে default বসানো
    for (const field of FIELDS[collection]) {
      if (field in out) continue;
      if (field === "isDemo") out[field] = false;
      else if (field === "levels" || field === "subjects") out[field] = [];
      else out[field] = "";
    }
    if (collection === "teachers" && !out.type) out.type = "teacher";
  }
  return out;
}

function sortItems(collection, items) {
  const arr = [...items];
  if (
    collection === "notices" ||
    collection === "news" ||
    collection === "forms"
  ) {
    arr.sort((a, b) =>
      String(b.date || "").localeCompare(String(a.date || "")),
    );
  } else if (collection === "teachers") {
    arr.sort((a, b) =>
      `${a.type || ""}|${a.nameEn || a.name || ""}`.localeCompare(
        `${b.type || ""}|${b.nameEn || b.name || ""}`,
      ),
    );
  } else if (collection === "departments") {
    arr.sort((a, b) =>
      String(a.nameEn || a.name || "").localeCompare(
        String(b.nameEn || b.name || ""),
      ),
    );
  } else if (collection === "routines") {
    arr.sort((a, b) =>
      `${a.day || ""}|${a.time || ""}`.localeCompare(
        `${b.day || ""}|${b.time || ""}`,
      ),
    );
  }
  return arr;
}

function stripMongoId(doc) {
  if (!doc) return doc;
  const { _id, ...rest } = doc;
  return rest;
}

// ------------------------------------------------------------
// Data layer — demo (in-memory) অথবা MongoDB
// ------------------------------------------------------------
const demoStore = {
  settings: clone(seedSettings),
  enquiries: [],
};
for (const name of COLLECTIONS) demoStore[name] = clone(SEED[name]);

let db = null;
let mongoClient = null;

function dbNameFromUri(uri) {
  try {
    const url = new URL(uri);
    const name = url.pathname.replace(/^\//, "").trim();
    return name || "padma_college_db";
  } catch {
    return "padma_college_db";
  }
}

async function connectMongo() {
  mongoClient = new MongoClient(MONGODB_URI);
  await mongoClient.connect();
  db = mongoClient.db(dbNameFromUri(MONGODB_URI));
  return db;
}

async function seedMongoIfEmpty() {
  for (const name of COLLECTIONS) {
    const col = db.collection(name);
    if ((await col.countDocuments()) === 0) {
      await col.insertMany(clone(SEED[name]));
      console.log(`🌱 Seed বসানো হলো: ${name} (${SEED[name].length}টি)`);
    }
  }
  const settingsCol = db.collection("settings");
  if ((await settingsCol.countDocuments()) === 0) {
    await settingsCol.insertOne({
      _id: "site-settings",
      ...clone(seedSettings),
    });
    console.log("🌱 Seed বসানো হলো: settings");
  }
}

async function getAll(collection) {
  if (IS_DEMO) return sortItems(collection, clone(demoStore[collection]));
  const docs = await db.collection(collection).find({}).toArray();
  return sortItems(collection, docs.map(stripMongoId));
}

async function getBySlug(collection, slug) {
  if (IS_DEMO) {
    const found = demoStore[collection].find((i) => i.slug === slug);
    return found ? clone(found) : null;
  }
  const doc = await db.collection(collection).findOne({ slug });
  return doc ? stripMongoId(doc) : null;
}

async function insertItem(collection, item) {
  if (IS_DEMO) {
    demoStore[collection].push(clone(item));
    return clone(item);
  }
  await db.collection(collection).insertOne(clone(item));
  return clone(item);
}

async function updateItem(collection, id, patch) {
  if (IS_DEMO) {
    const idx = demoStore[collection].findIndex((i) => i.id === id);
    if (idx === -1) return null;
    demoStore[collection][idx] = {
      ...demoStore[collection][idx],
      ...patch,
      id,
    };
    return clone(demoStore[collection][idx]);
  }
  const result = await db
    .collection(collection)
    .findOneAndUpdate({ id }, { $set: patch }, { returnDocument: "after" });
  return result ? stripMongoId(result) : null;
}

async function deleteItem(collection, id) {
  if (IS_DEMO) {
    const before = demoStore[collection].length;
    demoStore[collection] = demoStore[collection].filter((i) => i.id !== id);
    return demoStore[collection].length < before;
  }
  const result = await db.collection(collection).deleteOne({ id });
  return result.deletedCount > 0;
}

async function getSettings() {
  if (IS_DEMO) return clone(demoStore.settings);
  const doc = await db.collection("settings").findOne({ _id: "site-settings" });
  return doc ? stripMongoId(doc) : clone(seedSettings);
}

async function updateSettings(patch) {
  if (IS_DEMO) {
    demoStore.settings = { ...demoStore.settings, ...patch };
    return clone(demoStore.settings);
  }
  await db
    .collection("settings")
    .updateOne({ _id: "site-settings" }, { $set: patch }, { upsert: true });
  return getSettings();
}

async function insertEnquiry(enquiry) {
  if (IS_DEMO) {
    demoStore.enquiries.push(clone(enquiry));
    return clone(enquiry);
  }
  await db.collection("enquiries").insertOne(clone(enquiry));
  return clone(enquiry);
}

async function getEnquiries() {
  if (IS_DEMO) return clone(demoStore.enquiries).reverse();
  const docs = await db
    .collection("enquiries")
    .find({})
    .sort({ createdAt: -1 })
    .toArray();
  return docs.map(stripMongoId);
}

// ------------------------------------------------------------
// Auth — demo token (demo mode only) / Better Auth session cookie
// ------------------------------------------------------------
const DEMO_USERS = {
  "demo-admin-token": {
    id: "demo-admin",
    name: "Demo Admin",
    email: "admin@padma.demo",
    role: "admin",
  },
  "demo-editor-token": {
    id: "demo-editor",
    name: "Demo Editor",
    email: "editor@padma.demo",
    role: "editor",
  },
};

function parseCookies(req) {
  const header = req.headers.cookie || "";
  const cookies = {};
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const name = part.slice(0, idx).trim();
    let value = part.slice(idx + 1).trim();
    try {
      value = decodeURIComponent(value);
    } catch {
      // যেমন আছে তেমনই থাক
    }
    if (name) cookies[name] = value;
  }
  return cookies;
}

async function userFromBetterAuthSession(req) {
  const cookies = parseCookies(req);
  const raw =
    cookies["better-auth.session_token"] ||
    cookies["__Secure-better-auth.session_token"] ||
    "";
  if (!raw) return null;
  // Better Auth cookie value: "<token>.<signature>"
  const lastDot = raw.lastIndexOf(".");
  const token = lastDot > 0 ? raw.slice(0, lastDot) : raw;
  if (!token) return null;

  const session = await db.collection("session").findOne({ token });
  if (!session) return null;
  if (
    session.expiresAt &&
    new Date(session.expiresAt).getTime() <= Date.now()
  ) {
    return null;
  }

  // userId string অথবা ObjectId — দুটোই চেষ্টা করা হয়
  let user = await db.collection("user").findOne({ _id: session.userId });
  if (
    !user &&
    typeof session.userId === "string" &&
    ObjectId.isValid(session.userId)
  ) {
    user = await db
      .collection("user")
      .findOne({ _id: new ObjectId(session.userId) });
  }
  if (!user && session.userId && typeof session.userId === "object") {
    user = await db.collection("user").findOne({ _id: String(session.userId) });
  }
  if (!user) return null;

  const role =
    user.role === "admin" || user.role === "editor" ? user.role : null;
  if (!role) return null;

  return {
    id: String(user._id),
    name: user.name || "",
    email: user.email || "",
    role,
  };
}

async function requireAuth(req, res, next) {
  try {
    let user = null;
    if (DEMO_TOKENS_ALLOWED) {
      const header = req.headers.authorization || "";
      const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
      if (token && DEMO_USERS[token]) user = { ...DEMO_USERS[token] };
    } else if (!IS_DEMO) {
      user = await userFromBetterAuthSession(req);
    }
    if (!user) {
      return res.status(401).json({ error: "Unauthorized — login required" });
    }
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ error: "Forbidden — admin only" });
  }
  next();
}

// ------------------------------------------------------------
// App + middleware (security headers, CORS, rate limit)
// ------------------------------------------------------------
const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});

app.use(
  cors({
    origin(origin, callback) {
      // no-origin request (curl, server-to-server) allow
      if (!origin || origin === CLIENT_URL) return callback(null, true);
      return callback(null, false);
    },
    credentials: true,
  }),
);

app.use(express.json({ limit: "1mb" }));

// Simple in-memory rate limit
const rateBuckets = new Map();
function rateLimit({ max, windowMs, keyPrefix }) {
  return (req, res, next) => {
    const now = Date.now();
    const key = `${keyPrefix}:${req.ip || "unknown"}`;
    let bucket = rateBuckets.get(key);
    if (!bucket || now >= bucket.resetAt) {
      bucket = { count: 0, resetAt: now + windowMs };
      rateBuckets.set(key, bucket);
    }
    bucket.count += 1;
    if (bucket.count > max) {
      return res
        .status(429)
        .json({ error: "Too many requests — একটু পরে আবার চেষ্টা করুন" });
    }
    next();
  };
}

const generalLimit = rateLimit({
  max: 300,
  windowMs: 15 * 60 * 1000,
  keyPrefix: "general",
});
const strictLimit = rateLimit({
  max: 30,
  windowMs: 15 * 60 * 1000,
  keyPrefix: "strict",
});

app.use("/api", generalLimit);

// ------------------------------------------------------------
// Public APIs
// ------------------------------------------------------------
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

app.get("/api/health", (req, res) => {
  res.json({ ok: true, mode: MODE });
});

for (const collection of COLLECTIONS) {
  app.get(
    `/api/${collection}`,
    asyncHandler(async (req, res) => {
      res.json({ items: await getAll(collection) });
    }),
  );
}

for (const collection of SLUG_COLLECTIONS) {
  app.get(
    `/api/${collection}/:slug`,
    asyncHandler(async (req, res) => {
      const item = await getBySlug(
        collection,
        cleanString(req.params.slug, 200),
      );
      if (!item) return res.status(404).json({ error: "Not found" });
      res.json({ item });
    }),
  );
}

app.get(
  "/api/settings",
  asyncHandler(async (req, res) => {
    res.json({ settings: await getSettings() });
  }),
);

app.get(
  "/api/search",
  asyncHandler(async (req, res) => {
    const q = cleanString(req.query.q, 200).toLowerCase();
    if (!q) return res.json({ results: [] });

    const matches = (item, fields) =>
      fields.some((f) =>
        String(item[f] || "")
          .toLowerCase()
          .includes(q),
      );

    const results = [];
    const [notices, news, teachers, departments, forms] = await Promise.all([
      getAll("notices"),
      getAll("news"),
      getAll("teachers"),
      getAll("departments"),
      getAll("forms"),
    ]);

    for (const n of notices) {
      if (
        matches(n, ["title", "titleEn", "summary", "summaryEn", "category"])
      ) {
        results.push({
          type: "notice",
          id: n.id,
          slug: n.slug,
          title: n.title,
          summary: n.summary || "",
          href: `/notices/${n.slug}`,
        });
      }
    }
    for (const n of news) {
      if (matches(n, ["title", "titleEn", "summary", "summaryEn"])) {
        results.push({
          type: "news",
          id: n.id,
          slug: n.slug,
          title: n.title,
          summary: n.summary || "",
          href: `/news/${n.slug}`,
        });
      }
    }
    for (const t of teachers) {
      if (
        matches(t, [
          "name",
          "nameEn",
          "department",
          "departmentEn",
          "designation",
          "designationEn",
        ])
      ) {
        results.push({
          type: "teacher",
          id: t.id,
          slug: "",
          title: t.name,
          summary: t.department || "",
          href: "/teachers",
        });
      }
    }
    for (const d of departments) {
      if (matches(d, ["name", "nameEn", "description", "descriptionEn"])) {
        results.push({
          type: "department",
          id: d.id,
          slug: d.slug,
          title: d.name,
          summary: d.description || "",
          href: `/departments/${d.slug}`,
        });
      }
    }
    for (const f of forms) {
      if (matches(f, ["title", "titleEn", "category", "description"])) {
        results.push({
          type: "form",
          id: f.id,
          slug: "",
          title: f.title,
          summary: f.description || "",
          href: "/forms",
        });
      }
    }

    res.json({ results: results.slice(0, 50) });
  }),
);

app.post(
  "/api/enquiries",
  strictLimit,
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const name = cleanString(body.name, 200);
    const phone = cleanString(body.phone, 30);
    const email = cleanString(body.email, 200);
    const message = cleanString(body.message, 5000);

    if (!name || !phone || !message) {
      return res
        .status(400)
        .json({ error: "name, phone and message are required" });
    }
    if (phone.length < 6) {
      return res.status(400).json({ error: "phone number is too short" });
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: "email is not valid" });
    }

    await insertEnquiry({
      id: makeId("enquiries"),
      name,
      phone,
      email,
      message,
      status: "new",
      createdAt: new Date().toISOString(),
    });
    res.status(201).json({ ok: true });
  }),
);

// ------------------------------------------------------------
// Admin APIs (admin/editor; DELETE + settings + export = admin only)
// ------------------------------------------------------------
app.use("/api/admin", (req, res, next) => {
  if (BUILD_PHASE < 5) return res.status(404).json({ error: "Not found" });
  if (BUILD_PHASE < 8 && req.path === "/export")
    return res.status(404).json({ error: "Not found" });
  next();
});
app.get("/api/admin/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

app.get(
  "/api/admin/enquiries",
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ items: await getEnquiries() });
  }),
);

app.get(
  "/api/admin/stats",
  requireAuth,
  asyncHandler(async (req, res) => {
    const counts = {};
    for (const collection of COLLECTIONS) {
      counts[collection] = (await getAll(collection)).length;
    }
    counts.enquiries = (await getEnquiries()).length;
    res.json({ counts, mode: MODE });
  }),
);

app.put(
  "/api/admin/settings",
  requireAuth,
  requireAdmin,
  strictLimit,
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const patch = {};
    for (const field of SETTINGS_FIELDS) {
      if (field in body) patch[field] = cleanString(body[field], 1000);
    }
    if (Object.keys(patch).length === 0) {
      return res
        .status(400)
        .json({ error: "No valid settings fields provided" });
    }
    const settings = await updateSettings(patch);
    res.json({ settings });
  }),
);

app.get(
  "/api/admin/export",
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const data = {
      exportedAt: new Date().toISOString(),
      settings: await getSettings(),
    };
    for (const collection of COLLECTIONS) {
      data[collection] = await getAll(collection);
    }
    res.setHeader("Content-Type", "application/json");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="padma-college-export-${Date.now()}.json"`,
    );
    res.send(JSON.stringify(data, null, 2));
  }),
);

function checkCollection(req, res, next) {
  if (!COLLECTIONS.includes(req.params.collection)) {
    return res.status(404).json({ error: "Unknown collection" });
  }
  next();
}

app.post(
  "/api/admin/:collection",
  requireAuth,
  strictLimit,
  checkCollection,
  asyncHandler(async (req, res) => {
    const collection = req.params.collection;
    const item = sanitizeItem(collection, req.body || {});
    const required = REQUIRED_FIELD[collection];
    if (!item[required]) {
      return res.status(400).json({ error: `${required} is required` });
    }
    if (SLUG_COLLECTIONS.includes(collection) && !item.slug) {
      const base =
        slugify(item.titleEn || item.nameEn || item.title || item.name) ||
        collection.replace(/s$/, "");
      item.slug = `${base}-${Date.now()}`;
    }
    item.id = makeId(collection);
    const created = await insertItem(collection, item);
    res.status(201).json({ item: created });
  }),
);

app.put(
  "/api/admin/:collection/:id",
  requireAuth,
  strictLimit,
  checkCollection,
  asyncHandler(async (req, res) => {
    const collection = req.params.collection;
    const patch = sanitizeItem(collection, req.body || {}, { partial: true });
    const required = REQUIRED_FIELD[collection];
    if (required in patch && !patch[required]) {
      return res.status(400).json({ error: `${required} cannot be empty` });
    }
    if ("slug" in patch && !patch.slug) delete patch.slug;
    if (Object.keys(patch).length === 0) {
      return res.status(400).json({ error: "No valid fields provided" });
    }
    const updated = await updateItem(
      collection,
      cleanString(req.params.id, 200),
      patch,
    );
    if (!updated) return res.status(404).json({ error: "Not found" });
    res.json({ item: updated });
  }),
);

app.delete(
  "/api/admin/:collection/:id",
  requireAuth,
  requireAdmin,
  strictLimit,
  checkCollection,
  asyncHandler(async (req, res) => {
    const deleted = await deleteItem(
      req.params.collection,
      cleanString(req.params.id, 200),
    );
    if (!deleted) return res.status(404).json({ error: "Not found" });
    res.json({ ok: true });
  }),
);

// ------------------------------------------------------------
// 404 + error handler (JSON, stack leak নেই)
// ------------------------------------------------------------
app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err && err.type === "entity.too.large") {
    return res.status(413).json({ error: "Request body too large (max 1mb)" });
  }
  if (err instanceof SyntaxError && "body" in err) {
    return res.status(400).json({ error: "Invalid JSON body" });
  }
  console.error("❌ Server error:", err && err.message ? err.message : err);
  res.status(500).json({ error: "Internal server error" });
});

// ------------------------------------------------------------
// --create-indexes
// ------------------------------------------------------------
async function createIndexes() {
  if (IS_DEMO) {
    console.log("ℹ️  Demo mode (MONGODB_URI নেই) — index বানানোর কিছু নেই।");
    console.log(
      "    আসল DB-তে MONGODB_URI বসিয়ে আবার চালান: npm run create-indexes",
    );
    return;
  }
  await connectMongo();
  await db.collection("notices").createIndex({ slug: 1 }, { unique: true });
  await db.collection("news").createIndex({ slug: 1 }, { unique: true });
  await db.collection("departments").createIndex({ slug: 1 }, { unique: true });
  await db.collection("notices").createIndex({ date: -1 });
  await db.collection("news").createIndex({ date: -1 });
  await db.collection("forms").createIndex({ date: -1 });
  await db.collection("teachers").createIndex({ department: 1 });
  await db.collection("session").createIndex({ token: 1 });
  await db.collection("user").createIndex({ email: 1 });
  console.log(
    "✅ Indexes তৈরি হয়ে গেছে (slug unique, date, department, session token, user email)।",
  );
  await mongoClient.close();
}

// ------------------------------------------------------------
// Startup
// ------------------------------------------------------------
async function start() {
  if (process.argv.includes("--create-indexes")) {
    await createIndexes();
    process.exit(0);
  }

  if (!IS_DEMO) {
    await connectMongo();
    await seedMongoIfEmpty();
  }

  app.listen(PORT, () => {
    console.log("🎓 পদ্মা কলেজ, রাজশাহী — Server চালু হয়েছে");
    console.log(`   Mode: ${MODE}${IS_DEMO ? " (in-memory seed data)" : ""}`);
    console.log(`   Port: ${PORT}  |  Client (CORS): ${CLIENT_URL}`);
    console.log(`   Health: http://localhost:${PORT}/api/health`);
    if (DEMO_TOKENS_ALLOWED) {
      console.log("   🔑 Demo login token (শুধু demo mode-এ):");
      console.log("      Admin : Authorization: Bearer demo-admin-token");
      console.log("      Editor: Authorization: Bearer demo-editor-token");
    }
  });
}

start().catch((err) => {
  console.error(
    "❌ Server চালু করা গেল না:",
    err && err.message ? err.message : err,
  );
  process.exit(1);
});
