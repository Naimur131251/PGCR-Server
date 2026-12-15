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
// Seed data — আসল তথ্য (pgcr.edu.bd থেকে নেওয়া notice/news/নাম/ঠিকানা)।
// যেখানে কলেজ এখনো কিছু প্রকাশ করেনি (শিক্ষক তালিকা, রুটিন, ফরম)
// সেখানে seed খালি — ভুয়া মানুষ/তথ্য বসানো হয় না। Admin Panel থেকে
// কলেজ কর্তৃপক্ষ আসল তথ্য যোগ করবেন।
// ------------------------------------------------------------
const seedSettings = {
  collegeName: "পদ্মা কলেজ, রাজশাহী",
  collegeNameEn: "Padma College, Rajshahi",
  motto: "জীবনদক্ষতাপূর্ণ শিক্ষায় শাশ্বত মানবিকতা",
  address: "ডাকঘর: বোয়ালিয়া, রাজশাহী-৬০০০",
  addressEn: "Post: Boalia, Rajshahi-6000",
  phone: "",
  email: "",
  officeHours: "",
  facebookUrl: "",
  youtubeUrl: "",
  video1Url: "",
  video2Url: "https://www.youtube.com/watch?v=GT9ShGE_qjg",
  mapEmbedUrl:
    "https://www.google.com/maps?q=Padma+College+Rajshahi&output=embed",
  principalName: "মোঃ আবদুল্লাহ্ হেল শাফী",
  principalNameEn: "Md. Abdullah Hel Shafi",
  presidentName: "প্রফেসর মোঃ নজরুল ইসলাম",
  presidentNameEn: "Prof. Md. Nazrul Islam",
};

const seedNotices = [
  {
    id: "notice-hsc-admission-2026-27",
    slug: "hsc-2026-27-admission-notice",
    title: "HSC (2026-27 Session) Admission Notice",
    titleEn: "HSC (2026-27 Session) Admission Notice",
    category: "ভর্তি",
    date: "2026-09-17",
    deadline: "",
    summary:
      "HSC (2026-27 Session) Admission Notice — বিস্তারিত জানতে বিজ্ঞপ্তিটি দেখুন।",
    summaryEn:
      "HSC (2026-27 Session) Admission Notice — see the notice for details.",
    body: "HSC (2026-27 Session) Admission Notice।\n\nকারা প্রযোজ্য: সংশ্লিষ্ট শিক্ষার্থী/অভিভাবক। করণীয়: শিক্ষার্থী পোর্টালে (easycollegemate.com/ecmbcr) লগইন করে আবেদন/ফরম পূরণ/ফি সংক্রান্ত কাজ সম্পন্ন করুন এবং প্রয়োজনীয় কাগজপত্র সঙ্গে রাখুন। সময়সূচি ও ফি-এর পরিমাণ পোর্টাল ও কলেজ নোটিশ বোর্ডে দেওয়া আছে — শেষ তারিখের আগেই কাজ শেষ করুন। কোনো সমস্যা হলে কলেজ অফিসে (ডাকঘর: বোয়ালিয়া, রাজশাহী-৬০০০) যোগাযোগ করুন।",
    bodyEn:
      "HSC (2026-27 Session) Admission Notice.\n\nWho it applies to: the concerned students/guardians. What to do: log in to the student portal (easycollegemate.com/ecmbcr) to complete admission/form fill-up/fee tasks and keep the required documents ready. Schedule and fee amounts are given on the portal and the college notice board — finish before the deadline. For any problem, contact the college office (Post: Boalia, Rajshahi-6000).",
    downloadUrl: "/images/pgcr/notice-hsc-admission.jpeg",
    isDemo: false,
  },
  {
    id: "notice-hons-release-slip-2026",
    slug: "hons-1st-year-2nd-release-slip-2026",
    title: "স্নাতক (সম্মান) ১ম বর্ষের ২য় রিলিজ স্লিপের ভর্তির নোটিশ",
    titleEn: "Honours 1st Year 2nd Release Slip Admission Notice",
    category: "ভর্তি",
    date: "2026-09-02",
    deadline: "",
    summary:
      "স্নাতক (সম্মান) ১ম বর্ষের ২য় রিলিজ স্লিপের ভর্তির নোটিশ — বিস্তারিত জানতে বিজ্ঞপ্তিটি দেখুন।",
    summaryEn:
      "Honours 1st Year 2nd Release Slip Admission Notice — see the notice for details.",
    body: "স্নাতক (সম্মান) ১ম বর্ষের ২য় রিলিজ স্লিপের ভর্তির নোটিশ।\n\nকারা প্রযোজ্য: সংশ্লিষ্ট শিক্ষার্থী/অভিভাবক। করণীয়: শিক্ষার্থী পোর্টালে (easycollegemate.com/ecmbcr) লগইন করে আবেদন/ফরম পূরণ/ফি সংক্রান্ত কাজ সম্পন্ন করুন এবং প্রয়োজনীয় কাগজপত্র সঙ্গে রাখুন। সময়সূচি ও ফি-এর পরিমাণ পোর্টাল ও কলেজ নোটিশ বোর্ডে দেওয়া আছে — শেষ তারিখের আগেই কাজ শেষ করুন। কোনো সমস্যা হলে কলেজ অফিসে (ডাকঘর: বোয়ালিয়া, রাজশাহী-৬০০০) যোগাযোগ করুন।",
    bodyEn:
      "Honours 1st Year 2nd Release Slip Admission Notice.\n\nWho it applies to: the concerned students/guardians. What to do: log in to the student portal (easycollegemate.com/ecmbcr) to complete admission/form fill-up/fee tasks and keep the required documents ready. Schedule and fee amounts are given on the portal and the college notice board — finish before the deadline. For any problem, contact the college office (Post: Boalia, Rajshahi-6000).",
    downloadUrl: "/images/pgcr/notice-hons-release.jpeg",
    isDemo: false,
  },
  {
    id: "notice-hons-admission-2025-26",
    slug: "hons-1st-year-admission-2025-26",
    title: "স্নাতক (সম্মান) ১ম বর্ষ (২০২৫-২০২৬ শিক্ষাবর্ষের) ভর্তির নোটিশ",
    titleEn: "Honours 1st Year (2025-2026 Session) Admission Notice",
    category: "ভর্তি",
    date: "2026-05-14",
    deadline: "",
    summary:
      "স্নাতক (সম্মান) ১ম বর্ষ (২০২৫-২০২৬ শিক্ষাবর্ষের) ভর্তির নোটিশ — বিস্তারিত জানতে বিজ্ঞপ্তিটি দেখুন।",
    summaryEn:
      "Honours 1st Year (2025-2026 Session) Admission Notice — see the notice for details.",
    body: "স্নাতক (সম্মান) ১ম বর্ষ (২০২৫-২০২৬ শিক্ষাবর্ষের) ভর্তির নোটিশ।\n\nকারা প্রযোজ্য: সংশ্লিষ্ট শিক্ষার্থী/অভিভাবক। করণীয়: শিক্ষার্থী পোর্টালে (easycollegemate.com/ecmbcr) লগইন করে আবেদন/ফরম পূরণ/ফি সংক্রান্ত কাজ সম্পন্ন করুন এবং প্রয়োজনীয় কাগজপত্র সঙ্গে রাখুন। সময়সূচি ও ফি-এর পরিমাণ পোর্টাল ও কলেজ নোটিশ বোর্ডে দেওয়া আছে — শেষ তারিখের আগেই কাজ শেষ করুন। কোনো সমস্যা হলে কলেজ অফিসে (ডাকঘর: বোয়ালিয়া, রাজশাহী-৬০০০) যোগাযোগ করুন।",
    bodyEn:
      "Honours 1st Year (2025-2026 Session) Admission Notice.\n\nWho it applies to: the concerned students/guardians. What to do: log in to the student portal (easycollegemate.com/ecmbcr) to complete admission/form fill-up/fee tasks and keep the required documents ready. Schedule and fee amounts are given on the portal and the college notice board — finish before the deadline. For any problem, contact the college office (Post: Boalia, Rajshahi-6000).",
    downloadUrl: "/images/pgcr/notice-hons-admission.jpeg",
    isDemo: false,
  },
  {
    id: "notice-hons-release-slip-2024-25",
    slug: "hons-1st-year-2nd-release-slip-2024-25",
    title:
      "স্নাতক (সম্মান) ১ম বর্ষ (২০২৪-২০২৫ শিক্ষাবর্ষের) ২য় রিলিজ স্লিপের ভর্তির নোটিশ",
    titleEn:
      "Honours 1st Year (2024-2025 Session) 2nd Release Slip Admission Notice",
    category: "ভর্তি",
    date: "2025-10-21",
    deadline: "",
    summary:
      "স্নাতক (সম্মান) ১ম বর্ষ (২০২৪-২০২৫ শিক্ষাবর্ষের) ২য় রিলিজ স্লিপের ভর্তির নোটিশ — বিস্তারিত জানতে বিজ্ঞপ্তিটি দেখুন।",
    summaryEn:
      "Honours 1st Year (2024-2025 Session) 2nd Release Slip Admission Notice — see the notice for details.",
    body: "স্নাতক (সম্মান) ১ম বর্ষ (২০২৪-২০২৫ শিক্ষাবর্ষের) ২য় রিলিজ স্লিপের ভর্তির নোটিশ।\n\nকারা প্রযোজ্য: সংশ্লিষ্ট শিক্ষার্থী/অভিভাবক। করণীয়: শিক্ষার্থী পোর্টালে (easycollegemate.com/ecmbcr) লগইন করে আবেদন/ফরম পূরণ/ফি সংক্রান্ত কাজ সম্পন্ন করুন এবং প্রয়োজনীয় কাগজপত্র সঙ্গে রাখুন। সময়সূচি ও ফি-এর পরিমাণ পোর্টাল ও কলেজ নোটিশ বোর্ডে দেওয়া আছে — শেষ তারিখের আগেই কাজ শেষ করুন। কোনো সমস্যা হলে কলেজ অফিসে (ডাকঘর: বোয়ালিয়া, রাজশাহী-৬০০০) যোগাযোগ করুন।",
    bodyEn:
      "Honours 1st Year (2024-2025 Session) 2nd Release Slip Admission Notice.\n\nWho it applies to: the concerned students/guardians. What to do: log in to the student portal (easycollegemate.com/ecmbcr) to complete admission/form fill-up/fee tasks and keep the required documents ready. Schedule and fee amounts are given on the portal and the college notice board — finish before the deadline. For any problem, contact the college office (Post: Boalia, Rajshahi-6000).",
    downloadUrl: "",
    isDemo: false,
  },
  {
    id: "notice-hsc-admission-extension-2024-08",
    slug: "hsc-admission-deadline-extended-2024-08",
    title:
      "ভর্তি বিজ্ঞপ্তি: উচ্চ মাধ্যমিক (২০২৪-২০২৫) শিক্ষাবর্ষে একাদশ শ্রেণিতে অনলাইনের মাধ্যমে শিক্ষার্থী ভর্তির সময়সীমা বৃদ্ধি প্রসঙ্গে",
    titleEn:
      "Admission Notice: HSC (2024-2025) Class XI Online Admission Deadline Extended",
    category: "ভর্তি",
    date: "2024-08-04",
    deadline: "",
    summary:
      "ভর্তি বিজ্ঞপ্তি: উচ্চ মাধ্যমিক (২০২৪-২০২৫) শিক্ষাবর্ষে একাদশ শ্রেণিতে অনলাইনের মাধ্যমে শিক্ষার্থী ভর্তির সময়সীমা বৃদ্ধি প্রসঙ্গে — বিস্তারিত জানতে বিজ্ঞপ্তিটি দেখুন।",
    summaryEn:
      "Admission Notice: HSC (2024-2025) Class XI Online Admission Deadline Extended — see the notice for details.",
    body: "ভর্তি বিজ্ঞপ্তি: উচ্চ মাধ্যমিক (২০২৪-২০২৫) শিক্ষাবর্ষে একাদশ শ্রেণিতে অনলাইনের মাধ্যমে শিক্ষার্থী ভর্তির সময়সীমা বৃদ্ধি প্রসঙ্গে।\n\nকারা প্রযোজ্য: সংশ্লিষ্ট শিক্ষার্থী/অভিভাবক। করণীয়: শিক্ষার্থী পোর্টালে (easycollegemate.com/ecmbcr) লগইন করে আবেদন/ফরম পূরণ/ফি সংক্রান্ত কাজ সম্পন্ন করুন এবং প্রয়োজনীয় কাগজপত্র সঙ্গে রাখুন। সময়সূচি ও ফি-এর পরিমাণ পোর্টাল ও কলেজ নোটিশ বোর্ডে দেওয়া আছে — শেষ তারিখের আগেই কাজ শেষ করুন। কোনো সমস্যা হলে কলেজ অফিসে (ডাকঘর: বোয়ালিয়া, রাজশাহী-৬০০০) যোগাযোগ করুন।",
    bodyEn:
      "Admission Notice: HSC (2024-2025) Class XI Online Admission Deadline Extended.\n\nWho it applies to: the concerned students/guardians. What to do: log in to the student portal (easycollegemate.com/ecmbcr) to complete admission/form fill-up/fee tasks and keep the required documents ready. Schedule and fee amounts are given on the portal and the college notice board — finish before the deadline. For any problem, contact the college office (Post: Boalia, Rajshahi-6000).",
    downloadUrl: "",
    isDemo: false,
  },
  {
    id: "notice-hons-2nd-year-form-2024-07-31",
    slug: "hons-2nd-year-exam-form-fillup-2023",
    title: "২০২৩ সালের স্নাতক (সম্মান) ২য় বর্ষ পরীক্ষার ফরম পূরণ প্রসঙ্গে",
    titleEn: "Honours 2nd Year Examination 2023 Form Fill-up",
    category: "পরীক্ষা",
    date: "2024-07-31",
    deadline: "",
    summary:
      "২০২৩ সালের স্নাতক (সম্মান) ২য় বর্ষ পরীক্ষার ফরম পূরণ প্রসঙ্গে — বিস্তারিত জানতে বিজ্ঞপ্তিটি দেখুন।",
    summaryEn:
      "Honours 2nd Year Examination 2023 Form Fill-up — see the notice for details.",
    body: "২০২৩ সালের স্নাতক (সম্মান) ২য় বর্ষ পরীক্ষার ফরম পূরণ প্রসঙ্গে।\n\nকারা প্রযোজ্য: সংশ্লিষ্ট শিক্ষার্থী/অভিভাবক। করণীয়: শিক্ষার্থী পোর্টালে (easycollegemate.com/ecmbcr) লগইন করে আবেদন/ফরম পূরণ/ফি সংক্রান্ত কাজ সম্পন্ন করুন এবং প্রয়োজনীয় কাগজপত্র সঙ্গে রাখুন। সময়সূচি ও ফি-এর পরিমাণ পোর্টাল ও কলেজ নোটিশ বোর্ডে দেওয়া আছে — শেষ তারিখের আগেই কাজ শেষ করুন। কোনো সমস্যা হলে কলেজ অফিসে (ডাকঘর: বোয়ালিয়া, রাজশাহী-৬০০০) যোগাযোগ করুন।",
    bodyEn:
      "Honours 2nd Year Examination 2023 Form Fill-up.\n\nWho it applies to: the concerned students/guardians. What to do: log in to the student portal (easycollegemate.com/ecmbcr) to complete admission/form fill-up/fee tasks and keep the required documents ready. Schedule and fee amounts are given on the portal and the college notice board — finish before the deadline. For any problem, contact the college office (Post: Boalia, Rajshahi-6000).",
    downloadUrl: "",
    isDemo: false,
  },
  {
    id: "notice-hsc-admission-extension-2024-07",
    slug: "hsc-admission-time-extended-2024-07",
    title:
      "ভর্তি বিজ্ঞপ্তি: উচ্চ মাধ্যমিক (২০২৪-২০২৫) শিক্ষাবর্ষে ভর্তির সময় বৃদ্ধি প্রসঙ্গে",
    titleEn: "Admission Notice: HSC (2024-2025) Admission Time Extended",
    category: "ভর্তি",
    date: "2024-07-25",
    deadline: "",
    summary:
      "ভর্তি বিজ্ঞপ্তি: উচ্চ মাধ্যমিক (২০২৪-২০২৫) শিক্ষাবর্ষে ভর্তির সময় বৃদ্ধি প্রসঙ্গে — বিস্তারিত জানতে বিজ্ঞপ্তিটি দেখুন।",
    summaryEn:
      "Admission Notice: HSC (2024-2025) Admission Time Extended — see the notice for details.",
    body: "ভর্তি বিজ্ঞপ্তি: উচ্চ মাধ্যমিক (২০২৪-২০২৫) শিক্ষাবর্ষে ভর্তির সময় বৃদ্ধি প্রসঙ্গে।\n\nকারা প্রযোজ্য: সংশ্লিষ্ট শিক্ষার্থী/অভিভাবক। করণীয়: শিক্ষার্থী পোর্টালে (easycollegemate.com/ecmbcr) লগইন করে আবেদন/ফরম পূরণ/ফি সংক্রান্ত কাজ সম্পন্ন করুন এবং প্রয়োজনীয় কাগজপত্র সঙ্গে রাখুন। সময়সূচি ও ফি-এর পরিমাণ পোর্টাল ও কলেজ নোটিশ বোর্ডে দেওয়া আছে — শেষ তারিখের আগেই কাজ শেষ করুন। কোনো সমস্যা হলে কলেজ অফিসে (ডাকঘর: বোয়ালিয়া, রাজশাহী-৬০০০) যোগাযোগ করুন।",
    bodyEn:
      "Admission Notice: HSC (2024-2025) Admission Time Extended.\n\nWho it applies to: the concerned students/guardians. What to do: log in to the student portal (easycollegemate.com/ecmbcr) to complete admission/form fill-up/fee tasks and keep the required documents ready. Schedule and fee amounts are given on the portal and the college notice board — finish before the deadline. For any problem, contact the college office (Post: Boalia, Rajshahi-6000).",
    downloadUrl: "",
    isDemo: false,
  },
  {
    id: "notice-hsc-admission-details-2024",
    slug: "hsc-admission-details-2024-25",
    title:
      "উচ্চ মাধ্যমিক (২০২৪-২০২৫) শিক্ষাবর্ষে ভর্তি সংক্রান্ত বিস্তারিত তথ্য",
    titleEn: "HSC (2024-2025) Admission Details",
    category: "ভর্তি",
    date: "2024-07-16",
    deadline: "",
    summary:
      "উচ্চ মাধ্যমিক (২০২৪-২০২৫) শিক্ষাবর্ষে ভর্তি সংক্রান্ত বিস্তারিত তথ্য — বিস্তারিত জানতে বিজ্ঞপ্তিটি দেখুন।",
    summaryEn:
      "HSC (2024-2025) Admission Details — see the notice for details.",
    body: "উচ্চ মাধ্যমিক (২০২৪-২০২৫) শিক্ষাবর্ষে ভর্তি সংক্রান্ত বিস্তারিত তথ্য।\n\nকারা প্রযোজ্য: সংশ্লিষ্ট শিক্ষার্থী/অভিভাবক। করণীয়: শিক্ষার্থী পোর্টালে (easycollegemate.com/ecmbcr) লগইন করে আবেদন/ফরম পূরণ/ফি সংক্রান্ত কাজ সম্পন্ন করুন এবং প্রয়োজনীয় কাগজপত্র সঙ্গে রাখুন। সময়সূচি ও ফি-এর পরিমাণ পোর্টাল ও কলেজ নোটিশ বোর্ডে দেওয়া আছে — শেষ তারিখের আগেই কাজ শেষ করুন। কোনো সমস্যা হলে কলেজ অফিসে (ডাকঘর: বোয়ালিয়া, রাজশাহী-৬০০০) যোগাযোগ করুন।",
    bodyEn:
      "HSC (2024-2025) Admission Details.\n\nWho it applies to: the concerned students/guardians. What to do: log in to the student portal (easycollegemate.com/ecmbcr) to complete admission/form fill-up/fee tasks and keep the required documents ready. Schedule and fee amounts are given on the portal and the college notice board — finish before the deadline. For any problem, contact the college office (Post: Boalia, Rajshahi-6000).",
    downloadUrl: "",
    isDemo: false,
  },
  {
    id: "notice-hsc-admission-ongoing-2024",
    slug: "hsc-class-xi-admission-ongoing-2024-25",
    title:
      "জরুরী বিজ্ঞপ্তি: একাদশ শ্রেণিতে (সেশন ২০২৪-২০২৫) ভর্তির কার্যক্রম এখন চলমান",
    titleEn:
      "Urgent Notice: Class XI (Session 2024-2025) Admission Now Ongoing",
    category: "ভর্তি",
    date: "2024-07-15",
    deadline: "",
    summary:
      "জরুরী বিজ্ঞপ্তি: একাদশ শ্রেণিতে (সেশন ২০২৪-২০২৫) ভর্তির কার্যক্রম এখন চলমান — বিস্তারিত জানতে বিজ্ঞপ্তিটি দেখুন।",
    summaryEn:
      "Urgent Notice: Class XI (Session 2024-2025) Admission Now Ongoing — see the notice for details.",
    body: "জরুরী বিজ্ঞপ্তি: একাদশ শ্রেণিতে (সেশন ২০২৪-২০২৫) ভর্তির কার্যক্রম এখন চলমান।\n\nকারা প্রযোজ্য: সংশ্লিষ্ট শিক্ষার্থী/অভিভাবক। করণীয়: শিক্ষার্থী পোর্টালে (easycollegemate.com/ecmbcr) লগইন করে আবেদন/ফরম পূরণ/ফি সংক্রান্ত কাজ সম্পন্ন করুন এবং প্রয়োজনীয় কাগজপত্র সঙ্গে রাখুন। সময়সূচি ও ফি-এর পরিমাণ পোর্টাল ও কলেজ নোটিশ বোর্ডে দেওয়া আছে — শেষ তারিখের আগেই কাজ শেষ করুন। কোনো সমস্যা হলে কলেজ অফিসে (ডাকঘর: বোয়ালিয়া, রাজশাহী-৬০০০) যোগাযোগ করুন।",
    bodyEn:
      "Urgent Notice: Class XI (Session 2024-2025) Admission Now Ongoing.\n\nWho it applies to: the concerned students/guardians. What to do: log in to the student portal (easycollegemate.com/ecmbcr) to complete admission/form fill-up/fee tasks and keep the required documents ready. Schedule and fee amounts are given on the portal and the college notice board — finish before the deadline. For any problem, contact the college office (Post: Boalia, Rajshahi-6000).",
    downloadUrl: "",
    isDemo: false,
  },
  {
    id: "notice-hons-2nd-year-form-2024-07-11",
    slug: "hons-2nd-year-exam-form-fillup-2023-july",
    title: "২০২৩ সালের স্নাতক (সম্মান) ২য় বর্ষ পরীক্ষার ফরম পূরণ প্রসঙ্গে",
    titleEn: "Honours 2nd Year Examination 2023 Form Fill-up",
    category: "পরীক্ষা",
    date: "2024-07-11",
    deadline: "",
    summary:
      "২০২৩ সালের স্নাতক (সম্মান) ২য় বর্ষ পরীক্ষার ফরম পূরণ প্রসঙ্গে — বিস্তারিত জানতে বিজ্ঞপ্তিটি দেখুন।",
    summaryEn:
      "Honours 2nd Year Examination 2023 Form Fill-up — see the notice for details.",
    body: "২০২৩ সালের স্নাতক (সম্মান) ২য় বর্ষ পরীক্ষার ফরম পূরণ প্রসঙ্গে।\n\nকারা প্রযোজ্য: সংশ্লিষ্ট শিক্ষার্থী/অভিভাবক। করণীয়: শিক্ষার্থী পোর্টালে (easycollegemate.com/ecmbcr) লগইন করে আবেদন/ফরম পূরণ/ফি সংক্রান্ত কাজ সম্পন্ন করুন এবং প্রয়োজনীয় কাগজপত্র সঙ্গে রাখুন। সময়সূচি ও ফি-এর পরিমাণ পোর্টাল ও কলেজ নোটিশ বোর্ডে দেওয়া আছে — শেষ তারিখের আগেই কাজ শেষ করুন। কোনো সমস্যা হলে কলেজ অফিসে (ডাকঘর: বোয়ালিয়া, রাজশাহী-৬০০০) যোগাযোগ করুন।",
    bodyEn:
      "Honours 2nd Year Examination 2023 Form Fill-up.\n\nWho it applies to: the concerned students/guardians. What to do: log in to the student portal (easycollegemate.com/ecmbcr) to complete admission/form fill-up/fee tasks and keep the required documents ready. Schedule and fee amounts are given on the portal and the college notice board — finish before the deadline. For any problem, contact the college office (Post: Boalia, Rajshahi-6000).",
    downloadUrl: "",
    isDemo: false,
  },
];

const seedNews = [
  {
    id: "news-hsc-2024-admit-card",
    slug: "hsc-2024-admit-card-distribution",
    title:
      "HSC ২০২৪ এর প্রবেশ পত্র বিতরণ ২৪/০৬/২০২৪ (বিজ্ঞান ও ব্যবসায়িক শিক্ষা) ও ২৫/০৬/২০২৪ (মানবিক)",
    titleEn:
      "HSC 2024 Admit Card Distribution on 24/06/2024 (Science & Business Studies) and 25/06/2024 (Humanities)",
    date: "2024-06-24",
    summary:
      "HSC ২০২৪ এর প্রবেশ পত্র বিতরণ ২৪/০৬/২০২৪ (বিজ্ঞান ও ব্যবসায়িক শিক্ষা) ও ২৫/০৬/২০২৪ (মানবিক)।",
    summaryEn:
      "HSC 2024 Admit Card Distribution on 24/06/2024 (Science & Business Studies) and 25/06/2024 (Humanities).",
    body: "HSC ২০২৪ এর প্রবেশ পত্র বিতরণ ২৪/০৬/২০২৪ (বিজ্ঞান ও ব্যবসায়িক শিক্ষা) ও ২৫/০৬/২০২৪ (মানবিক)।\n\nবিস্তারিত তথ্যের জন্য কলেজের নোটিশ বোর্ড দেখুন অথবা কলেজ অফিসে যোগাযোগ করুন।",
    imageUrl: "/images/pgcr/news-admit-card.jpg",
    isDemo: false,
  },
  {
    id: "news-hons-release-slip-2024",
    slug: "hons-1st-year-release-slip-admission-dates-2024",
    title:
      "স্নাতক (সম্মান) ১ম বর্ষে (২০২৩-২৪) প্রথম রিলিজ স্লিপের ভর্তির তারিখ (২৪/০৬/২০২৪ হতে ২৭/০৬/২০২৪)",
    titleEn:
      "Honours 1st Year (2023-24) First Release Slip Admission Dates (24/06/2024 to 27/06/2024)",
    date: "2024-06-24",
    summary:
      "স্নাতক (সম্মান) ১ম বর্ষে (২০২৩-২৪) প্রথম রিলিজ স্লিপের ভর্তির তারিখ (২৪/০৬/২০২৪ হতে ২৭/০৬/২০২৪)।",
    summaryEn:
      "Honours 1st Year (2023-24) First Release Slip Admission Dates (24/06/2024 to 27/06/2024).",
    body: "স্নাতক (সম্মান) ১ম বর্ষে (২০২৩-২৪) প্রথম রিলিজ স্লিপের ভর্তির তারিখ (২৪/০৬/২০২৪ হতে ২৭/০৬/২০২৪)।\n\nবিস্তারিত তথ্যের জন্য কলেজের নোটিশ বোর্ড দেখুন অথবা কলেজ অফিসে যোগাযোগ করুন।",
    imageUrl: "/images/pgcr/news-release-slip.jpg",
    isDemo: false,
  },
  {
    id: "news-eid-holiday-2024",
    slug: "eid-ul-azha-holiday-2024",
    title:
      "১৩/০৬/২০২৪ হতে ২০/০৬/২০২৪ তারিখ পর্যন্ত পবিত্র ঈদুল আযহার ছুটি, ক্লাস শুরু ২৩/০৬/২০২৪",
    titleEn:
      "Eid-ul-Azha Holiday from 13/06/2024 to 20/06/2024, Classes Resume 23/06/2024",
    date: "2024-06-13",
    summary:
      "১৩/০৬/২০২৪ হতে ২০/০৬/২০২৪ তারিখ পর্যন্ত পবিত্র ঈদুল আযহার ছুটি, ক্লাস শুরু ২৩/০৬/২০২৪।",
    summaryEn:
      "Eid-ul-Azha Holiday from 13/06/2024 to 20/06/2024, Classes Resume 23/06/2024.",
    body: "১৩/০৬/২০২৪ হতে ২০/০৬/২০২৪ তারিখ পর্যন্ত পবিত্র ঈদুল আযহার ছুটি, ক্লাস শুরু ২৩/০৬/২০২৪।\n\nবিস্তারিত তথ্যের জন্য কলেজের নোটিশ বোর্ড দেখুন অথবা কলেজ অফিসে যোগাযোগ করুন।",
    imageUrl: "/images/pgcr/news-eid-holiday.jpg",
    isDemo: false,
  },
];

const seedTeachers = [];

const seedDepartments = [
  {
    id: "dept-bangla",
    slug: "bangla",
    name: "বাংলা",
    nameEn: "Bangla",
    levels: ["HSC", "Degree (Pass)", "Honours"],
    description: "বাংলা বিভাগের বিস্তারিত তথ্য শীঘ্রই এই পৃষ্ঠায় যুক্ত হবে।",
    descriptionEn:
      "Detailed information about the Bangla department will be added to this page soon.",
    subjects: ["বাংলা ১ম পত্র", "বাংলা ২য় পত্র"],
    isDemo: false,
  },
  {
    id: "dept-english",
    slug: "english",
    name: "ইংরেজি",
    nameEn: "English",
    levels: ["HSC", "Degree (Pass)", "Honours"],
    description: "ইংরেজি বিভাগের বিস্তারিত তথ্য শীঘ্রই এই পৃষ্ঠায় যুক্ত হবে।",
    descriptionEn:
      "Detailed information about the English department will be added to this page soon.",
    subjects: ["English 1st Paper", "English 2nd Paper"],
    isDemo: false,
  },
  {
    id: "dept-accounting",
    slug: "accounting",
    name: "হিসাববিজ্ঞান",
    nameEn: "Accounting",
    levels: ["HSC", "Degree (Pass)", "Honours"],
    description:
      "হিসাববিজ্ঞান বিভাগের বিস্তারিত তথ্য শীঘ্রই এই পৃষ্ঠায় যুক্ত হবে।",
    descriptionEn:
      "Detailed information about the Accounting department will be added to this page soon.",
    subjects: ["হিসাববিজ্ঞান ১ম পত্র", "হিসাববিজ্ঞান ২য় পত্র"],
    isDemo: false,
  },
  {
    id: "dept-management",
    slug: "management",
    name: "ব্যবস্থাপনা",
    nameEn: "Management",
    levels: ["HSC", "Degree (Pass)", "Honours"],
    description:
      "ব্যবস্থাপনা বিভাগের বিস্তারিত তথ্য শীঘ্রই এই পৃষ্ঠায় যুক্ত হবে।",
    descriptionEn:
      "Detailed information about the Management department will be added to this page soon.",
    subjects: ["ব্যবস্থাপনা ১ম পত্র", "ব্যবস্থাপনা ২য় পত্র"],
    isDemo: false,
  },
  {
    id: "dept-political-science",
    slug: "political-science",
    name: "রাষ্ট্রবিজ্ঞান",
    nameEn: "Political Science",
    levels: ["HSC", "Degree (Pass)", "Honours"],
    description:
      "রাষ্ট্রবিজ্ঞান বিভাগের বিস্তারিত তথ্য শীঘ্রই এই পৃষ্ঠায় যুক্ত হবে।",
    descriptionEn:
      "Detailed information about the Political Science department will be added to this page soon.",
    subjects: ["রাষ্ট্রবিজ্ঞান ১ম পত্র", "রাষ্ট্রবিজ্ঞান ২য় পত্র"],
    isDemo: false,
  },
  {
    id: "dept-social-work",
    slug: "social-work",
    name: "সমাজকর্ম",
    nameEn: "Social Work",
    levels: ["HSC", "Degree (Pass)", "Honours"],
    description:
      "সমাজকর্ম বিভাগের বিস্তারিত তথ্য শীঘ্রই এই পৃষ্ঠায় যুক্ত হবে।",
    descriptionEn:
      "Detailed information about the Social Work department will be added to this page soon.",
    subjects: ["সমাজকর্ম ১ম পত্র", "সমাজকর্ম ২য় পত্র"],
    isDemo: false,
  },
];

const seedGallery = [
  {
    id: "gallery-campus",
    title: "কলেজ ক্যাম্পাস",
    titleEn: "College campus",
    category: "ক্যাম্পাস",
    imageUrl: "/images/pgcr/banner.jpg",
    isDemo: false,
  },
  {
    id: "gallery-principal",
    title: "অধ্যক্ষ (ভারপ্রাপ্ত)",
    titleEn: "Acting Principal",
    category: "ক্যাম্পাস",
    imageUrl: "/images/pgcr/principal.jpg",
    isDemo: false,
  },
  {
    id: "gallery-chairman",
    title: "সভাপতি, গভর্নিং বডি",
    titleEn: "President, Governing Body",
    category: "ক্যাম্পাস",
    imageUrl: "/images/pgcr/chairman.jpeg",
    isDemo: false,
  },
];

const seedRoutines = [];

// Official form sources only — no invented college documents.
const seedForms = [
  {
    id: "form-student-portal",
    title: "ভর্তি / ফরম পূরণ / ফি — শিক্ষার্থী পোর্টাল",
    titleEn: "Admission / Form Fill-up / Fees — Student Portal",
    category: "form",
    fileUrl: "https://easycollegemate.com/ecmbcr/",
    description:
      "ভর্তি আবেদন, পরীক্ষার ফরম পূরণ, ফি পরিশোধ, ফলাফল ও প্রবেশপত্র — সব এক পোর্টালে।",
    isDemo: false,
  },
  {
    id: "form-bangladesh-forms",
    title: "বাংলাদেশ ফরম (সরকারি ফরম)",
    titleEn: "Bangladesh Forms (Government Forms)",
    category: "form",
    fileUrl: "https://forms.gov.bd",
    description:
      "বাংলাদেশ সরকারের বিভিন্ন দপ্তরের অফিসিয়াল ফরম ডাউনলোডের সরকারি পোর্টাল।",
    isDemo: false,
  },
  {
    id: "form-emis-dshe",
    title: "EMIS | DSHE (মাধ্যমিক ও উচ্চ শিক্ষা অধিদপ্তর)",
    titleEn: "EMIS | DSHE (Directorate of Secondary and Higher Education)",
    category: "form",
    fileUrl: "https://emis.gov.bd",
    description:
      "মাধ্যমিক ও উচ্চ শিক্ষা অধিদপ্তরের শিক্ষা ব্যবস্থাপনা তথ্য ব্যবস্থা (EMIS)।",
    isDemo: false,
  },
  {
    id: "form-bangladesh-gov",
    title: "বাংলাদেশ জাতীয় তথ্য বাতায়ন",
    titleEn: "Bangladesh National Portal",
    category: "form",
    fileUrl: "https://bangladesh.gov.bd",
    description: "সরকারি সেবা, ফরম ও তথ্যের জাতীয় পোর্টাল।",
    isDemo: false,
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
  "video1Url",
  "video2Url",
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

// পুরনো placeholder (demo) row public site-এ কখনো যাবে না — database-এ
// cleanup চালানোর আগ পর্যন্তও না।
function isPlaceholder(item) {
  if (!item) return true;
  if (item.isDemo) return true;
  const text = `${item.title || ""} ${item.titleEn || ""} ${item.name || ""}`;
  return /ডেমো|\bdemo\b/i.test(text);
}

function cleanSettings(settings) {
  const out = { ...seedSettings, ...settings };
  for (const key of Object.keys(seedSettings)) {
    if (typeof out[key] === "string" && /ডেমো|\bdemo\b/i.test(out[key])) {
      out[key] = seedSettings[key];
    }
  }
  if (!/[\u0980-\u09FF]/.test(out.presidentName || "")) {
    out.presidentName = seedSettings.presidentName;
  }
  return out;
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
    if ((await col.countDocuments()) === 0 && SEED[name].length > 0) {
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
      const items = (await getAll(collection)).filter(
        (item) => !isPlaceholder(item),
      );
      res.json({ items });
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
      if (!item || isPlaceholder(item))
        return res.status(404).json({ error: "Not found" });
      res.json({ item });
    }),
  );
}

app.get(
  "/api/settings",
  asyncHandler(async (req, res) => {
    res.json({ settings: cleanSettings(await getSettings()) });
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
    const [notices, news, teachers, departments, forms] = (
      await Promise.all([
        getAll("notices"),
        getAll("news"),
        getAll("teachers"),
        getAll("departments"),
        getAll("forms"),
      ])
    ).map((items) => items.filter((item) => !isPlaceholder(item)));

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

// One-time cleanup: পুরনো demo/placeholder data মুছে আসল seed বসানো।
// Idempotent — বারবার চালালেও ক্ষতি নেই, আসল (admin-এর যোগ করা) data
// ছোঁয়া হয় না। Admin-only।
app.post(
  "/api/admin/cleanup-demo",
  requireAuth,
  requireAdmin,
  strictLimit,
  asyncHandler(async (req, res) => {
    const removed = {};
    const added = {};
    for (const collection of COLLECTIONS) {
      const existing = await getAll(collection);
      removed[collection] = 0;
      for (const item of existing) {
        if (isPlaceholder(item) && (await deleteItem(collection, item.id))) {
          removed[collection] += 1;
        }
      }
      const remaining = await getAll(collection);
      const seen = new Set(remaining.map((item) => item.slug || item.id));
      added[collection] = 0;
      for (const seedItem of SEED[collection]) {
        if (!seen.has(seedItem.slug || seedItem.id)) {
          await insertItem(collection, clone(seedItem));
          added[collection] += 1;
        }
      }
    }
    // Settings-এর পুরনো placeholder লেখা আসল মানে বদলে দেওয়া
    const current = await getSettings();
    const cleaned = cleanSettings(current);
    const patch = {};
    for (const key of Object.keys(seedSettings)) {
      if (current[key] !== cleaned[key]) patch[key] = cleaned[key];
    }
    if (Object.keys(patch).length > 0) await updateSettings(patch);
    res.json({ ok: true, removed, added, settingsFixed: Object.keys(patch) });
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
