/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Camera,
  Leaf,
  Trash2,
  User,
  Award,
  Image as ImageIcon,
  Loader2,
  ArrowLeft,
  Info,
  CheckCircle2,
  AlertTriangle,
  Recycle,
  Droplets,
  Zap,
  Flame,
  Sprout,
  TrendingDown,
  ChevronRight,
  BookOpen,
  Plus,
  MapPin,
  Sparkles,
  BarChart3,
  Lightbulb,
  Instagram,
  ShoppingBag,
  Trees,
  Coins,
  Check,
  KeyRound,
  Minus,
  LogOut,
  Eye,
  EyeOff,
  ShieldAlert,
  Ban,
  Clock,
  CheckCircle,
  XCircle,
  MoreVertical,
  Bell,
  X,
  Gift,
  Activity,
  Bug,
  Filter,
  Building2,
  Search,
  Copy,
  Lock,
  Trophy,
  Package,
  FileText,
  Layers,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from 'recharts';
import { auth, db, googleProvider } from './lib/firebase';
import { normalizePhotoUrl } from './lib/photoUrl';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  addDoc,
  onSnapshot,
  query,
  where,
  getDocs,
} from 'firebase/firestore';
import { analyzeWaste, WasteAnalysis, genAI } from './services/gemini';
import { detectWasteWithONNX, isONNXModelAvailable } from './services/wasteDetection';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { logError } from './lib/errorLogger';
import { EDUCATIONAL_ARTICLES } from './constants';
import { MapContainer } from './components/MapContainer';
import { DailyMissions } from './components/DailyMissions';
import UserQR from './components/UserQR';
import PartnerOnboarding from './components/PartnerOnboarding';
import PartnerSelfSubmit from './components/PartnerSelfSubmit';
import InstitutionRegisterModal from './components/institution/InstitutionRegisterModal';
import PartnerDashboard from './components/PartnerDashboard';
import PartnerTransactionSubmit from './components/PartnerTransactionSubmit';
import UserDepositSubmit from './components/UserDepositSubmit';
import { syncMissionStatuses } from './services/missionService';
import type { Mission, MissionProgress, QuizQuestion } from './types';
import RewardManagement from './components/RewardManagement';
import QuizScreen from './components/QuizScreen';
import SuperAdminDashboard from './components/superAdmin/SuperAdminDashboard';
import InstitutionAdminDashboard from './components/institution/InstitutionAdminDashboard';
import LeaderboardView from './components/leaderboard/LeaderboardView';
import AchievementModal from './components/leaderboard/AchievementModal';
import { BadgeMedal } from './components/leaderboard/BadgeMedal';
import LeaderboardRewardSettings from './components/admin/LeaderboardRewardSettings';
import UserProfileHeader from './components/profile/UserProfileHeader';
import ActiveAchievementsCard from './components/profile/ActiveAchievementsCard';
import { isBadgeActive } from './components/profile/badgeExpiryUtils';
import ViewModeSwitcher, { ViewMode } from './components/navigation/ViewModeSwitcher';
import DesktopSidebar from './components/navigation/DesktopSidebar';
import HomeInfoBanner from './components/home/HomeInfoBanner';
import AppFooter from './components/navigation/AppFooter';
import type { UserBadge } from './types';

// --- Type Definitions ---
type AppState =
  | 'login' | 'welcome' | 'main' | 'scanning' | 'result'
  | 'user_dashboard' | 'redemption' | 'education_list' | 'education_detail'
  | 'map' | 'about' | 'scan_options' | 'admin_dashboard' | 'super_admin_dashboard' | 'institution_admin_dashboard' | 'partner_dashboard'
  | 'waste_bank_list' | 'waste_bank_calculate' | 'waste_bank_verify'
  | 'daily_missions' | 'welcome'
  | 'quiz' | 'leaderboard';

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  date: string;
  type: 'success' | 'warning' | 'info';
  isRead: boolean;
  depositId?: string;
  userName?: string;
  depositItems?: { category: string; name?: string; weight: number; points: number }[];
  totalWeight?: number;
  totalPoints?: number;
}

interface ScanHistoryItem {
  id: string;
  name: string;
  category: string;
  date: string;
  timestamp?: number;
  impact: { co2: number; water: number; energy: number };
  image?: string;
  photoUrl?: string;
}

interface DepositHistoryItem {
  id: string;
  date: string;
  items: { category: string; weight: number; points: number }[];
  totalPoints: number;
  totalWeight: number;
  status: 'Pending' | 'Approved' | 'Rejected';
  image?: string;
  photoUrl?: string;
  proofImage?: string;
  location?: string;
  userEmail?: string;
  userUid?: string;
}

interface ClaimHistoryItem {
  id: string;
  title: string;
  points: number;
  date: string;
  status: 'Pending' | 'Success' | 'Rejected';
  userEmail?: string;
  userUid?: string;
}

interface UserData {
  uid?: string;
  email: string;
  displayName: string;
  username?: string;
  avatarUrl?: string;
  photoURL?: string;
  avatarFrame?: string;
  bio?: string;
  role?: string;
  institutionId?: string;
  institutionCode?: string;
  qrToken?: string;
  points: number;
  scans: number;
  level: string;
  streak: number;
  lastLogin: string;
  mascotName: string;
  isBanned?: boolean;
  badges?: UserBadge[];
  claimedLeaderboardRewards?: string[];
  history: { date: string; co2: number; water: number; energy: number }[];
  scanHistory: ScanHistoryItem[];
  claimHistory: ClaimHistoryItem[];
  depositHistory: DepositHistoryItem[];
  notifications: NotificationItem[];
}

// --- About Screen ---
const AboutScreen = ({ onBack }: { onBack: () => void }) => (
  <motion.div
    initial={{ opacity: 0, x: 20 }}
    animate={{ opacity: 1, x: 0 }}
    exit={{ opacity: 0, x: -20 }}
    className="p-6 pb-40 max-w-4xl mx-auto"
  >
    <header className="flex items-center justify-between mb-8">
      <h2 className="text-2xl font-display font-black text-stone-900">Tentang</h2>
      <button onClick={onBack} className="p-3 bg-white rounded-2xl shadow-sm border border-stone-100 active:scale-95 transition-transform">
        <ArrowLeft size={20} className="text-stone-600" />
      </button>
    </header>
    <div className="bg-white rounded-[40px] p-8 border border-stone-100 shadow-sm space-y-4">
      <div className="w-20 h-20 flex items-center justify-center mx-auto mb-4">
        <img src="/logo_NeuroCycle.png" alt="NeuroCycle Logo" className="w-full h-full object-contain drop-shadow-[0_8px_16px_rgba(0,0,0,0.18)]" />
      </div>
      <h3 className="text-xl font-display font-bold text-stone-900 text-center">NeuroCycle</h3>
      <p className="text-sm text-stone-500 text-center leading-relaxed">
        Aplikasi pengelolaan sampah cerdas berbasis AI untuk membantu masyarakat memilah, mendaur ulang, dan mendapatkan reward dari aktivitas ramah lingkungan.
      </p>
      <div className="pt-4 border-t border-stone-100 text-center">
        <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest">Versi 1.0.0</p>
      </div>
    </div>
  </motion.div>
);

const RedemptionCenter = ({ points, onBack, onClaim }: { points: number, onBack: () => void, onClaim: (offer: any) => void }) => {
  const [selectedOffer, setSelectedOffer] = useState<any>(null);
  const [offers, setOffers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      query(collection(db, 'rewards'), where('isActive', '==', true)),
      (snapshot) => {
        const list = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        list.sort((a: any, b: any) => a.points - b.points);
        setOffers(list);
        setLoading(false);
      },
      (err) => {
        console.error("Error loading offers:", err);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const renderOfferIcon = (offer: any) => {
    if (offer.imageUrl) {
      return (
        <img
          src={offer.imageUrl}
          alt={offer.title}
          className="w-full h-full object-cover rounded-2xl"
          onError={(e) => {
            (e.target as HTMLElement).style.display = 'none';
          }}
        />
      );
    }
    // Fallback based on category
    switch (offer.category) {
      case 'E-Wallet':
        return <Zap size={24} className="text-blue-500 fill-blue-500" />;
      case 'Donasi':
      case 'Donasi / Lingkungan':
        return <Trees size={24} className="text-emerald-500" />;
      case 'Energi':
        return <Zap size={24} className="text-amber-500 fill-amber-500" />;
      case 'Merchandise':
        return <ShoppingBag size={24} className="text-orange-500" />;
      case 'Telekomunikasi':
        return <Zap size={24} className="text-purple-500 fill-purple-500" />;
      default:
        return <Gift size={24} className="text-emerald-500" />;
    }
  };

  const handleClaim = () => {
    if (selectedOffer) {
      onClaim(selectedOffer);
      setSelectedOffer(null);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 100 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -100 }}
      className="fixed inset-0 bg-stone-50 z-150 overflow-y-auto"
    >
      <div className="p-6 max-w-5xl mx-auto min-h-screen pb-32">
        <header className="flex items-center justify-between mb-8">
          <button onClick={onBack} className="p-3 bg-white rounded-2xl shadow-sm border border-stone-100 active:scale-95 transition-transform">
            <ArrowLeft size={20} className="text-stone-600" />
          </button>
          <div className="bg-emerald-600 px-6 py-2 rounded-2xl text-white font-bold flex items-center gap-2 shadow-lg shadow-emerald-100">
            <Coins size={18} />
            {points.toLocaleString()} <span className="text-[10px] opacity-70">NP</span>
          </div>
        </header>

        <div className="mb-10">
          <h2 className="text-3xl font-display font-black text-stone-900 mb-2">Penukaran Poin</h2>
          <p className="text-sm text-stone-500">Ubah kepedulianmu menjadi manfaat nyata.</p>
        </div>

        {loading ? (
          <div className="text-center py-20">
            <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-stone-400 font-bold uppercase tracking-widest text-[10px]">Memuat daftar hadiah...</p>
          </div>
        ) : offers.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-[40px] border border-stone-100 p-8 shadow-sm">
            <Gift className="mx-auto text-stone-300 mb-4" size={48} />
            <h3 className="font-bold text-stone-800 mb-1">Belum Ada Hadiah</h3>
            <p className="text-stone-500 text-sm">Silakan hubungi admin atau kembali lagi nanti untuk melihat penukaran poin terbaru.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {offers.map((offer, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                className="bg-white p-5 rounded-4xl border border-stone-100 shadow-sm flex items-center gap-4 group hover:border-emerald-500/30 transition-all"
              >
                <div className="w-14 h-14 bg-stone-50 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform overflow-hidden shrink-0 border border-stone-100">
                  {renderOfferIcon(offer)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-black text-stone-300 uppercase tracking-widest truncate">{offer.category}</p>
                  <h4 className="font-bold text-stone-800 truncate">{offer.title}</h4>
                  <div className="flex items-center gap-1.5 mt-1">
                    <Coins size={12} className="text-amber-500" />
                    <span className="text-xs font-bold text-amber-600">{offer.points.toLocaleString()} NP</span>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedOffer(offer)}
                  disabled={points < offer.points}
                  className={`py-3 px-6 rounded-2xl font-bold text-xs shadow-sm transition-all shrink-0 ${points >= offer.points
                    ? 'bg-emerald-600 text-white shadow-emerald-100 active:scale-95'
                    : 'bg-stone-100 text-stone-300 pointer-events-none'
                    }`}
                >
                  {points >= offer.points ? 'Tukar' : 'Kurang'}
                </button>
              </motion.div>
            ))}
          </div>
        )}

        <div className="mt-12 p-8 bg-linear-to-br from-emerald-100 to-teal-50 rounded-[40px] text-center border border-emerald-200/50">
          <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm">
            <Sparkles size={24} className="text-emerald-600" />
          </div>
          <p className="text-xs font-black text-emerald-800 mb-2 uppercase tracking-widest">Coming Soon</p>
          <p className="text-stone-600 text-sm font-medium">Evolusi Maskot: NeuroDragon & Voucher Merchant Lokal</p>
        </div>
      </div>

      {/* Confirmation Modal */}
      <AnimatePresence>
        {selectedOffer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-stone-900/60 backdrop-blur-md z-200 flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white w-full max-w-sm rounded-[40px] p-8 shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full -mr-16 -mt-16 blur-2xl" />

              <div className="w-20 h-20 bg-emerald-50 rounded-4xl flex items-center justify-center mx-auto mb-6 text-emerald-600">
                <CheckCircle2 size={40} />
              </div>

              <div className="text-center mb-8">
                <h3 className="text-2xl font-display font-black text-stone-900 mb-2">Selamat!</h3>
                <p className="text-stone-500 text-sm leading-relaxed">
                  Kamu sudah bisa mendapatkan <span className="font-bold text-emerald-600">"{selectedOffer.title}"</span>. Apakah kamu ingin klaim sekarang?
                </p>
              </div>

              <div className="space-y-3">
                <button
                  onClick={handleClaim}
                  className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-bold text-lg shadow-xl shadow-emerald-200 active:scale-95 transition-all flex items-center justify-center gap-3"
                >
                  <Instagram size={20} />
                  DM Admin Instagram
                </button>
                <button
                  onClick={() => setSelectedOffer(null)}
                  className="w-full py-4 bg-stone-50 text-stone-400 rounded-2xl font-bold text-sm hover:bg-stone-100 transition-colors"
                >
                  Nanti Saja
                </button>
              </div>

              <p className="text-[10px] text-stone-300 text-center mt-6 uppercase font-black tracking-widest leading-relaxed">
                Poin terpotong otomatis &<br />Instagram DM admin akan terbuka
              </p>
            </motion.div>
          </motion.div>
        )}
        
      </AnimatePresence>
    </motion.div>
  );
};

// Helper map for dynamic icon rendering
const IconMap: Record<string, React.ElementType> = {
  MapPin: MapPin,
  X: X,
  Trash2: Trash2,
  Camera: Camera,
  Leaf: Leaf,
  User: User,
  Award: Award,
  ImageIcon: ImageIcon,
  Loader2: Loader2,
  ArrowLeft: ArrowLeft,
  Info: Info,
  CheckCircle2: CheckCircle2,
  Recycle: Recycle,
  Droplets: Droplets,
  Zap: Zap,
  Flame: Flame,
  Sprout: Sprout,
  TrendingDown: TrendingDown,
  ChevronRight: ChevronRight,
  BookOpen: BookOpen,
  Plus: Plus,
  Sparkles: Sparkles,
  BarChart3: BarChart3,
  Lightbulb: Lightbulb,
  Instagram: Instagram,
  ShoppingBag: ShoppingBag,
  Trees: Trees,
  Coins: Coins,
  Check: Check,
  Minus: Minus,
  AlertTriangle: AlertTriangle,
};

const EducationList = ({ onBack, onSelectArticle, isDesktop = false }: {
  onBack: () => void,
  onSelectArticle: (article: any) => void,
  isDesktop?: boolean
}) => {
  const [articles, setArticles] = useState<any[]>([]);
  const [loadingArticles, setLoadingArticles] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    import('./services/missionService').then(({ getPublishedArticles }) => {
      const unsub = getPublishedArticles((fetched: any[]) => {
        setArticles(fetched.length > 0 ? fetched : EDUCATIONAL_ARTICLES);
        setLoadingArticles(false);
      });
      return unsub;
    });
  }, []);

  const displayArticles = useMemo(() => {
    if (loadingArticles) return [];
    if (!searchQuery.trim()) return articles;
    const q = searchQuery.toLowerCase();
    return articles.filter(a =>
      a.title?.toLowerCase().includes(q) ||
      a.excerpt?.toLowerCase().includes(q) ||
      a.author?.toLowerCase().includes(q)
    );
  }, [loadingArticles, articles, searchQuery]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className={`pb-40 ${isDesktop ? 'p-6 sm:p-8 max-w-5xl mx-auto' : 'p-4 pb-36 max-w-md mx-auto'}`}
    >
      <header className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-xl sm:text-2xl font-display font-black text-stone-900 flex items-center gap-2">
            <span>Pusat Edukasi</span>
            <BookOpen size={20} className="text-emerald-600" />
          </h2>
          <p className="text-[11px] sm:text-xs text-stone-500 font-medium mt-0.5">
            Panduan cerdas pilah sampah & wawasan ramah lingkungan
          </p>
        </div>
        <button
          onClick={onBack}
          className="w-10 h-10 rounded-2xl bg-white hover:bg-stone-100 text-stone-700 flex items-center justify-center shadow-xs border border-stone-200 transition-all cursor-pointer active:scale-95 shrink-0"
          title="Kembali"
        >
          <ArrowLeft size={18} />
        </button>
      </header>

      {/* Search Bar */}
      <div className="relative mb-4">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Cari artikel atau topik daur ulang..."
          className="w-full pl-10 pr-9 py-2.5 bg-white border border-stone-200/90 rounded-2xl text-xs text-stone-800 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all shadow-xs"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-0.5"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {loadingArticles ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <Loader2 className="animate-spin text-emerald-500" size={36} />
          <p className="text-xs text-stone-400 font-medium">Memuat artikel edukasi...</p>
        </div>
      ) : displayArticles.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-dashed border-stone-200 p-6">
          <div className="w-12 h-12 rounded-2xl bg-stone-100 text-stone-400 flex items-center justify-center mx-auto mb-3">
            <BookOpen size={24} />
          </div>
          <h4 className="font-bold text-sm text-stone-800">Tidak ada artikel ditemukan</h4>
          <p className="text-xs text-stone-400 mt-1">Coba kata kunci pencarian yang lain.</p>
        </div>
      ) : (
        <div className={isDesktop ? "grid grid-cols-1 md:grid-cols-2 gap-5" : "flex flex-col gap-3.5"}>
          {displayArticles.map((article) => {
            const iconComp = IconMap[article.icon] || BookOpen;
            const isPdf = article.contentType === 'pdf';

            return (
              <motion.div
                key={article.id}
                whileHover={isDesktop ? { y: -3, scale: 1.01 } : {}}
                whileTap={{ scale: 0.98 }}
                onClick={() => onSelectArticle(article)}
                className={`bg-white rounded-3xl border border-stone-200/80 hover:border-emerald-400 shadow-xs hover:shadow-lg transition-all cursor-pointer group flex flex-col justify-between ${
                  isDesktop ? 'p-5 min-h-[170px]' : 'p-4 gap-2.5'
                }`}
              >
                {/* Top Section: Header & Content */}
                <div className="flex flex-col gap-3">
                  {/* Header row: Icon, Category Badges & Chevron */}
                  <div className="flex items-center justify-between gap-3 w-full">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100 group-hover:scale-105 group-hover:bg-emerald-100/60 transition-all">
                        {React.createElement(iconComp, { size: 20, className: `text-${article.color || 'emerald'}-600` })}
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                        {isPdf && (
                          <span className="text-[10px] font-black uppercase tracking-wider text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200">
                            PDF
                          </span>
                        )}
                        <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                          {article.category || 'Lingkungan'}
                        </span>
                        <span className="text-[10px] font-medium text-stone-500 bg-stone-100 px-2 py-0.5 rounded-md flex items-center gap-1">
                          <Clock size={11} className="text-stone-400" />
                          <span>{article.readTime}</span>
                        </span>
                      </div>
                    </div>
                    <ChevronRight size={18} className="text-stone-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all shrink-0" />
                  </div>

                  {/* Title & Excerpt */}
                  <div className="min-w-0">
                    <h4 className="font-bold text-stone-900 text-sm sm:text-base leading-snug group-hover:text-emerald-700 transition-colors line-clamp-2">
                      {article.title}
                    </h4>
                    <p className="text-xs text-stone-500 line-clamp-2 leading-relaxed mt-1">
                      {article.excerpt}
                    </p>
                  </div>
                </div>

                {/* Footer: Author & Baca Selengkapnya */}
                <div className="mt-3 pt-3 border-t border-stone-100 flex items-center justify-between text-xs text-stone-400">
                  <div className="flex items-center gap-1.5 min-w-0 flex-1 pr-2">
                    <User size={12} className="text-stone-400 shrink-0" />
                    <span className="font-medium text-stone-600 truncate max-w-[220px]">
                      {article.author || 'Tim Edukasi'}
                    </span>
                  </div>
                  <span className="text-xs font-bold text-emerald-600 group-hover:text-emerald-700 group-hover:underline shrink-0">
                    Baca Selengkapnya →
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
};

// Helper untuk menghilangkan pesan notifikasi duplikat/spam
const deduplicateNotifications = (notifs: NotificationItem[]): NotificationItem[] => {
  if (!notifs || !Array.isArray(notifs)) return [];
  const seen = new Set<string>();
  return notifs.filter(n => {
    // Notifikasi status akun partner cukup 1 pesan saja, tidak boleh berulang
    const key = n.title === 'Akun Terdaftar sebagai Partner'
      ? 'partner_notice'
      : `${n.title.trim()}_${n.message.trim()}_${n.depositId || ''}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

// Helper untuk mendapatkan visual kategori sampah jika scan lama tidak menyimpan foto
const getScanVisual = (category?: string, name?: string) => {
  const text = `${category || ''} ${name || ''}`.toLowerCase();
  if (text.includes('organik') || text.includes('banana') || text.includes('pisang') || text.includes('makanan') || text.includes('buah') || text.includes('sayur') || text.includes('daun') || text.includes('sisa')) {
    return {
      bgColor: 'bg-emerald-50 border border-emerald-200/90',
      textColor: 'text-emerald-700',
      badgeBg: 'bg-emerald-100/90 text-emerald-800 border-emerald-200',
      label: 'Organik',
      icon: <Leaf size={22} className="text-emerald-600" />
    };
  }
  if (text.includes('plastik') || text.includes('bucket') || text.includes('pail') || text.includes('botol') || text.includes('gelas') || text.includes('ember') || text.includes('kresek') || text.includes('sedotan')) {
    return {
      bgColor: 'bg-blue-50 border border-blue-200/90',
      textColor: 'text-blue-700',
      badgeBg: 'bg-blue-100/90 text-blue-800 border-blue-200',
      label: 'Plastik',
      icon: <Recycle size={22} className="text-blue-600" />
    };
  }
  if (text.includes('kertas') || text.includes('paper') || text.includes('karton') || text.includes('kardus') || text.includes('buku') || text.includes('dokumen')) {
    return {
      bgColor: 'bg-amber-50 border border-amber-200/90',
      textColor: 'text-amber-700',
      badgeBg: 'bg-amber-100/90 text-amber-800 border-amber-200',
      label: 'Kertas',
      icon: <FileText size={22} className="text-amber-600" />
    };
  }
  if (text.includes('logam') || text.includes('metal') || text.includes('kaleng') || text.includes('besi') || text.includes('aluminium') || text.includes('kawat')) {
    return {
      bgColor: 'bg-slate-100 border border-slate-300/90',
      textColor: 'text-slate-800',
      badgeBg: 'bg-slate-200/90 text-slate-800 border-slate-300',
      label: 'Logam',
      icon: <Package size={22} className="text-slate-700" />
    };
  }
  if (text.includes('kaca') || text.includes('glass') || text.includes('cermin') || text.includes('beling')) {
    return {
      bgColor: 'bg-cyan-50 border border-cyan-200/90',
      textColor: 'text-cyan-700',
      badgeBg: 'bg-cyan-100/90 text-cyan-800 border-cyan-200',
      label: 'Kaca',
      icon: <Sparkles size={22} className="text-cyan-600" />
    };
  }
  if (text.includes('b3') || text.includes('baterai') || text.includes('elektronik') || text.includes('hazard') || text.includes('lampu') || text.includes('aki')) {
    return {
      bgColor: 'bg-rose-50 border border-rose-200/90',
      textColor: 'text-rose-700',
      badgeBg: 'bg-rose-100/90 text-rose-800 border-rose-200',
      label: 'B3',
      icon: <AlertTriangle size={22} className="text-rose-600" />
    };
  }
  return {
    bgColor: 'bg-emerald-50/70 border border-emerald-200/80',
    textColor: 'text-emerald-700',
    badgeBg: 'bg-stone-100 text-stone-700 border-stone-200',
    label: category || 'Sampah',
    icon: <Camera size={22} className="text-emerald-600" />
  };
};

const UserDashboard = ({
  userData,
  onPointsClick,
  onBack,
  onDeleteHistory,
  onClearAllHistory,
  saveUserData,
  onShowQR,
  onShowPartner,
  onShowPartnerTx,
  onShowUserDeposit,
  onOpenLeaderboard,
  onOpenAchievements,
  isDesktop = false
}: {
  userData: UserData;
  onPointsClick: () => void;
  onBack: () => void;
  onDeleteHistory: (id: string) => void;
  onClearAllHistory?: () => void;
  saveUserData: (data: UserData) => void;
  onShowQR: () => void;
  onShowPartner: () => void;
  onShowPartnerTx: () => void;
  onShowUserDeposit?: () => void;
  onOpenLeaderboard?: () => void;
  onOpenAchievements?: () => void;
  isDesktop?: boolean;
}) => {
  const [activeTab, setActiveTab] = useState<'scan' | 'deposit' | 'claim' | 'transactions'>('scan');
  const [filterDay, setFilterDay] = useState('');
  const [filterMonth, setFilterMonth] = useState('');
  const [filterYear, setFilterYear] = useState('');
  const [userTransactions, setUserTransactions] = useState<any[]>([]);
  const [isPartner, setIsPartner] = useState(false);
  const [partnerDoc, setPartnerDoc] = useState<any>(null);
  const [previewScan, setPreviewScan] = useState<ScanHistoryItem | null>(null);

  useEffect(() => {
    if (!userData.uid) return;
    const checkPartner = async () => {
      const q1 = query(collection(db, 'partners'), where('ownerUid', '==', userData.uid));
      const snap1 = await getDocs(q1);
      if (!snap1.empty) {
        setIsPartner(true);
        setPartnerDoc(snap1.docs[0].data());
        return;
      }
      const q2 = query(collection(db, 'partners'), where('email', '==', userData.email));
      const snap2 = await getDocs(q2);
      if (!snap2.empty) {
        setIsPartner(true);
        setPartnerDoc(snap2.docs[0].data());
      }
    };
    checkPartner();
  }, [userData.uid, userData.email]);

  useEffect(() => {
    if (!isPartner || !partnerDoc || !userData?.email) return;

    const currentNotifs = userData.notifications || [];
    const cleanedNotifs = deduplicateNotifications(currentNotifs);
    const alreadyHasPartnerNotif = cleanedNotifs.some(n => n.title === 'Akun Terdaftar sebagai Partner');
    const hasSpamDuplicates = cleanedNotifs.length !== currentNotifs.length;

    if (!alreadyHasPartnerNotif) {
      const partnerNotification: NotificationItem = {
        id: 'partner_notice_' + (userData.uid || Math.random().toString(36).substr(2, 9)),
        title: 'Akun Terdaftar sebagai Partner',
        message: `Akun Google ini (${userData.email}) sudah terdaftar sebagai Partner: ${partnerDoc.name || 'Bank Sampah'}. Silakan login melalui menu Partner untuk mengakses dashboard partner.`,
        date: new Date().toLocaleString('id-ID'),
        type: 'warning',
        isRead: false
      };
      saveUserData({ ...userData, notifications: [partnerNotification, ...cleanedNotifs] });
    } else if (hasSpamDuplicates) {
      // Otomatis bersihkan spam notifikasi berulang yang menumpuk
      saveUserData({ ...userData, notifications: cleanedNotifs });
    }
  }, [isPartner, partnerDoc?.name, userData?.email]);

  const filteredScanHistory = useMemo(() => {
    const history = userData.scanHistory || [];
    if (!filterDay && !filterMonth && !filterYear) return history;

    return history.filter(item => {
      // item.date format: D/M/YYYY HH.MM.SS or DD/MM/YYYY HH.MM.SS (potentially with a comma before time)
      const datePart = item.date.split(' ')[0]; // Get "D/M/YYYY" or "DD/MM/YYYY,"
      const dateSegments = datePart.split('/'); // Get ['D', 'M', 'YYYY'] or ['DD', 'MM', 'YYYY,']

      const itemDayRaw = dateSegments[0];
      const itemMonthRaw = dateSegments[1];
      const itemYearRaw = dateSegments[2]; // Could be "YYYY" or "YYYY,"

      const itemDay = itemDayRaw.padStart(2, '0'); // Pad to 'DD' format
      const itemMonth = itemMonthRaw.padStart(2, '0'); // Pad to 'MM' format
      const itemYear = itemYearRaw.replace(',', ''); // Remove potential trailing comma

      let match = true;
      if (filterYear) match = match && itemYear === filterYear; // filterYear is already a string like '2024'
      if (filterMonth) match = match && itemMonth === filterMonth.padStart(2, '0'); // filterMonth is 'M' or 'MM'
      if (filterDay) match = match && itemDay === filterDay.padStart(2, '0'); // filterDay is 'D' or 'DD'
      return match;
    });
  }, [userData.scanHistory, filterDay, filterMonth, filterYear]);

  // Otomatis deduplikasi jika userData.badges memiliki duplikat pada kategori yang sama
  useEffect(() => {
    if (!userData.badges || userData.badges.length <= 1) return;
    const catMap = new Map<string, UserBadge>();
    let hasDupes = false;
    userData.badges.forEach((b: UserBadge) => {
      const existing = catMap.get(b.category);
      if (existing) {
        hasDupes = true;
        if (b.rank < existing.rank || (b.rank === existing.rank && (b.awardedTimestamp || 0) >= (existing.awardedTimestamp || 0))) {
          catMap.set(b.category, b);
        }
      } else {
        catMap.set(b.category, b);
      }
    });

    if (hasDupes) {
      const cleanBadges = Array.from(catMap.values()).sort((a, b) => a.rank - b.rank);
      saveUserData({ ...userData, badges: cleanBadges });
    }
  }, [userData.badges]);

  const uniqueActiveBadgesCount = useMemo(() => {
    const catMap = new Map<string, any>();
    (userData.badges || []).filter(isBadgeActive).forEach(b => {
      const existing = catMap.get(b.category);
      if (!existing || b.rank < existing.rank || (b.rank === existing.rank && (b.awardedTimestamp || 0) >= (existing.awardedTimestamp || 0))) {
        catMap.set(b.category, b);
      }
    });
    return catMap.size;
  }, [userData.badges]);

  // Sinkronisasi riwayat klaim hadiah profil
  const displayClaimHistory = useMemo(() => {
    const rawClaims = [...(userData.claimHistory || [])];
    const categoryLabels: Record<string, string> = {
      scanner: 'Scanner Sampah AI',
      collector: 'Pengumpul Sampah',
      quiz: 'Si Paling Kuis'
    };

    // Pastikan setiap medali leaderboard yang dimiliki user masuk ke riwayat klaim hadiah
    (userData.badges || []).forEach((b: any) => {
      const catLabel = categoryLabels[b.category] || b.category;
      const expectedTitle = `Hadiah Juara #${b.rank} (${catLabel})`;
      const hasClaim = rawClaims.some(c =>
        (c.title && c.title.toLowerCase().includes(catLabel.toLowerCase())) ||
        (c.id && c.id.includes(b.category))
      );

      if (!hasClaim) {
        rawClaims.unshift({
          id: `lb_claim_${b.category}_${b.rank}`,
          title: expectedTitle,
          points: b.pointsReward || (b.rank === 1 ? 1000 : b.rank === 2 ? 500 : 250),
          date: b.awardedAt || new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }),
          status: 'Success' as const,
          userEmail: userData.email,
          userUid: userData.uid
        });
      }
    });

    return rawClaims;
  }, [userData.claimHistory, userData.badges, userData.email, userData.uid]);

  useEffect(() => {
    if (!userData.uid) return;
    const q = query(collection(db, 'transactions'), where('userUid', '==', userData.uid));
    const unsub = onSnapshot(q, (snap) => {
      const txs = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter((tx: any) => tx.type === 'leaderboard_reward' || (tx.photoUrl && typeof tx.photoUrl === 'string' && tx.photoUrl.trim() !== ''));

      // Backfill / sinkronkan hadiah leaderboard dari userData.badges jika belum ada di koleksi transactions
      const existingLbKeys = new Set(
        txs
          .filter((t: any) => t.type === 'leaderboard_reward')
          .map((t: any) => `${t.category}_${t.rank || (t.partnerName?.includes('#1') ? 1 : t.partnerName?.includes('#2') ? 2 : 3)}`)
      );

      const categoryLabels: Record<string, string> = {
        scanner: 'Scanner Sampah AI',
        collector: 'Pengumpul Sampah',
        quiz: 'Si Paling Kuis'
      };

      const syntheticLbTxs: any[] = [];
      const userBadges = userData.badges || [];

      userBadges.forEach((b: any) => {
        const key = `${b.category}_${b.rank}`;
        if (!existingLbKeys.has(key)) {
          existingLbKeys.add(key);
          const rewardTx = {
            id: `lb_tx_${b.id || key}`,
            userUid: userData.uid,
            userEmail: userData.email || '',
            type: 'leaderboard_reward',
            partnerName: `Hadiah Juara #${b.rank} Leaderboard`,
            category: b.category,
            categoryLabel: categoryLabels[b.category] || 'Pemenang Papan Peringkat',
            totalPoints: b.pointsReward || (b.rank === 1 ? 1000 : b.rank === 2 ? 500 : 250),
            points: b.pointsReward || (b.rank === 1 ? 1000 : b.rank === 2 ? 500 : 250),
            totalWeight: 0,
            weight: 0,
            status: 'approved',
            photoUrl: 'leaderboard_reward_badge',
            createdAt: b.awardedTimestamp ? new Date(b.awardedTimestamp).toISOString() : new Date().toISOString()
          };
          syntheticLbTxs.push(rewardTx);
        }
      });

      const allMerged = [...txs, ...syntheticLbTxs];
      setUserTransactions(allMerged.sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
    });
    return () => unsub();
  }, [userData.uid, userData.badges, userData.claimedLeaderboardRewards]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.05 }}
      className={`min-h-screen bg-stone-50 ${isDesktop ? 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-32' : 'p-4 sm:p-6 pb-48'}`}
    >
      {/* 1. Header Profil Lebar & Mewah (Full-Width Top Header) */}
      <UserProfileHeader
        userData={userData}
        onSaveUserData={saveUserData}
        onShowQR={onShowQR}
        onShowPartnerTx={onShowPartnerTx}
        isPartner={isPartner}
        partnerDoc={partnerDoc}
        isDesktop={isDesktop}
      />

      {/* 2. Quick Stat Cards (Responsive Grid: 4 Columns on Desktop, 2x2 Grid on Mobile) */}
      <div className={isDesktop ? "grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8" : "grid grid-cols-2 gap-3 mb-6"}>
        {/* NeuroPoints Saldo */}
        <div className={`bg-white ${isDesktop ? 'p-5' : 'p-3.5 sm:p-4'} rounded-3xl border border-stone-200/80 shadow-xs relative overflow-hidden group hover:border-amber-300 transition-all`}>
          <div className="flex items-center justify-between mb-2 sm:mb-3">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-amber-100/80 text-amber-600 flex items-center justify-center">
              <Coins size={18} />
            </div>
            <button
              onClick={onPointsClick}
              className="text-[9px] sm:text-[10px] font-black text-amber-700 bg-amber-50 hover:bg-amber-100 px-2 py-1 rounded-xl transition-colors cursor-pointer"
            >
              Tukar →
            </button>
          </div>
          <p className="text-[9px] sm:text-[10px] font-black text-stone-400 uppercase tracking-wider truncate">Saldo NeuroPoints</p>
          <h4 className="text-xl sm:text-2xl font-display font-black text-stone-900 mt-0.5 truncate">
            {(userData.points || 0).toLocaleString('id-ID')}
            <span className="text-xs text-amber-600 ml-1 font-bold">NP</span>
          </h4>
        </div>

        {/* Total Aktivitas */}
        <div className={`bg-white ${isDesktop ? 'p-5' : 'p-3.5 sm:p-4'} rounded-3xl border border-stone-200/80 shadow-xs relative overflow-hidden group hover:border-emerald-300 transition-all`}>
          <div className="flex items-center justify-between mb-2 sm:mb-3">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-emerald-100/80 text-emerald-600 flex items-center justify-center">
              <Camera size={18} />
            </div>
            <span className="text-[9px] sm:text-[10px] font-bold text-stone-400">Total</span>
          </div>
          <p className="text-[9px] sm:text-[10px] font-black text-stone-400 uppercase tracking-wider truncate">Total Aktivitas</p>
          <h4 className="text-xl sm:text-2xl font-display font-black text-stone-900 mt-0.5">
            {userData.scans + (userData.depositHistory?.length || 0)}
          </h4>
          <p className="text-[9px] sm:text-[10px] text-stone-400 font-medium mt-1 truncate">
            {userData.scans} scan • {userData.depositHistory?.length || 0} setor
          </p>
        </div>

        {/* Streak Aktivitas */}
        <div className={`bg-white ${isDesktop ? 'p-5' : 'p-3.5 sm:p-4'} rounded-3xl border border-stone-200/80 shadow-xs relative overflow-hidden group hover:border-orange-300 transition-all`}>
          <div className="flex items-center justify-between mb-2 sm:mb-3">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-orange-100/80 text-orange-600 flex items-center justify-center">
              <Flame size={18} className="animate-pulse" />
            </div>
            <span className="text-[9px] sm:text-[10px] font-black text-orange-700 bg-orange-50 px-2 py-0.5 rounded-xl">Aktif</span>
          </div>
          <p className="text-[9px] sm:text-[10px] font-black text-stone-400 uppercase tracking-wider truncate">NeuroStreak</p>
          <h4 className="text-xl sm:text-2xl font-display font-black text-stone-900 mt-0.5">
            {userData.streak || 1}
            <span className="text-xs text-orange-600 ml-1 font-bold">Hari</span>
          </h4>
          <p className="text-[9px] sm:text-[10px] text-stone-400 font-medium mt-1 truncate">
            Konsistensi pilah
          </p>
        </div>

        {/* Medali & Prestasi */}
        <div className={`bg-white ${isDesktop ? 'p-5' : 'p-3.5 sm:p-4'} rounded-3xl border border-stone-200/80 shadow-xs relative overflow-hidden group hover:border-yellow-300 transition-all`}>
          <div className="flex items-center justify-between mb-2 sm:mb-3">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-yellow-100/80 text-yellow-700 flex items-center justify-center">
              <Trophy size={18} />
            </div>
            <button
              onClick={onOpenAchievements}
              className="text-[9px] sm:text-[10px] font-black text-yellow-800 bg-yellow-50 hover:bg-yellow-100 px-2 py-1 rounded-xl transition-colors cursor-pointer"
            >
              Rak →
            </button>
          </div>
          <p className="text-[9px] sm:text-[10px] font-black text-stone-400 uppercase tracking-wider truncate">Medali Kehormatan</p>
          <h4 className="text-xl sm:text-2xl font-display font-black text-stone-900 mt-0.5">
            {uniqueActiveBadgesCount}
            <span className="text-xs text-yellow-700 ml-1 font-bold">Aktif</span>
          </h4>
          <p className="text-[9px] sm:text-[10px] text-stone-400 font-medium mt-1 truncate">
            Masa aktif 1 minggu
          </p>
        </div>
      </div>

      {/* 3. Medali Aktif Profil (Full-Width Showcase) */}
      <ActiveAchievementsCard
        badges={userData.badges || []}
        onOpenAchievements={onOpenAchievements || (() => {})}
        onOpenLeaderboard={onOpenLeaderboard || (() => {})}
        isDesktop={isDesktop}
      />

      {/* 4. Riwayat & Transaksi (Full-Width Modern Card) */}
      <div className="bg-white p-6 sm:p-8 rounded-4xl border border-stone-200/80 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <h3 className="text-xl font-display font-black text-stone-900">Riwayat & Transaksi</h3>
            <p className="text-xs text-stone-500 font-medium mt-0.5">Catatan lengkap aktivitas pemilahan dan mutasi poin kamu</p>
          </div>
        </div>
            {/* Tabs */}
      <div className="flex bg-stone-100 p-1.5 rounded-3xl mb-8 overflow-x-auto hide-scrollbar border border-stone-200">
        <button
          onClick={() => setActiveTab('scan')}
          className={`flex-1 min-w-20 py-3 rounded-[20px] text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'scan' ? 'bg-white text-emerald-600 shadow-sm' : 'text-stone-400'}`}
        >
          Scan
        </button>
        <button
          onClick={() => setActiveTab('deposit')}
          className={`flex-1 min-w-20 py-3 rounded-[20px] text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'deposit' ? 'bg-white text-emerald-600 shadow-sm' : 'text-stone-400'}`}
        >
          Setor
        </button>
        <button
          onClick={() => setActiveTab('claim')}
          className={`flex-1 min-w-20 py-3 rounded-[20px] text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'claim' ? 'bg-white text-emerald-600 shadow-sm' : 'text-stone-400'}`}
        >
          Klaim
        </button>
        <button
          onClick={() => setActiveTab('transactions')}
          className={`flex-1 min-w-20 py-3 rounded-[20px] text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'transactions' ? 'bg-white text-emerald-600 shadow-sm' : 'text-stone-400'}`}
        >
          Transaksi
        </button>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'scan' && (
          <motion.div
            key="scan-tab"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            className="space-y-6"
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <h3 className="font-display font-bold text-stone-800">Riwayat Scan</h3>
                {filteredScanHistory.length > 0 && onClearAllHistory && (
                  <button
                    onClick={onClearAllHistory}
                    className="text-[10px] text-red-500 hover:text-red-700 font-bold bg-red-50 hover:bg-red-100 px-2.5 py-1 rounded-lg border border-red-100 transition-colors"
                    title="Hapus semua riwayat scan"
                  >
                    Hapus Semua
                  </button>
                )}
              </div>
              <div className="flex gap-1.5">
                <input
                  type="number" placeholder="DD" value={filterDay}
                  onChange={(e) => setFilterDay(e.target.value)}
                  className="text-[10px] w-10 py-1.5 bg-white border border-stone-200 rounded-lg text-center focus:ring-1 focus:ring-emerald-500 outline-none text-stone-700"
                />
                <input
                  type="number" placeholder="MM" value={filterMonth}
                  onChange={(e) => setFilterMonth(e.target.value)}
                  className="text-[10px] w-10 py-1.5 bg-white border border-stone-200 rounded-lg text-center focus:ring-1 focus:ring-emerald-500 outline-none text-stone-700"
                />
              </div>
            </div>

            <div className="space-y-4">
              {filteredScanHistory.length === 0 ? (
                <div className="text-center py-16 bg-white rounded-[40px] border border-dashed border-stone-200">
                  <p className="text-stone-400 text-sm italic">Belum ada riwayat scan...</p>
                </div>
              ) : (
                filteredScanHistory.map((item) => {
                  const itemImg = item.image || (item as any).photoUrl || (item as any).imageUrl || (item as any).thumbnail || (item as any).photo;
                  const visual = getScanVisual(item.category, item.name);

                  return (
                    <motion.div
                      key={item.id}
                      layout
                      onClick={() => setPreviewScan(item)}
                      className="bg-white p-4 rounded-4xl border border-stone-100 shadow-sm flex items-center gap-4 group cursor-pointer hover:border-emerald-200 hover:shadow-md transition-all"
                    >
                      <div className="w-14 h-14 rounded-2xl overflow-hidden shrink-0 flex items-center justify-center">
                        {itemImg ? (
                          <img
                            src={itemImg}
                            alt={item.name}
                            className="w-full h-full object-cover rounded-2xl border border-stone-200 group-hover:scale-105 transition-transform duration-300"
                            onError={(e) => {
                              // Sembunyikan elemen img jika URL base64 atau link rusak, beralih ke visual fallback
                              (e.target as HTMLElement).style.display = 'none';
                            }}
                          />
                        ) : (
                          <div className={`w-full h-full rounded-2xl flex flex-col items-center justify-center ${visual.bgColor} shadow-inner`}>
                            {visual.icon}
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="font-bold text-stone-800 text-sm truncate group-hover:text-emerald-700 transition-colors">
                            {item.name}
                          </h4>
                          <span className={`text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${visual.badgeBg}`}>
                            {item.category || visual.label}
                          </span>
                        </div>
                        <p className="text-[10px] text-stone-400 font-medium mt-0.5">{item.date}</p>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteHistory(item.id);
                        }}
                        className="w-9 h-9 rounded-xl bg-red-50 text-red-500 flex items-center justify-center hover:bg-red-100 transition-all shrink-0 active:scale-95"
                        title="Hapus riwayat ini"
                      >
                        <Trash2 size={15} />
                      </button>
                    </motion.div>
                  );
                })
              )}
            </div>
          </motion.div>
        )}

        {activeTab === 'deposit' && (
          <motion.div
            key="deposit-tab"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            <h3 className="font-display font-bold text-stone-800 px-1">Riwayat Setor Sampah</h3>
            <div className="space-y-4">
              {(!userData.depositHistory || userData.depositHistory.length === 0) ? (
                  <div className="text-center py-16 bg-white rounded-[40px] border border-dashed border-stone-200">
                    <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-4 text-emerald-500">
                      <Recycle size={32} />
                    </div>
                    <p className="text-stone-400 text-sm font-medium">Belum ada setoran sampah.</p>
                  </div>
                ) : (
                  userData.depositHistory.map((deposit) => (
                    <div
                      key={deposit.id}
                      className="bg-white p-5 rounded-4xl border border-stone-100 shadow-sm"
                    >
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <p className={`text-[10px] font-black uppercase tracking-widest mb-1 ${deposit.status === 'Pending' ? 'text-amber-600' : deposit.status === 'Approved' ? 'text-emerald-600' : 'text-red-600'}`}>
                            {deposit.status === 'Pending' ? 'Pengajuan Menunggu' : deposit.status === 'Approved' ? 'Setoran Disetujui' : 'Setoran Ditolak'}
                          </p>
                          <h4 className="font-bold text-stone-800 text-sm">{deposit.date}</h4>
                        </div>
                        <div className="text-right">
                          {deposit.status === 'Rejected' ? (
                            <>
                              <p className="text-xs text-stone-400 line-through">
                                +{deposit.totalPoints} NP
                              </p>
                              <p className="text-sm font-display font-bold text-rose-500">
                                +0 NP
                              </p>
                            </>
                          ) : (
                            <p className={`text-sm font-display font-bold ${deposit.status === 'Approved' ? 'text-emerald-600' : 'text-amber-600'}`}>
                              +{deposit.totalPoints} NP
                            </p>
                          )}
                          <p className="text-[9px] text-stone-400 font-bold uppercase">{deposit.totalWeight.toFixed(1)} kg</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 mb-3">
                        {deposit.items.map((item, idx) => (
                          <span key={idx} className="px-3 py-1 bg-stone-50 rounded-full text-[9px] font-bold text-stone-500 border border-stone-100">
                            {item.category}: {item.weight}kg
                          </span>
                        ))}
                      </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        )}

        {activeTab === 'claim' && (
          <motion.div
            key="claim-tab"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            className="space-y-6"
          >
            <h3 className="font-display font-bold text-stone-800 px-1">Riwayat Hadiah</h3>
            <div className="space-y-4">
              {(!displayClaimHistory || displayClaimHistory.length === 0) ? (
                <div className="text-center py-16 bg-white rounded-[40px] border border-dashed border-stone-200">
                  <div className="w-16 h-16 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-4 text-amber-400">
                    <Award size={32} />
                  </div>
                  <p className="text-stone-400 text-sm font-medium">Belum ada hadiah diklaim.</p>
                </div>
              ) : (
                displayClaimHistory.map((claim) => {
                  const isLeaderboardReward = Boolean(
                    claim.title?.toLowerCase().includes('hadiah juara') ||
                    claim.id?.startsWith('lb_claim')
                  );

                  return (
                    <div
                      key={claim.id}
                      className="bg-white p-5 rounded-4xl border border-stone-100 shadow-sm flex items-center gap-4 hover:border-stone-200 transition-all"
                    >
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                        isLeaderboardReward
                          ? 'bg-amber-100/90 text-amber-600 ring-2 ring-amber-300/50'
                          : claim.status === 'Success' ? 'bg-emerald-50 text-emerald-500' :
                            claim.status === 'Rejected' ? 'bg-red-50 text-red-400' :
                            'bg-amber-50 text-amber-500'
                      }`}>
                        {isLeaderboardReward ? (
                          <Trophy size={22} className="text-amber-600" />
                        ) : (
                          <Sparkles size={24} />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="font-bold text-stone-800 text-sm truncate">{claim.title}</h4>
                          {isLeaderboardReward && (
                            <span className="text-[9px] font-black text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full border border-amber-200">
                              Top 3
                            </span>
                          )}
                        </div>
                        <p className="text-[9px] text-stone-500 font-medium mt-0.5">{claim.date}</p>
                      </div>
                      <div className="text-right shrink-0">
                        {isLeaderboardReward ? (
                          <p className="text-sm font-black text-emerald-600">
                            +{claim.points.toLocaleString()} NP
                          </p>
                        ) : (
                          <p className={`text-xs font-bold ${
                            claim.status === 'Success' ? 'text-stone-400 line-through' :
                            claim.status === 'Rejected' ? 'text-red-400 line-through' :
                            'text-amber-600'
                          }`}>
                            {claim.status === 'Pending' ? '-' : ''}{claim.points.toLocaleString()} NP
                          </p>
                        )}
                        <span className={`text-[8px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full mt-1 inline-block ${
                          claim.status === 'Success' ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' :
                          claim.status === 'Rejected' ? 'bg-red-50 text-red-500 border border-red-200' :
                          'bg-amber-50 text-amber-600 border border-amber-200'
                        }`}>
                          {claim.status === 'Success' ? 'Diterima' : claim.status === 'Rejected' ? 'Ditolak' : 'Menunggu'}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        )}

        {activeTab === 'transactions' && (
          <motion.div
            key="transactions-tab"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            className="space-y-6"
          >
            <h3 className="font-display font-bold text-stone-800 px-1">Riwayat Transaksi</h3>
            <div className="space-y-4">
              {userTransactions.length === 0 ? (
                <div className="text-center py-16 bg-white rounded-[40px] border border-dashed border-stone-200">
                  <div className="w-16 h-16 bg-teal-50 rounded-full flex items-center justify-center mx-auto mb-4 text-teal-300">
                    <Activity size={32} />
                  </div>
                  <p className="text-stone-400 text-sm font-medium">Belum ada transaksi.</p>
                </div>
              ) : (
                userTransactions.map((tx: any) => {
                  const isLeaderboardReward = tx.type === 'leaderboard_reward';
                  const isRejected = tx.status === 'rejected';
                  const isApproved = isLeaderboardReward || tx.status === 'approved';
                  const isPending = tx.status === 'pending';

                  return (
                    <div key={tx.id} className="bg-white p-5 rounded-4xl border border-stone-100 shadow-sm flex items-center gap-4 hover:border-stone-200 transition-all">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                        isLeaderboardReward ? 'bg-amber-100/90 text-amber-600 ring-2 ring-amber-300/50' :
                        isApproved ? 'bg-emerald-50 text-emerald-500' :
                        isPending ? 'bg-amber-50 text-amber-500' :
                        isRejected ? 'bg-red-50 text-red-500' :
                        'bg-stone-50 text-stone-400'
                      }`}>
                        {isLeaderboardReward ? (
                          <Trophy size={22} className="text-amber-600" />
                        ) : isApproved ? (
                          <CheckCircle2 size={22} className="text-emerald-500" />
                        ) : isRejected ? (
                          <XCircle size={22} className="text-red-500" />
                        ) : isPending ? (
                          <Clock size={22} className="text-amber-500" />
                        ) : (
                          <Activity size={24} />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="font-bold text-stone-800 text-sm truncate">
                            {tx.partnerName || (isLeaderboardReward ? 'Hadiah Papan Peringkat' : 'Bank Sampah')}
                          </h4>
                          {isLeaderboardReward && (
                            <span className="text-[9px] font-black text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full border border-amber-200">
                              Top 3
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-stone-500 font-medium mt-0.5 capitalize truncate">
                          {isLeaderboardReward
                            ? (tx.categoryLabel || 'Pemenang Papan Peringkat')
                            : `${tx.category || '-'} • ${tx.totalWeight || tx.weight || 0} kg`}
                        </p>
                        <p className="text-[9px] text-stone-400">
                          {tx.createdAt ? new Date(tx.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        {isRejected ? (
                          <>
                            <p className="text-xs font-bold text-stone-400 line-through">
                              +{tx.totalPoints || tx.points || 0} NP
                            </p>
                            <p className="text-[11px] font-black text-rose-500">
                              +0 NP
                            </p>
                          </>
                        ) : isPending ? (
                          <p className="text-xs font-bold text-amber-600">
                            +{tx.totalPoints || tx.points || 0} NP
                          </p>
                        ) : (
                          <p className="text-xs font-bold text-emerald-600">
                            +{tx.totalPoints || tx.points || 0} NP
                          </p>
                        )}
                        <span className={`text-[8px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full mt-1 inline-block ${
                          isApproved ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                          isPending ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                          isRejected ? 'bg-red-50 text-red-600 border border-red-200' :
                          'bg-stone-50 text-stone-500'
                        }`}>
                          {isLeaderboardReward ? 'Diterima' :
                           isApproved ? 'Disetujui' :
                           isRejected ? 'Ditolak' :
                           isPending ? 'Menunggu' :
                           tx.status}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      </div>

      {/* Modal Detail Riwayat Scan */}
      <AnimatePresence>
        {previewScan && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setPreviewScan(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white rounded-[32px] p-6 max-w-sm w-full shadow-2xl space-y-4 border border-stone-100"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100">
                  {previewScan.category || 'Hasil Scan AI'}
                </span>
                <button
                  onClick={() => setPreviewScan(null)}
                  className="w-8 h-8 rounded-full bg-stone-100 text-stone-500 flex items-center justify-center hover:bg-stone-200 transition-colors"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="w-full h-52 rounded-2xl overflow-hidden bg-stone-100 border border-stone-200 flex items-center justify-center relative shadow-inner">
                {previewScan.image || (previewScan as any).photoUrl || (previewScan as any).imageUrl ? (
                  <img src={previewScan.image || (previewScan as any).photoUrl || (previewScan as any).imageUrl} alt={previewScan.name} className="w-full h-full object-cover" />
                ) : (
                  <div className={`w-full h-full flex flex-col items-center justify-center p-5 text-center ${getScanVisual(previewScan.category, previewScan.name).bgColor}`}>
                    <div className="w-14 h-14 rounded-2xl bg-white/90 shadow-sm flex items-center justify-center mb-2">
                      {getScanVisual(previewScan.category, previewScan.name).icon}
                    </div>
                    <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border mb-1.5 ${getScanVisual(previewScan.category, previewScan.name).badgeBg}`}>
                      Kategori: {previewScan.category || getScanVisual(previewScan.category, previewScan.name).label}
                    </span>
                    <p className="text-xs text-stone-700 font-bold">Hasil Pemindaian AI Terverifikasi</p>
                    <p className="text-[10px] text-stone-400 max-w-xs leading-relaxed mt-0.5">
                      Data pemilahan dan kalkulasi dampak lingkungan tersimpan aman di akun Anda.
                    </p>
                  </div>
                )}
              </div>

              <div>
                <h3 className="font-display font-black text-lg text-stone-800 leading-snug">{previewScan.name}</h3>
                <p className="text-xs text-stone-400 mt-1">{previewScan.date}</p>
              </div>

              {previewScan.impact && (
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-stone-100 text-center">
                  <div className="bg-emerald-50/70 p-2.5 rounded-2xl border border-emerald-100/50">
                    <p className="text-[9px] text-stone-400 font-bold uppercase tracking-wider">CO2 Hemat</p>
                    <p className="text-xs font-black text-emerald-700 mt-0.5">{previewScan.impact.co2} kg</p>
                  </div>
                  <div className="bg-blue-50/70 p-2.5 rounded-2xl border border-blue-100/50">
                    <p className="text-[9px] text-stone-400 font-bold uppercase tracking-wider">Air Hemat</p>
                    <p className="text-xs font-black text-blue-700 mt-0.5">{previewScan.impact.water} L</p>
                  </div>
                  <div className="bg-amber-50/70 p-2.5 rounded-2xl border border-amber-100/50">
                    <p className="text-[9px] text-stone-400 font-bold uppercase tracking-wider">Energi</p>
                    <p className="text-xs font-black text-amber-700 mt-0.5">{previewScan.impact.energy} kWh</p>
                  </div>
                </div>
              )}

              <button
                onClick={() => setPreviewScan(null)}
                className="w-full py-3 bg-stone-900 text-white text-xs font-black uppercase tracking-wider rounded-2xl hover:bg-stone-800 transition-colors shadow-lg shadow-stone-900/10"
              >
                Tutup
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

type NavTab = {
  id: AppState | 'scan';
  icon: React.ComponentType<{ size?: number; className?: string }>;
  label: string;
  isSpecial?: boolean;
};

const BottomNav = ({ active, onChange, onScan }: { active: AppState, onChange: (state: AppState) => void, onScan: () => void }) => {
  const tabs: NavTab[] = [
    { id: 'main', icon: Leaf, label: 'Home' },
    { id: 'map', icon: MapPin, label: 'Lokasi' },
    { id: 'scan', icon: Camera, label: 'Pindai', isSpecial: true },
    { id: 'daily_missions', icon: Award, label: 'Misi' },
    { id: 'user_dashboard', icon: User, label: 'Profil' },
  ];

  return (
    <div className="fixed bottom-5 left-0 right-0 max-w-md mx-auto px-4 pointer-events-none z-80">
      <div className="w-full h-20 bg-stone-900/95 backdrop-blur-2xl rounded-4xl border border-white/10 shadow-2xl pointer-events-auto flex items-center justify-between px-2">
        {tabs.map((tab) => {
          const isActive = active === tab.id;
          if (tab.isSpecial) {
            return (
              <button
                key={tab.id}
                onClick={onScan}
                className="relative -top-8 flex flex-col items-center cursor-pointer"
              >
                <div className="w-15 h-15 bg-emerald-500 text-white rounded-full flex items-center justify-center shadow-xl shadow-emerald-500/40 border-4 border-stone-900 active:scale-90 transition-transform">
                  <Camera size={26} />
                </div>
                <span className="text-[9px] font-black uppercase tracking-widest text-emerald-400 mt-1">Pindai</span>
              </button>
            );
          }
          return (
            <button
              key={tab.id}
              onClick={() => onChange(tab.id as AppState)}
              className={`flex flex-col items-center justify-center gap-1.5 transition-all duration-300 flex-1 cursor-pointer ${isActive ? 'text-emerald-400' : 'text-stone-500 hover:text-stone-300'
                }`}
            >
              <motion.div
                animate={isActive ? { y: -2, scale: 1.1 } : { y: 0, scale: 1 }}
              >
                <tab.icon size={20} />
              </motion.div>
              <span className={`text-[9px] font-black uppercase tracking-widest ${isActive ? 'opacity-100' : 'opacity-40'}`}>
                {tab.label}
              </span>
              {isActive && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute -bottom-1 w-1 h-1 bg-emerald-400 rounded-full"
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

// --- Components ---

const Mascot = ({ streak, name, onRename }: { streak: number, name?: string, onRename: () => void }) => {
  const getStage = () => {
    if (streak >= 60) return {
      icon: <Sparkles size={44} className="text-white" />,
      aura: true, face: "🌌", label: "Galactic Guardian",
      bgColor: "from-violet-600 via-purple-500 to-indigo-600",
      borderColor: "border-violet-300"
    };
    if (streak >= 30) return {
      icon: <Sparkles size={44} className="text-white" />,
      aura: true, face: "👑", label: "Supreme Phoenix",
      bgColor: "from-amber-400 via-orange-500 to-red-600",
      borderColor: "border-amber-300"
    };
    if (streak >= 21) return {
      icon: <Flame size={40} className="text-white" />,
      aura: true, face: "🔥", label: "Inferno Master",
      bgColor: "from-red-500 via-orange-500 to-yellow-400",
      borderColor: "border-orange-300"
    };
    if (streak >= 14) return {
      icon: <Flame size={40} className="text-white" />,
      aura: true, face: "🔥", label: "Flame Knight",
      bgColor: "from-orange-500 to-red-500",
      borderColor: "border-orange-200"
    };
    if (streak >= 7) return {
      icon: <Zap size={36} className="text-white" />,
      aura: false, face: "⚡", label: "Thunder Spark",
      bgColor: "from-yellow-400 to-orange-500",
      borderColor: "border-yellow-200"
    };
    if (streak >= 3) return {
      icon: <Zap size={36} className="text-white" />,
      aura: false, face: "✨", label: "Bright Spark",
      bgColor: "from-orange-400 to-orange-600",
      borderColor: "border-orange-100"
    };
    return {
      icon: <Sprout size={32} className="text-white" />,
      aura: false, face: "🌱", label: "Little Ember",
      bgColor: "from-orange-300 to-orange-500",
      borderColor: "border-stone-200"
    };
  };

  const stage = getStage();

  return (
    <div className="flex flex-col items-center gap-4 group">
      <div className="relative cursor-pointer" onClick={onRename}>
        <AnimatePresence>
          {stage.aura && (
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{
                scale: [1, 1.5, 1],
                rotate: [0, 90, 180, 270, 360],
                opacity: [0.1, 0.3, 0.1]
              }}
              transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
              className={`absolute -inset-8 bg-linear-to-tr ${stage.bgColor} rounded-full blur-3xl`}
            />
          )}
        </AnimatePresence>

        <motion.div
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          className="relative z-10"
        >
          <div className={`w-20 h-20 rounded-4xl bg-linear-to-br ${stage.bgColor} shadow-2xl flex items-center justify-center border-4 ${stage.borderColor} overflow-hidden`}>
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              {stage.icon}
            </motion.div>
            <div className="absolute inset-0 flex items-center justify-center text-xl pt-1 pointer-events-none opacity-30">
              {stage.face}
            </div>
          </div>
        </motion.div>

        <motion.div
          whileHover={{ scale: 1.1, y: -2 }}
          className="absolute -bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap bg-stone-900 border-2 border-white px-4 py-1.5 rounded-full shadow-xl z-20 flex items-center gap-2"
        >
          <span className="text-[10px] font-black text-white tracking-widest uppercase">{name || "NeuroFlame"}</span>
          <div className="w-3 h-3 bg-emerald-500 rounded-full flex items-center justify-center">
            <Plus size={8} className="text-white" />
          </div>
        </motion.div>
      </div>

      <div className="text-center pt-2">
        <p className="text-[10px] font-black text-stone-400 uppercase tracking-[0.2em] leading-none mb-1">
          {stage.label}
        </p>
        <div className="flex items-center gap-1.5 justify-center bg-white px-3 py-1 rounded-full shadow-sm border border-stone-100">
          <motion.div
            animate={{ scale: streak >= 7 ? [1, 1.3, 1] : 1 }}
            transition={{ duration: 1, repeat: Infinity }}
          >
            <Zap size={12} className={streak >= 14 ? 'text-red-500 fill-red-500' : streak >= 7 ? 'text-orange-500 fill-orange-500' : 'text-amber-400 fill-amber-400'} />
          </motion.div>
          <span className="text-[9px] font-black text-orange-600 uppercase italic tracking-tighter">
            {streak} Day Streak
          </span>
        </div>
      </div>
    </div>
  );
};

const LevelTimeline = ({ currentScans, currentDeposits, totalDepositKg }: {
  currentScans: number;
  currentDeposits: number;
  totalDepositKg: number;
}) => {
  // Skor gabungan: scan + (deposit × 3) + (kg × 0.5)
  const score = currentScans + (currentDeposits * 3) + Math.floor(totalDepositKg * 0.5);

  const milestones = [
    { score: 0,    label: "Pemula",        icon: "🌱", color: "stone" },
    { score: 10,   label: "Penjelajah",    icon: "🌿", color: "emerald" },
    { score: 25,   label: "Pecinta Hijau", icon: "♻️", color: "green" },
    { score: 50,   label: "Pemilah Aktif", icon: "📦", color: "blue" },
    { score: 100,  label: "Penjaga Alam",  icon: "🌳", color: "teal" },
    { score: 200,  label: "Pahlawan Bumi", icon: "🌍", color: "cyan" },
    { score: 350,  label: "Eco Warrior",   icon: "🛡️", color: "indigo" },
    { score: 500,  label: "Green Master",  icon: "🏆", color: "violet" },
    { score: 750,  label: "Eco Legend",    icon: "👑", color: "purple" },
    { score: 1000, label: "NeuroHero",     icon: "🌟", color: "amber" },
  ];

  const currentMilestone = milestones.filter(m => score >= m.score).pop();
  const nextMilestone = milestones.find(m => score < m.score);
  const progress = nextMilestone
    ? ((score - (currentMilestone?.score || 0)) / (nextMilestone.score - (currentMilestone?.score || 0))) * 100
    : 100;

  return (
    <div className="bg-white rounded-4xl p-6 shadow-sm border border-stone-100 mb-8 overflow-hidden">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-blue-50 rounded-xl text-blue-600">
            <Award size={18} />
          </div>
          <h3 className="text-lg font-display font-bold text-stone-800">Linimasa Level</h3>
        </div>
        <div className="px-3 py-1 bg-emerald-100 rounded-full text-[10px] font-bold text-emerald-700">
          Skor: {score} pts
        </div>
      </div>

      {/* Current level & progress */}
      <div className="mb-5 p-4 bg-stone-50 rounded-3xl border border-stone-100">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{currentMilestone?.icon}</span>
            <div>
              <p className="font-black text-stone-800 text-sm">{currentMilestone?.label}</p>
              <p className="text-[10px] text-stone-400 font-bold uppercase tracking-widest">Level Saat Ini</p>
            </div>
          </div>
          {nextMilestone && (
            <div className="text-right">
              <p className="text-[10px] text-stone-400 font-bold">Menuju {nextMilestone.label}</p>
              <p className="text-xs font-black text-emerald-600">{nextMilestone.score - score} pts lagi</p>
            </div>
          )}
        </div>
        {nextMilestone && (
          <div className="h-2 bg-stone-200 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 1 }}
              className="h-full bg-emerald-500 rounded-full"
            />
          </div>
        )}
        <div className="flex justify-between mt-1">
          <p className="text-[9px] text-stone-400">Scan: {currentScans} · Setor: {currentDeposits}x · {totalDepositKg.toFixed(1)}kg</p>
          <p className="text-[9px] text-stone-400">{Math.round(progress)}%</p>
        </div>
      </div>

      {/* Milestone scroll */}
      <div className="relative overflow-x-auto pb-4 hide-scrollbar">
        <div className="flex gap-6 px-2 items-end min-w-max py-2">
          {milestones.map((m, idx) => {
            const isReached = score >= m.score;
            const isCurrent = m === currentMilestone;
            return (
              <div key={m.score} className="shrink-0 flex flex-col items-center gap-2 relative">
                {idx > 0 && (
                  <div className={`absolute right-full top-5 w-6 h-1 ${isReached ? 'bg-emerald-400' : 'bg-stone-100'}`} />
                )}
                <motion.div
                  animate={isCurrent ? { scale: [1, 1.1, 1] } : {}}
                  transition={{ duration: 2, repeat: Infinity }}
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl transition-all duration-500 ${
                    isCurrent ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-200 ring-2 ring-emerald-300 ring-offset-2' :
                    isReached ? 'bg-emerald-100 text-white shadow-sm' :
                    'bg-stone-50 text-stone-300'
                  }`}>
                  {isReached ? m.icon : '?'}
                </motion.div>
                <div className="text-center">
                  <p className={`text-[9px] font-bold uppercase tracking-widest ${
                    isCurrent ? 'text-emerald-600' : isReached ? 'text-stone-600' : 'text-stone-300'
                  }`}>{m.label}</p>
                  <p className="text-[8px] text-stone-400">{m.score} pts</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const generateInstitutionCode = (): string => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

const InstitutionSetupScreen = ({ onComplete, onSkip }: { onComplete: (institutionId: string) => void, onSkip: () => void }) => {
  const [mode, setMode] = useState<'select' | 'create' | 'join'>('select');
  const [institutionName, setInstitutionName] = useState('');
  const [institutionCode, setInstitutionCode] = useState('');
  const [institutions, setInstitutions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const handleCreateInstitution = async () => {
    if (!institutionName.trim()) {
      alert('Nama institusi harus diisi!');
      return;
    }

    setLoading(true);
    try {
      const code = generateInstitutionCode();
      const instRef = await addDoc(collection(db, 'institutions'), {
        name: institutionName.trim(),
        code: code,
        createdAt: new Date().toISOString(),
        createdBy: auth.currentUser?.uid || ''
      });

      await updateDoc(doc(db, 'users', auth.currentUser?.uid || ''), {
        institutionId: instRef.id,
        role: 'user'
      });

      onComplete(instRef.id);
    } catch (e) {
      console.error('Gagal membuat institusi:', e);
      alert('Gagal membuat institusi. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinInstitution = async () => {
    if (!institutionCode.trim()) {
      alert('Kode institusi harus diisi!');
      return;
    }

    setLoading(true);
    try {
      const instRef = collection(db, 'institutions');
      const q = query(instRef, where('code', '==', institutionCode.trim().toUpperCase()));
      const snap = await getDocs(q);

      if (snap.empty) {
        alert('Kode institusi tidak ditemukan!');
        setLoading(false);
        return;
      }

      const instDoc = snap.docs[0];
      await updateDoc(doc(db, 'users', auth.currentUser?.uid || ''), {
        institutionId: instDoc.id,
        role: 'user'
      });

      onComplete(instDoc.id);
    } catch (e) {
      console.error('Gagal bergabung dengan institusi:', e);
      alert('Gagal bergabung dengan institusi. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  if (mode === 'select') {
    return (
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="min-h-screen bg-stone-900 text-white flex flex-col items-center justify-center p-6"
      >
        <div className="w-full max-w-sm">
          <div className="w-20 h-20 bg-blue-600 rounded-3xl flex items-center justify-center shadow-2xl mb-6 mx-auto">
            <Building2 size={40} className="text-white" />
          </div>
          <h1 className="text-3xl font-display font-black text-center mb-3">Pilih Institusi</h1>
          <p className="text-stone-400 text-center text-sm mb-8">
            Bergabung dengan institusi untuk mendapatkan fitur lengkap NeuroCycle
          </p>

          <div className="space-y-3">
            <button
              onClick={() => setMode('create')}
              className="w-full bg-blue-600 text-white font-bold py-4 rounded-2xl hover:bg-blue-700 shadow-lg active:scale-95 transition-all"
            >
              Buat Institusi Baru
            </button>
            <button
              onClick={() => setMode('join')}
              className="w-full bg-stone-800 text-white font-bold py-4 rounded-2xl hover:bg-stone-700 border border-stone-700 active:scale-95 transition-all"
            >
              Bergabung dengan Kode
            </button>
            <button
              onClick={onSkip}
              className="w-full text-stone-500 text-sm font-medium py-3 hover:text-stone-300 transition-colors"
            >
              Lewati untuk saat ini
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  if (mode === 'create') {
    return (
      <motion.div
        initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
        className="min-h-screen bg-stone-900 text-white flex flex-col items-center justify-center p-6"
      >
        <div className="w-full max-w-sm">
          <button onClick={() => setMode('select')} className="mb-6 text-stone-400 hover:text-white flex items-center gap-2">
            <ArrowLeft size={20} />
            <span className="text-sm font-medium">Kembali</span>
          </button>
          <h2 className="text-2xl font-display font-black mb-2">Buat Institusi Baru</h2>
          <p className="text-stone-400 text-sm mb-6">
            Buat institusi untuk mengelola partner dan transaksi
          </p>

          <div className="space-y-4">
            <input
              type="text"
              placeholder="Nama Institusi"
              value={institutionName}
              onChange={(e) => setInstitutionName(e.target.value)}
              className="w-full bg-stone-800 text-white px-5 py-4 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 border border-stone-700"
            />
            <button
              onClick={handleCreateInstitution}
              disabled={loading}
              className="w-full bg-blue-600 text-white font-bold py-4 rounded-2xl hover:bg-blue-700 shadow-lg active:scale-95 transition-all disabled:opacity-50"
            >
              {loading ? 'Membuat...' : 'Buat Institusi'}
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
      className="min-h-screen bg-stone-900 text-white flex flex-col items-center justify-center p-6"
    >
      <div className="w-full max-w-sm">
        <button onClick={() => setMode('select')} className="mb-6 text-stone-400 hover:text-white flex items-center gap-2">
          <ArrowLeft size={20} />
          <span className="text-sm font-medium">Kembali</span>
        </button>
        <h2 className="text-2xl font-display font-black mb-2">Bergabung dengan Institusi</h2>
        <p className="text-stone-400 text-sm mb-6">
          Masukkan kode institusi yang diberikan oleh admin
        </p>

        <div className="space-y-4">
          <input
            type="text"
            placeholder="Kode Institusi"
            value={institutionCode}
            onChange={(e) => setInstitutionCode(e.target.value.toUpperCase())}
            className="w-full bg-stone-800 text-white px-5 py-4 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 border border-stone-700 uppercase tracking-widest text-center text-lg font-mono"
          />
          <button
            onClick={handleJoinInstitution}
            disabled={loading}
            className="w-full bg-blue-600 text-white font-bold py-4 rounded-2xl hover:bg-blue-700 shadow-lg active:scale-95 transition-all disabled:opacity-50"
          >
            {loading ? 'Menggabungkan...' : 'Gabung'}
          </button>
        </div>
      </div>
    </motion.div>
  );
};

const WelcomeScreen = ({ onStart }: { onStart: () => void }) => {
  const [slide, setSlide] = useState(0);

  const slides = [
    {
      icon: <Leaf size={100} />,
      title: "Selamat Datang di NeuroCycle",
      desc: "Langkah kecilmu hari ini adalah nafas baru bagi Bumi kita di masa depan.",
      color: "bg-emerald-600"
    },
    {
      icon: <Camera size={100} />,
      title: "AI Pemindai Cerdas",
      desc: "Cukup ambil foto, dan biarkan AI kami mengidentifikasi jenis serta komposisi sampahmu secara akurat.",
      color: "bg-blue-600"
    },
    {
      icon: <Award size={100} />,
      title: "Kumpulkan NeuroPoints",
      desc: "Dapatkan poin setiap kali kamu memilah sampah dengan benar dan tukarkan dengan hadiah menarik.",
      color: "bg-amber-600"
    }
  ];

  return (
    <motion.div
      key={slide}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className={`fixed inset-0 ${slides[slide].color} flex flex-col items-center justify-center text-white px-8 text-center z-50 transition-colors duration-700`}
    >
      <motion.div
        initial={{ scale: 0.5, opacity: 0, rotate: -20 }}
        animate={{ scale: 1, opacity: 1, rotate: 0 }}
        transition={{ type: "spring", damping: 12 }}
        className="mb-12 p-8 bg-white/10 rounded-[40px] backdrop-blur-xl border border-white/20 shadow-2xl"
      >
        {slides[slide].icon}
      </motion.div>

      <motion.h2
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="text-4xl font-display font-bold mb-4 tracking-tight leading-tight"
      >
        {slides[slide].title}
      </motion.h2>

      <motion.p
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="text-white/80 text-lg mb-16 max-w-xs leading-relaxed"
      >
        {slides[slide].desc}
      </motion.p>

      <div className="flex gap-2 mb-12">
        {slides.map((_, i) => (
          <div key={i} className={`h-1.5 rounded-full transition-all duration-300 ${i === slide ? 'w-8 bg-white' : 'w-2 bg-white/30'}`} />
        ))}
      </div>

      <div className="flex gap-4 w-full max-w-xs">
        {slide < slides.length - 1 ? (
          <button
            onClick={() => setSlide(slide + 1)}
            className="flex-1 py-4 bg-white text-stone-900 rounded-2xl font-bold text-lg shadow-xl"
          >
            Lanjut
          </button>
        ) : (
          <button
            onClick={onStart}
            className="flex-1 py-4 bg-white text-emerald-700 rounded-2xl font-bold text-lg shadow-xl shadow-black/10"
          >
            Mulai Sekarang
          </button>
        )}
      </div>
    </motion.div>
  );
};

// --- UserQR with Partner Selection ---
const UserQRWithPartner = ({
  uid, qrToken, selectedPartner, onClose
}: {
  uid?: string;
  qrToken?: string;
  selectedPartner?: any;
  onClose: () => void;
}) => {
  const qrPayload = qrToken ? `user:${qrToken}` : 'no-token';
  const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=${encodeURIComponent(qrPayload)}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}
      className="fixed inset-0 bg-stone-900/70 backdrop-blur-md flex items-center justify-center z-60 p-6"
    >
      <div className="bg-white rounded-[40px] p-8 w-full max-w-sm shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-linear-to-r from-emerald-500 to-teal-400" />

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest">Setor ke Bank Sampah</p>
            <h3 className="font-display font-bold text-xl text-stone-900">
              {selectedPartner ? selectedPartner.name : 'QR Pengguna'}
            </h3>
          </div>
          <button onClick={onClose} className="p-2 bg-stone-100 rounded-xl text-stone-500 hover:bg-stone-200">
            <X size={18} />
          </button>
        </div>

        {/* Partner Info */}
        {selectedPartner && (
          <div className="bg-emerald-50 rounded-2xl p-4 border border-emerald-100 mb-5 space-y-1">
            <div className="flex items-center gap-2 text-stone-600 text-xs font-medium">
              <MapPin size={13} className="text-emerald-600 shrink-0" />
              {selectedPartner.address || 'Alamat belum tersedia'}
            </div>
            <div className="flex items-center gap-2 text-stone-600 text-xs font-medium">
              <span className="text-emerald-600 shrink-0">📞</span>
              {selectedPartner.phone || 'Telp belum tersedia'}
            </div>
          </div>
        )}

        {/* QR Code */}
        <div className="flex flex-col items-center mb-5">
          <div className="bg-white p-3 rounded-3xl border-2 border-stone-100 shadow-sm mb-3">
            <img src={qrSrc} alt="QR" className="w-48 h-48" />
          </div>
        </div>

        {/* Instruction */}
        <div className="bg-amber-50 rounded-2xl p-4 border border-amber-100 mb-5">
          <p className="text-xs font-bold text-amber-700 text-center leading-relaxed">
            Tunjukkan QR ini ke petugas Bank Sampah saat Anda datang menyetorkan sampah.
            Petugas akan memindai QR Anda dan mencatat setoran.
          </p>
        </div>

        {/* Waiting indicator */}
        <div className="flex items-center justify-center gap-2 text-stone-400">
          <motion.div animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 1.5, repeat: Infinity }}>
            <Clock size={14} />
          </motion.div>
          <p className="text-[10px] font-black uppercase tracking-widest">Menunggu pemindaian...</p>
        </div>

        <button onClick={onClose}
          className="w-full mt-4 py-3.5 bg-stone-100 text-stone-600 rounded-2xl font-bold text-sm hover:bg-stone-200 transition-all active:scale-95">
          Tutup
        </button>
      </div>
    </motion.div>
  );
};

// --- Waste Bank Data & Components ---

interface WasteCategory {
  id: string;
  name: string;
  pointsPerKg: number;
  image: string;
}

const WASTE_CATEGORIES: WasteCategory[] = [
  { id: 'plastik', name: 'Plastik', pointsPerKg: 1000, image: '/images/categories/plastik.jpg' },
  { id: 'kertas', name: 'Kertas', pointsPerKg: 800, image: '/images/categories/kertas.jpg' },
  { id: 'logam', name: 'Logam', pointsPerKg: 1500, image: '/images/categories/logam.jpg' },
  { id: 'kaca', name: 'Kaca', pointsPerKg: 1200, image: '/images/categories/kaca.jpg' },
  { id: 'kardus', name: 'Kardus', pointsPerKg: 900, image: '/images/categories/kardus.jpg' },
  { id: 'residu', name: 'Residu', pointsPerKg: 500, image: '/images/categories/residu.jpg' },
];


const WasteBankList = ({
  onNext,
  onBack,
  selectedItems,
  onToggleItem,
  onUpdateWeight
}: {
  onNext: () => void;
  onBack: () => void;
  selectedItems: Record<string, number>;
  onToggleItem: (id: string) => void;
  onUpdateWeight: (id: string, weight: number) => void;
}) => {
  return (
    <div className="flex flex-col min-h-screen bg-stone-50 text-stone-900 p-6">
      <header className="flex items-center gap-4 mb-8">
        <button onClick={onBack} className="p-3 bg-white rounded-2xl text-stone-400 shadow-sm border border-stone-100">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-2xl font-bold font-display text-emerald-900">Bank Sampah</h1>
      </header>

      <div className="flex-1 space-y-4 mb-24 overflow-y-auto">
        <div className="mb-6">
          <p className="text-stone-500 font-medium">Pilih jenis sampah yang ingin Anda setor:</p>
          <p className="text-xs text-stone-400 mt-2">Ketuk ikon centang untuk memilih sampah. Tombol 'Lanjutkan' akan aktif setelah setidaknya satu item dipilih.</p>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {WASTE_CATEGORIES.map((category) => {
            const isSelected = selectedItems[category.id] !== undefined;
            return (
              <motion.div
                key={category.id}
                whileTap={{ scale: 0.98 }}
                className={`relative p-5 rounded-4xl border-2 transition-all ${isSelected ? 'bg-emerald-50 border-emerald-500 shadow-md' : 'bg-white border-stone-100 shadow-sm'
                  }`}
              >
                <div className="flex items-center gap-5">
                  <div className="w-20 h-20 rounded-3xl overflow-hidden bg-stone-100 border border-stone-100">
                    <img
                      src={category.image}
                      alt={category.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${category.name}&background=random`;
                      }}
                    />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-stone-800">{category.name}</h3>
                    <p className="text-sm text-stone-400 font-bold uppercase tracking-widest">{category.pointsPerKg} Poin/kg</p>
                  </div>
                  <button
                    onClick={() => onToggleItem(category.id)}
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${isSelected ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-200' : 'bg-stone-50 text-stone-300'}`}
                  >
                    <Check size={20} />
                  </button>
                </div>

                {isSelected && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    className="mt-5 pt-5 border-t border-emerald-100"
                  >
                    <div className="flex items-center justify-between bg-white rounded-2xl p-4 border border-emerald-100">
                      <span className="text-sm font-bold text-stone-500 uppercase tracking-widest">Berat (kg):</span>
                      <div className="flex items-center gap-5">
                        <button
                          onClick={() => onUpdateWeight(category.id, Math.max(0.1, (selectedItems[category.id] || 0) - 0.5))}
                          className="w-10 h-10 rounded-xl bg-stone-50 flex items-center justify-center text-stone-600 hover:bg-emerald-100 hover:text-emerald-600 transition-colors"
                        >
                          <Minus size={18} />
                        </button>
                        <span className="text-xl font-display font-bold w-12 text-center text-emerald-700">
                          {(selectedItems[category.id] || 0).toFixed(1)}
                        </span>
                        <button
                          onClick={() => onUpdateWeight(category.id, (selectedItems[category.id] || 0) + 0.5)}
                          className="w-10 h-10 rounded-xl bg-stone-50 flex items-center justify-center text-stone-600 hover:bg-emerald-100 hover:text-emerald-600 transition-colors"
                        >
                          <Plus size={18} />
                        </button>
                      </div>
                    </div>
                    <div className="mt-4 text-right">
                      <span className="text-emerald-600 font-display font-bold text-lg">
                        Est. {((selectedItems[category.id] || 0) * category.pointsPerKg).toLocaleString()} Poin
                      </span>
                    </div>
          </motion.div>
        )}
               </motion.div>
            );
          })}
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 p-6 bg-white/80 backdrop-blur-md border-t border-stone-100 flex gap-4 z-50 max-w-md mx-auto">
        <button
          onClick={onBack}
          className="flex-1 py-4 px-6 rounded-2xl bg-stone-100 text-stone-600 font-bold hover:bg-stone-200 transition-colors"
        >
          Batal
        </button>
        <button
          onClick={onNext}
          disabled={Object.keys(selectedItems).length === 0}
          className="flex-2 py-4 px-6 rounded-2xl bg-emerald-600 text-white font-bold disabled:opacity-30 disabled:cursor-not-allowed hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200"
        >
          Lanjutkan
        </button>
      </div>
    </div>
  );
};

const WasteBankCalculate = ({
  selectedItems,
  onNext,
  onCancel
}: {
  selectedItems: Record<string, number>;
  onNext: () => void;
  onCancel: () => void;
}) => {
  const totalPoints = WASTE_CATEGORIES.reduce((acc, cat) => {
    const weight = selectedItems[cat.id] || 0;
    return acc + (weight * cat.pointsPerKg);
  }, 0);

  const totalWeight = Object.values(selectedItems).reduce((a, b) => a + b, 0);

  return (
    <div className="flex flex-col min-h-screen bg-stone-50 text-stone-900 p-6">
      <header className="mb-10 text-center">
        <h1 className="text-3xl font-display font-bold text-emerald-900 mb-2">Ringkasan Setoran</h1>
        <p className="text-stone-400 font-medium">Estimasi poin yang akan didapatkan</p>
      </header>

      <div className="flex-1 space-y-8 max-w-md mx-auto w-full">
        <div className="bg-emerald-600 rounded-[40px] p-8 text-center text-white shadow-xl shadow-emerald-200 relative overflow-hidden">
          <div className="absolute -top-10 -right-10 w-32 h-32 bg-white/10 rounded-full blur-2xl" />
          <p className="text-emerald-100 text-xs uppercase tracking-widest font-bold mb-3 opacity-80">Total Estimasi NeuroPoints</p>
          <div className="flex items-center justify-center gap-4">
            <Award className="text-white" size={40} />
            <span className="text-6xl font-display font-bold">{totalPoints.toLocaleString()}</span>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-sm font-black text-stone-400 uppercase tracking-widest px-2">Rincian Per Kategori</h3>
          <div className="space-y-3">
            {WASTE_CATEGORIES.filter(cat => selectedItems[cat.id]).map(cat => (
              <div key={cat.id} className="bg-white border border-stone-100 rounded-[28px] p-4 flex justify-between items-center shadow-sm">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-stone-50 overflow-hidden border border-stone-100">
                    <img src={cat.image} alt={cat.name} className="w-full h-full object-cover" />
                  </div>
                  <div>
                    <p className="font-bold text-stone-800">{cat.name}</p>
                    <p className="text-[10px] text-stone-400 font-bold uppercase tracking-widest">{selectedItems[cat.id]} kg × {cat.pointsPerKg}</p>
                  </div>
                </div>
                <div className="text-right pr-2">
                  <p className="font-display font-bold text-emerald-600 text-lg">{(selectedItems[cat.id] * cat.pointsPerKg).toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-6 border-t border-stone-200 flex justify-between items-center px-4">
            <span className="text-stone-400 font-bold uppercase tracking-widest text-[10px]">Total Berat</span>
            <span className="text-2xl font-display font-bold text-stone-800">{totalWeight.toFixed(1)} kg</span>
          </div>
        </div>

        <div className="bg-white rounded-4xl p-6 border border-stone-100 shadow-sm flex gap-5 items-center">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-500">
            <MapPin size={24} />
          </div>
          <div>
            <p className="font-bold text-stone-800">Unit 01 (Pusat)</p>
            <p className="text-xs text-stone-400 font-medium">Bank Sampah Neuro - Lokasi Terdekat</p>
          </div>
        </div>
      </div>

      <div className="mt-12 space-y-4 max-w-md mx-auto w-full">
        <button
          onClick={onNext}
          className="w-full py-5 rounded-[28px] bg-emerald-600 text-white font-bold text-lg hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-200"
        >
          Lanjutkan ke Navigasi
        </button>
        <button
          onClick={onCancel}
          className="w-full py-4 rounded-3xl bg-stone-100 text-stone-500 font-bold hover:bg-stone-200 transition-all"
        >
          Ubah Pilihan
        </button>
      </div>
    </div>
  );
};

const WasteBankVerify = ({
  onSuccess,
  onCancel,
  qrToken,
  selectedItems,
  userUid,
  userData
}: {
  onSuccess: (image: string, location: string) => void;
  onCancel: () => void;
  qrToken?: string;
  selectedItems?: Record<string, number>;
  userUid?: string;
  userData?: any;
}) => {
  const [isUploading, setIsUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [location, setLocation] = useState('');
  const [partnerList, setPartnerList] = useState<any[]>([]);
  const [selectedPartnerId, setSelectedPartnerId] = useState('manual');
  const [showQr, setShowQr] = useState(false);

  useEffect(() => {
    const loadPartners = async () => {
      try {
        const q = query(collection(db, 'partners'), where('status', '==', 'approved'));
        const snap = await getDocs(q);
        setPartnerList(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      } catch (err) {
        console.error(err);
      }
    };
    loadPartners();
  }, []);

  const selectedPartner = partnerList.find(p => p.id === selectedPartnerId);

  const compressForFirestore = (base64: string): Promise<string> =>
    new Promise((resolve) => {
      const img = new Image();
      img.src = base64;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX = 400;
        const ratio = Math.min(MAX / img.width, MAX / img.height, 1);
        canvas.width = img.width * ratio;
        canvas.height = img.height * ratio;
        canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.5));
      };
      img.onerror = () => resolve(base64);
    });

  const [txCreated, setTxCreated] = useState(false);

  const handleSubmit = async () => {
    // Jika pilih partner terdaftar → langsung tampilkan QR untuk discan petugas bank sampah
    if (selectedPartnerId !== 'manual') {
      setShowQr(true);
      return;
    }
    // Jika manual → flow lama ke admin review
    if (!preview || !location.trim()) {
      alert('Harap lengkapi foto bukti dan lokasi TPA/TPU!');
      return;
    }
    if (isUploading) return;
    setIsUploading(true);
    try {
      const compressed = await compressForFirestore(preview);
      onSuccess(compressed, location.trim());
    } catch {
      onSuccess(preview || '', location.trim());
    }
  };

  // Modal QR untuk partner terdaftar
  if (showQr && selectedPartner) {
    const qrPayload = qrToken ? `user:${qrToken}` : 'no-token';
    const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=${encodeURIComponent(qrPayload)}`;
    return (
      <div className="flex flex-col min-h-screen bg-stone-50 text-stone-900 items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-[40px] p-8 w-full max-w-sm shadow-2xl relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-linear-to-r from-emerald-500 to-teal-400" />

          <div className="text-center mb-5">
            <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest">Setor ke Bank Sampah</p>
            <h3 className="font-display font-bold text-xl text-stone-900 mt-1">{selectedPartner.name}</h3>
          </div>

          {/* Info partner */}
          <div className="bg-emerald-50 rounded-2xl p-4 border border-emerald-100 mb-5 space-y-1.5">
            <div className="flex items-center gap-2 text-stone-600 text-xs font-medium">
              <MapPin size={13} className="text-emerald-600 shrink-0" />
              {selectedPartner.address || 'Alamat belum tersedia'}
            </div>
            <div className="flex items-center gap-2 text-stone-600 text-xs font-medium">
              <span className="text-emerald-600 shrink-0">📞</span>
              {selectedPartner.phone || 'Telp belum tersedia'}
            </div>
          </div>

          {/* QR Code */}
          <div className="flex flex-col items-center mb-5">
            <div className="bg-white p-3 rounded-3xl border-2 border-stone-100 shadow-sm mb-3">
              <img src={qrSrc} alt="QR" className="w-48 h-48" />
            </div>
          </div>

          {/* Instruksi */}
          <div className="bg-amber-50 rounded-2xl p-4 border border-amber-100 mb-5">
            <p className="text-xs font-bold text-amber-700 text-center leading-relaxed">
              Tunjukkan QR ini ke petugas Bank Sampah saat Anda datang menyetorkan sampah.
              Petugas akan memindai QR Anda dan mencatat setoran.
            </p>
          </div>

          {/* Waiting indicator */}
          <div className="flex items-center justify-center gap-2 text-stone-400 mb-4">
            <motion.div animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 1.5, repeat: Infinity }}>
              <Clock size={14} />
            </motion.div>
            <p className="text-[10px] font-black uppercase tracking-widest">Menunggu pemindaian...</p>
          </div>

          <button
            onClick={() => { setShowQr(false); onCancel(); }}
            className="w-full py-3.5 bg-stone-100 text-stone-600 rounded-2xl font-bold text-sm hover:bg-stone-200 transition-all active:scale-95"
          >
            Tutup
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-stone-50 text-stone-900">
      <div className="flex-1 overflow-y-auto p-6">
        <header className="mb-8 text-center">
          <h1 className="text-3xl font-display font-bold text-emerald-900 mb-2">Verifikasi Akhir</h1>
          <p className="text-stone-400 font-medium text-sm">Pilih bank sampah atau upload bukti setoran</p>
        </header>

        <div className="flex flex-col gap-5 max-w-md mx-auto w-full">

          {/* Pilih Bank Sampah Terdaftar */}
          <div className="bg-white p-6 rounded-4xl border border-stone-100 shadow-sm">
            <h4 className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-4 flex items-center gap-2">
              <Recycle size={12} className="text-emerald-600" /> Pilih Bank Sampah Terdaftar
            </h4>
            <select
              value={selectedPartnerId}
              onChange={e => setSelectedPartnerId(e.target.value)}
              className="w-full px-4 py-3.5 bg-stone-50 border border-stone-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
            >
              <option value="manual">✏️ Input manual (review admin)</option>
              {partnerList.map(p => (
                <option key={p.id} value={p.id}>🏢 {p.name}</option>
              ))}
            </select>

            {/* Info partner yang dipilih */}
            {selectedPartnerId !== 'manual' && selectedPartner && (
              <div className="mt-4 p-4 bg-emerald-50 rounded-2xl border border-emerald-100 space-y-1">
                <div className="flex items-center gap-2 text-stone-600 text-xs">
                  <MapPin size={12} className="text-emerald-600 shrink-0" />
                  {selectedPartner.address || '-'}
                </div>
                <div className="flex items-center gap-2 text-stone-600 text-xs">
                  <span className="text-emerald-600">📞</span>
                  {selectedPartner.phone || '-'}
                </div>
                <div className="mt-2 p-2 bg-emerald-100 rounded-xl">
                  <p className="text-[10px] font-black text-emerald-700 uppercase tracking-widest">✅ Bank Sampah Terverifikasi</p>
                  <p className="text-[10px] text-emerald-600 mt-0.5">Klik "Ajukan" untuk tampilkan QR Code Anda</p>
                </div>
              </div>
            )}
          </div>

          {/* Form manual — hanya tampil jika pilih manual */}
          {selectedPartnerId === 'manual' && (
            <>
              <div className="w-full max-w-xs aspect-square rounded-[48px] border-4 border-dashed border-stone-200 flex flex-col items-center justify-center relative overflow-hidden bg-white group hover:border-emerald-300 transition-all shadow-inner mx-auto">
                {preview ? (
                  <div className="relative w-full h-full">
                    <img src={preview} alt="Bukti" className="w-full h-full object-cover" />
                    <button
                      onClick={() => setPreview(null)}
                      className="absolute top-4 right-4 p-2 bg-black/50 text-white rounded-full backdrop-blur-md"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="w-20 h-20 rounded-3xl bg-emerald-50 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                      <Camera className="text-emerald-600" size={40} />
                    </div>
                    <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest px-10 text-center leading-relaxed">Ketuk untuk foto bukti setoran</p>
                    <input
                      type="file" accept="image/*"
                      className="absolute inset-0 opacity-0 cursor-pointer"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = () => setPreview(reader.result as string);
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                  </>
                )}
              </div>

              <div className="bg-white p-6 rounded-4xl border border-stone-100 shadow-sm">
                <h4 className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-4">Lokasi TPA/TPU (Manual)</h4>
                <div className="flex items-center gap-3 bg-stone-50 p-4 rounded-2xl border border-stone-100 focus-within:border-emerald-500 transition-colors">
                  <MapPin size={20} className="text-stone-400" />
                  <input
                    type="text"
                    placeholder="cth: TPA Benowo, Surabaya"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="bg-transparent border-none outline-none w-full font-bold text-stone-700 placeholder:text-stone-300"
                  />
                </div>
              </div>

              <div className="p-5 bg-amber-50 rounded-4xl border border-amber-100 flex items-start gap-3">
                <div className="p-2 bg-white rounded-xl text-amber-600">
                  <ShieldAlert size={16} />
                </div>
                <div>
                  <p className="text-[10px] font-black text-amber-700 uppercase tracking-widest mb-1">Input Manual → Review Admin</p>
                  <p className="text-[10px] font-medium text-amber-800 leading-relaxed">Setoran akan diverifikasi manual oleh Admin. Poin diberikan setelah Admin menyetujui.</p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="p-6 bg-white border-t border-stone-100 flex flex-col gap-3">
        <button
          type="button"
          disabled={isUploading || (selectedPartnerId === 'manual' && (!preview || !location.trim()))}
          onClick={handleSubmit}
          className="w-full py-5 rounded-[28px] bg-emerald-600 text-white font-bold text-lg hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-200 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center gap-3"
        >
          {isUploading ? (
            <><Loader2 className="animate-spin" size={24} /><span>Mengirim...</span></>
          ) : selectedPartnerId !== 'manual' ? (
            <><CheckCircle size={24} /><span>Ajukan Verifikasi</span></>
          ) : (
            <><CheckCircle size={24} /><span>Ajukan ke Admin</span></>
          )}
        </button>
        <button type="button" onClick={onCancel}
          className="w-full py-4 text-stone-400 font-bold text-sm uppercase tracking-widest">
          Kembali
        </button>
      </div>
    </div>
  );
};

const NotificationModal = ({
  notifications = [],
  onClose,
  onMarkAsRead,
  onDeleteNotification,
  onClearAllNotifications
}: {
  notifications: NotificationItem[];
  onClose: () => void;
  onMarkAsRead: (id: string) => void;
  onDeleteNotification?: (id: string) => void;
  onClearAllNotifications?: () => void;
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="fixed inset-0 bg-stone-50 z-120 overflow-y-auto"
    >
      <div className="p-6 max-w-md mx-auto min-h-screen flex flex-col">
        <header className="flex items-center justify-between mb-6 sticky top-0 bg-stone-50/90 backdrop-blur-md py-4 z-10 border-b border-stone-200/60">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="p-3 bg-white rounded-2xl text-stone-600 shadow-xs border border-stone-200 active:scale-95 transition-transform cursor-pointer"
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <h2 className="text-xl font-display font-black text-stone-900">Notifikasi</h2>
              <p className="text-[10px] text-stone-500 font-medium">
                {notifications.length} Pesan {notifications.filter(n => !n.isRead).length > 0 && `• ${notifications.filter(n => !n.isRead).length} belum dibaca`}
              </p>
            </div>
          </div>

          {/* Tombol Hapus Semua Notifikasi */}
          {notifications.length > 0 && onClearAllNotifications && (
            <button
              type="button"
              onClick={onClearAllNotifications}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-xs font-bold border border-red-200/80 transition-all cursor-pointer active:scale-95"
              title="Hapus semua riwayat notifikasi"
            >
              <Trash2 size={13} />
              <span>Hapus Semua</span>
            </button>
          )}
        </header>

        <div className="flex-1 space-y-3.5 pb-20">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-20 h-20 rounded-full bg-stone-100 text-stone-400 flex items-center justify-center mb-4">
                <Bell size={36} className="opacity-50" />
              </div>
              <h4 className="font-display font-black text-stone-800 text-base mb-1">Tidak Ada Notifikasi</h4>
              <p className="text-stone-400 text-xs max-w-xs font-medium">Kotak masuk notifikasi Anda bersih. Semua update transaksi dan akun akan muncul di sini.</p>
            </div>
          ) : (
            notifications.map((n) => (
              <motion.div
                key={n.id}
                layout
                onClick={() => onMarkAsRead(n.id)}
                className={`p-4 sm:p-5 rounded-3xl border transition-all cursor-pointer relative group ${
                  n.isRead ? 'bg-white border-stone-200/80 shadow-xs' : 'bg-emerald-50/70 border-emerald-200 shadow-sm'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${
                    n.type === 'success' ? 'bg-emerald-100 text-emerald-600 border-emerald-200' :
                    n.type === 'warning' ? 'bg-amber-100 text-amber-700 border-amber-200' :
                    'bg-blue-100 text-blue-600 border-blue-200'
                  }`}>
                    {n.type === 'success' ? <CheckCircle size={22} /> : n.type === 'warning' ? <AlertTriangle size={22} /> : <Info size={22} />}
                  </div>

                  <div className="flex-1 min-w-0 pr-6">
                    <div className="flex items-center gap-1.5 mb-1">
                      <h4 className="font-display font-black text-stone-900 text-xs sm:text-sm leading-tight truncate">
                        {n.title}
                      </h4>
                      {!n.isRead && (
                        <span className="w-2 h-2 bg-emerald-500 rounded-full shrink-0 animate-pulse" />
                      )}
                    </div>
                    <p className="text-xs text-stone-600 leading-relaxed font-medium mb-2 break-words">
                      {n.message}
                    </p>
                    <p className="text-[10px] font-mono font-bold text-stone-400 uppercase tracking-wider">
                      {n.date}
                    </p>
                  </div>

                  {/* Tombol Hapus Notifikasi Satuan */}
                  {onDeleteNotification && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteNotification(n.id);
                      }}
                      className="absolute top-4 right-4 w-7 h-7 rounded-lg bg-stone-100 hover:bg-red-50 text-stone-400 hover:text-red-600 flex items-center justify-center transition-all cursor-pointer active:scale-90"
                      title="Hapus notifikasi ini"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </motion.div>
  );
};

const LoginScreen = ({
  onGoogleLogin,
  onStaffLogin,
  onOpenPartnerRegister,
  onOpenInstRegister
}: {
  onGoogleLogin: () => void;
  onStaffLogin: (identifier: string, pass: string) => Promise<boolean>;
  onOpenPartnerRegister: () => void;
  onOpenInstRegister: () => void;
}) => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Modals
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [showSetPasswordModal, setShowSetPasswordModal] = useState(false);
  const [setPasswordEmail, setSetPasswordEmail] = useState('');
  const [setPasswordValue, setSetPasswordValue] = useState('');
  const [setPasswordConfirm, setSetPasswordConfirm] = useState('');

  const inputClass =
    'w-full bg-stone-800/70 text-white px-5 py-4 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 border border-stone-700/80 placeholder:text-stone-500 text-sm transition-all';

  const handleSetPassword = async () => {
    if (!setPasswordEmail.trim() || !setPasswordValue || !setPasswordConfirm) {
      alert('Semua field harus diisi!');
      return;
    }
    if (setPasswordValue !== setPasswordConfirm) {
      alert('Password dan konfirmasi password tidak cocok!');
      return;
    }
    if (setPasswordValue.length < 6) {
      alert('Password minimal 6 karakter!');
      return;
    }
    try {
      const q = query(collection(db, 'partners'), where('email', '==', setPasswordEmail.trim()));
      const snap = await getDocs(q);
      if (snap.empty) {
        alert('Akun partner tidak ditemukan!');
        return;
      }
      const partnerDoc = snap.docs[0];
      if (partnerDoc.data().password) {
        alert('Akun ini sudah memiliki password. Silakan login langsung.');
        setShowSetPasswordModal(false);
        return;
      }
      await updateDoc(doc(db, 'partners', partnerDoc.id), { password: setPasswordValue });
      alert('Password berhasil diatur! Silakan login.');
      setShowSetPasswordModal(false);
      setSetPasswordEmail('');
      setSetPasswordValue('');
      setSetPasswordConfirm('');
    } catch (e) {
      alert('Gagal mengatur password.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      alert('Silakan masukkan Email / Username dan Password!');
      return;
    }
    setSubmitting(true);
    try {
      await onStaffLogin(identifier.trim(), password);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 w-full h-full bg-stone-900 text-white flex flex-col items-center justify-center p-4 sm:p-6 overflow-y-auto"
    >
      {/* Background blobs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-32 -left-32 w-[500px] h-[500px] bg-emerald-500/15 rounded-full blur-[120px]" />
        <div className="absolute top-1/3 -right-32 w-[400px] h-[400px] bg-blue-500/15 rounded-full blur-[100px]" />
        <div className="absolute -bottom-32 left-1/3 w-[500px] h-[500px] bg-amber-500/10 rounded-full blur-[120px]" />
      </div>

      <div className="relative z-10 w-full max-w-md flex flex-col items-center py-8">
        {/* Logo */}
        <div className="relative mb-6 group">
          <div className="absolute inset-0 rounded-full bg-emerald-500/20 blur-2xl scale-110 pointer-events-none" />
          <img
            src="/logo_NeuroCycle.png"
            alt="NeuroCycle Logo"
            className="w-28 h-28 object-contain relative z-10 transition-transform duration-300 group-hover:scale-105 drop-shadow-[0_12px_24px_rgba(0,0,0,0.65)]"
          />
        </div>

        <h1 className="text-4xl font-display font-black text-center mb-3 text-emerald-50">NeuroCycle</h1>
        <p className="text-stone-400 text-center mb-8 text-sm leading-relaxed px-4">
          Silakan masuk untuk melanjutkan ke layanan pengelolaan sampah cerdas.
        </p>

        {/* ── TOMBOL LOGIN DENGAN GOOGLE (USER) ── */}
        <button
          onClick={onGoogleLogin}
          className="w-full bg-white text-stone-900 font-bold py-4 px-6 rounded-2xl flex items-center justify-center gap-3 hover:scale-[1.02] active:scale-95 transition-all shadow-xl shadow-black/20 mb-3"
        >
          <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-6 h-6" />
          Lanjutkan dengan Google
        </button>

        <div className="w-full flex items-center gap-3 my-4">
          <div className="flex-1 h-px bg-stone-700/60" />
          <span className="text-[10px] font-black text-stone-500 uppercase tracking-widest text-center px-1">
            atau login sebagai pengelola
          </span>
          <div className="flex-1 h-px bg-stone-700/60" />
        </div>

        {/* ── FORM LOGIN TUNGGAL PENGELOLA (ADMIN / SUPER ADMIN / PARTNER / INSTITUSI) ── */}
        <form onSubmit={handleSubmit} className="w-full space-y-3.5">
          <div>
            <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1.5 block">
              Email atau Username Pengelola
            </label>
            <input
              type="text"
              placeholder="Email Partner / Institusi / Admin"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className={inputClass}
              autoComplete="username"
              required
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest">
                Password
              </label>
              <button
                type="button"
                onClick={() => setShowForgotPassword(true)}
                className="text-[10px] text-stone-500 hover:text-stone-300 font-bold uppercase tracking-wider transition-colors"
              >
                Lupa Password?
              </button>
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Masukkan password akun"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${inputClass} pr-12`}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-stone-500 hover:text-stone-300"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white font-bold py-4 rounded-2xl hover:brightness-110 shadow-lg shadow-emerald-950/40 active:scale-98 transition-all flex items-center justify-center gap-2 mt-2"
          >
            {submitting ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                <span>Memverifikasi Akun...</span>
              </>
            ) : (
              <span>Masuk sebagai Pengelola</span>
            )}
          </button>

          <div className="flex items-center justify-center pt-1">
            <button
              type="button"
              onClick={() => setShowSetPasswordModal(true)}
              className="text-stone-500 text-[11px] font-bold uppercase tracking-wider hover:text-teal-400 transition-colors"
            >
              Atur Password Partner Baru?
            </button>
          </div>
        </form>

        {/* ── KEMITRAAN CALLOUT (MODAL TRIGGER) ── */}
        <div className="w-full mt-6 p-4 rounded-2xl bg-stone-800/40 border border-stone-800/80 text-center">
          <p className="text-xs text-stone-400 mb-2.5">Ingin bergabung ke ekosistem NeuroCycle?</p>
          <div className="flex items-center justify-center gap-3 text-xs font-bold uppercase tracking-wider">
            <button
              type="button"
              onClick={onOpenPartnerRegister}
              className="text-teal-400 hover:text-teal-300 transition-colors py-1 px-2.5 rounded-lg hover:bg-teal-950/40"
            >
              Daftar Bank Sampah
            </button>
            <span className="text-stone-600">•</span>
            <button
              type="button"
              onClick={onOpenInstRegister}
              className="text-blue-400 hover:text-blue-300 transition-colors py-1 px-2.5 rounded-lg hover:bg-blue-950/40"
            >
              Daftar Institusi
            </button>
          </div>
        </div>
      </div>

      {/* ── MODALS ── */}
      {/* Forgot Password */}
      <AnimatePresence>
        {showForgotPassword && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-70 flex items-center justify-center p-6"
            onClick={() => setShowForgotPassword(false)}
          >
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              className="bg-white rounded-[32px] p-6 w-full max-w-sm shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-display font-black text-stone-900">Bantuan Password</h3>
                <button
                  onClick={() => setShowForgotPassword(false)}
                  className="p-2 hover:bg-stone-100 rounded-xl"
                >
                  <X size={20} className="text-stone-600" />
                </button>
              </div>
              <p className="text-xs text-stone-500 mb-4">
                Hubungi Super Admin untuk mereset password akun pengelola Anda.
              </p>
              <div className="bg-stone-50 p-4 rounded-2xl border border-stone-100 mb-4">
                <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1">
                  Email Super Admin
                </p>
                <p className="text-sm font-bold text-stone-800">superadmin@neurocycle.id</p>
              </div>
              <button
                onClick={() => setShowForgotPassword(false)}
                className="w-full bg-emerald-600 text-white font-bold py-3 rounded-2xl hover:bg-emerald-700 transition-all"
              >
                Mengerti
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Set Password Partner */}
      <AnimatePresence>
        {showSetPasswordModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-70 flex items-center justify-center p-6"
            onClick={() => setShowSetPasswordModal(false)}
          >
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              className="bg-white rounded-[32px] p-6 w-full max-w-sm shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-display font-black text-stone-900">Atur Password Partner</h3>
                <button
                  onClick={() => setShowSetPasswordModal(false)}
                  className="p-2 hover:bg-stone-100 rounded-xl"
                >
                  <X size={20} className="text-stone-600" />
                </button>
              </div>
              <p className="text-xs text-stone-500 mb-4">Untuk partner yang belum memiliki password.</p>
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-stone-700 mb-1.5 block">Email Partner</label>
                  <input
                    type="email"
                    placeholder="email@partnersampah.com"
                    value={setPasswordEmail}
                    onChange={(e) => setSetPasswordEmail(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 text-stone-900 px-4 py-3 rounded-xl text-sm outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-stone-700 mb-1.5 block">Password Baru</label>
                  <input
                    type="password"
                    placeholder="Minimal 6 karakter"
                    value={setPasswordValue}
                    onChange={(e) => setSetPasswordValue(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 text-stone-900 px-4 py-3 rounded-xl text-sm outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-stone-700 mb-1.5 block">Konfirmasi Password Baru</label>
                  <input
                    type="password"
                    placeholder="Ulangi password baru"
                    value={setPasswordConfirm}
                    onChange={(e) => setSetPasswordConfirm(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 text-stone-900 px-4 py-3 rounded-xl text-sm outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <button
                  onClick={handleSetPassword}
                  className="w-full bg-teal-600 text-white font-bold py-3.5 rounded-2xl hover:bg-teal-700 transition-all shadow-lg shadow-teal-900/20 active:scale-95"
                >
                  Simpan Password
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

const AdminDashboard = ({ onLogout }: { onLogout: () => void }) => {
  const [activeTab, setActiveTab] = useState<
    | 'users'
    | 'deposits'
    | 'claims'
    | 'activity'
    | 'partner_activity'
    | 'missions'
    | 'articles'
    | 'mission_activity'
    | 'partners'
    | 'flagged_txs'
    | 'rewards'
    | 'error_logs'
    | 'institutions'
    | 'bank_partners'
    | 'leaderboard_rewards'
  >('users');
  const [instSearch, setInstSearch] = useState('');
  const [users, setUsers] = useState<UserData[]>([]);
  const [partners, setPartners] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [institutions, setInstitutions] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<UserData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [missions, setMissions] = useState<any[]>([]);
  const [missionForm, setMissionForm] = useState<{
    title: string; description: string; type: string;
    target: number; rewardPoints: number; launchAt: string; expiresAt: string;
    minReadMinutes: number;
  }>({
    title: '', description: '', type: 'scan',
    target: 1, rewardPoints: 100,
    launchAt: new Date().toISOString().slice(0, 16),
    expiresAt: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
    minReadMinutes: 2,
  });
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([
    {
      id: 'q_' + Math.random().toString(36).substr(2, 9),
      question: '',
      options: { a: '', b: '', c: '', d: '' },
      correctAnswer: 'a',
      points: 10
    } as any
  ]);
  const [quizTimeLimit, setQuizTimeLimit] = useState<number>(300);
  const [savingMission, setSavingMission] = useState(false);
  const [allMissionProgress, setAllMissionProgress] = useState<any[]>([]);
  const [selectedProof, setSelectedProof] = useState<{ image: string; user: string; mission: string } | null>(null);
  const [selectedPhotoPreview, setSelectedPhotoPreview] = useState<{ image: string; user: string; title: string; date?: string } | null>(null);
  const [firestoreArticles, setFirestoreArticles] = useState<any[]>([]);
  const [articleForm, setArticleForm] = useState({
    title: '', excerpt: '', author: '', readTime: '3 min',
    icon: 'Recycle', color: 'emerald', isPublished: true, pdfUrl: '',
  });
  const [articleThumbFile, setArticleThumbFile] = useState<File | null>(null);
  const [savingArticle, setSavingArticle] = useState(false);
  const [errorLogs, setErrorLogs] = useState<any[]>([]);
  const [errorLogFilter, setErrorLogFilter] = useState<'all' | 'CRITICAL' | 'ERROR' | 'WARNING' | 'INFO'>('all');
  const [errorLogStatus, setErrorLogStatus] = useState<'all' | 'unresolved' | 'acknowledged' | 'fixed'>('all');
  const [showResetPasswordModal, setShowResetPasswordModal] = useState(false);
  const [resetPasswordTarget, setResetPasswordTarget] = useState<{ uid: string; name: string; email: string; role: string } | null>(null);
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmNewPasswordInput, setConfirmNewPasswordInput] = useState('');
  const [activityFilter, setActivityFilter] = useState<'all' | 'scan' | 'deposit' | 'claim' | 'mission' | 'leaderboard_reward'>('all');
  const [activitySearchQuery, setActivitySearchQuery] = useState('');

  // Password & Affiliation states for Institutions & Partners
  const [showPasswordMap, setShowPasswordMap] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [selectedInstPartners, setSelectedInstPartners] = useState<any | null>(null);
  const [showSetInstPasswordModal, setShowSetInstPasswordModal] = useState(false);
  const [targetInstForPassword, setTargetInstForPassword] = useState<any | null>(null);
  const [instPasswordInput, setInstPasswordInput] = useState('');
  const [showSetPartnerPasswordModal, setShowSetPartnerPasswordModal] = useState(false);
  const [targetPartnerForPassword, setTargetPartnerForPassword] = useState<any | null>(null);
  const [partnerPasswordInput, setPartnerPasswordInput] = useState('');
  const [partnerSearchQuery, setPartnerSearchQuery] = useState('');
  const [partnerStatusFilter, setPartnerStatusFilter] = useState<'all' | 'pending' | 'approved' | 'suspended'>('all');
  const [partnerInstFilter, setPartnerInstFilter] = useState<string>('all');

  useEffect(() => {
    import('./services/missionService').then(({ getMissions }) => {
      const unsub = getMissions((m: any[]) => setMissions(m));
      return unsub;
    });
  }, []);

  useEffect(() => {
    import('./services/missionService').then(({ getAllMissionProgress }) => {
      const unsub = getAllMissionProgress((p: any[]) => setAllMissionProgress(p));
      return unsub;
    });
  }, []);

  useEffect(() => {
    import('./services/missionService').then(({ getAllArticles }) => {
      const unsub = getAllArticles((a: any[]) => setFirestoreArticles(a));
      return unsub;
    });
  }, []);

  useEffect(() => {
    setLoading(true);
    setError(null);
    const usersRef = collection(db, 'users');
    const unsubscribe = onSnapshot(usersRef, (snapshot) => {
      const usersList = snapshot.docs.map(doc => {
        const data = doc.data() as any;
        return {
          ...data,
          uid: doc.id,
          id: doc.id,
          email: data.email || '',
          displayName: data.displayName || '',
          role: data.role || 'user',
          institutionId: data.institutionId || '',
          institutionName: data.institutionName || '',
          password: data.password || '',
          points: data.points || 0,
          scans: data.scans || 0,
          level: data.level || 'Pemula',
          streak: data.streak || 0,
          lastLogin: data.lastLogin || '',
          mascotName: data.mascotName || 'NeuroFlame',
          isBanned: data.isBanned || false,
          history: data.history || [],
          scanHistory: data.scanHistory || [],
          claimHistory: data.claimHistory || [],
          depositHistory: data.depositHistory || [],
          notifications: data.notifications || []
        } as any;
      });
      setUsers(usersList);
      setLoading(false);
    }, (err: any) => {
      console.error("Admin real-time sync error:", err);
      setError(err?.code === 'permission-denied'
        ? 'Akses ditolak Firestore. Buka Firebase Console → Firestore → Rules, lalu ubah rules menjadi allow read, write: if true; untuk development.'
        : `Gagal memuat data: ${err?.message}`);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'partners'), (snap) => {
      setPartners(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'transactions'), (snap) => {
      const validTxs = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter((tx: any) => tx.photoUrl && typeof tx.photoUrl === 'string' && tx.photoUrl.trim() !== '');
      setTransactions(validTxs);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'adminReviews'), (snap) => {
      setReviews(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'institutions'), (snap) => {
      setInstitutions(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'errorLogs'), (snap) => {
      const logs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      logs.sort((a: any, b: any) => (b.timestamp?.seconds || 0) - (a.timestamp?.seconds || 0));
      setErrorLogs(logs);
    });
    return () => unsub();
  }, []);

  const handleUpdateErrorLogStatus = async (logId: string, status: string) => {
    try {
      const logRef = doc(db, 'errorLogs', logId);
      await updateDoc(logRef, { status, resolved: status === 'fixed' });
      setErrorLogs(prev => prev.map(l => l.id === logId ? { ...l, status, resolved: status === 'fixed' } : l));
    } catch (e: any) {
      console.error('Failed to update error log status:', e);
      alert('Gagal memperbarui status error log.');
    }
  };

  const filteredErrorLogs = useMemo(() => {
    return errorLogs.filter((log: any) => {
      const severityMatch = errorLogFilter === 'all' || log.severity === errorLogFilter;
      const statusMatch = errorLogStatus === 'all' || log.status === errorLogStatus;
      return severityMatch && statusMatch;
    });
  }, [errorLogs, errorLogFilter, errorLogStatus]);

  const errorLogStats = useMemo(() => {
    const stats = { CRITICAL: 0, ERROR: 0, WARNING: 0, INFO: 0, total: errorLogs.length, unresolved: 0 };
    errorLogs.forEach((log: any) => {
      if (stats[log.severity as keyof typeof stats] !== undefined) stats[log.severity as keyof typeof stats]++;
      if (!log.resolved && log.status !== 'fixed') stats.unresolved++;
    });
    return stats;
  }, [errorLogs]);

  const handleAction = async (userUid: string, type: 'ban' | 'unban' | 'approve_deposit' | 'reject_deposit' | 'approve_claim' | 'reject_claim', itemId?: string) => {
    try {
      const userRef = doc(db, 'users', userUid);
      const userSnap = await getDoc(userRef);
      if (!userSnap.exists()) return;
      
      const targetUser = userSnap.data() as UserData;

      let updatedData: Partial<UserData> = {};
      const newNotifications = [...(targetUser.notifications || [])];
      const timestamp = new Date().toLocaleString('id-ID');

      if (type === 'ban') updatedData.isBanned = true;
      if (type === 'unban') updatedData.isBanned = false;

      if (type === 'approve_deposit' || type === 'reject_deposit') {
        const newHistory = targetUser.depositHistory.map(item => {
          if (item.id === itemId) {
            const status: 'Approved' | 'Rejected' = type === 'approve_deposit' ? 'Approved' : 'Rejected';
            if (status === 'Approved') {
              updatedData.points = (targetUser.points || 0) + item.totalPoints;
              newNotifications.unshift({
                id: Math.random().toString(36).substr(2, 9),
                title: 'Setoran Disetujui! 🎉',
                message: `Setoran sampah Anda telah diverifikasi. Selamat, Anda mendapatkan ${item.totalPoints} NeuroPoints!`,
                date: timestamp,
                type: 'success',
                isRead: false,
                depositId: item.id
              });
            } else {
              newNotifications.unshift({
                id: Math.random().toString(36).substr(2, 9),
                title: 'Setoran Ditolak ⚠️',
                message: `Maaf, setoran sampah Anda tidak dapat diverifikasi oleh Admin. Silakan periksa kembali bukti yang dikirimkan.`,
                date: timestamp,
                type: 'warning',
                isRead: false
              });
            }
            return { ...item, status };
          }
          return item;
        });
        updatedData.depositHistory = newHistory;
      }

      if (type === 'approve_claim' || type === 'reject_claim') {
        const newHistory = targetUser.claimHistory.map(item => {
          if (item.id === itemId) {
            const status: 'Success' | 'Rejected' = type === 'approve_claim' ? 'Success' : 'Rejected';
            if (status === 'Success') {
              newNotifications.unshift({
                id: Math.random().toString(36).substr(2, 9),
                title: 'Klaim Hadiah Berhasil! 🎁',
                message: `Klaim untuk "${item.title}" telah disetujui. Silakan cek DM Instagram untuk instruksi pengambilan.`,
                date: timestamp,
                type: 'success',
                isRead: false
              });
            } else {
              newNotifications.unshift({
                id: Math.random().toString(36).substr(2, 9),
                title: 'Klaim Hadiah Ditolak',
                message: `Klaim untuk "${item.title}" ditolak oleh Admin. Poin Anda telah dikembalikan (simulasi).`,
                date: timestamp,
                type: 'warning',
                isRead: false
              });
              // Return points logic could be added here if needed
            }
            return { ...item, status };
          }
          return item;
        });
        updatedData.claimHistory = newHistory;
      }

      updatedData.notifications = newNotifications;

      const seen = new Set<string>();
      const deduped = newNotifications.filter(n => {
        const key = `${n.title}|${n.message}|${n.type}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      updatedData.notifications = deduped;

      await updateDoc(userRef, updatedData);

      // Update local state (Admin side)
      setUsers(prev => prev.map(u => u.uid === userUid ? { ...u, ...updatedData } : u));
    } catch (error: any) {
      await logError({
        severity: 'ERROR',
        type: 'admin_action_failed',
        message: error?.message || 'Gagal melakukan aksi admin',
        context: 'admin_dashboard',
        functionName: 'handleAction',
        stack: error instanceof Error ? error.stack : undefined,
        metadata: { userUid, actionType: type, itemId }
      });
      alert("Gagal melakukan aksi.");
    }
  };

  const handleOpenResetPassword = (u: any) => {
    setResetPasswordTarget({ uid: u.uid, name: u.displayName || u.email || 'User', email: u.email || '', role: u.role || '' });
    setNewPasswordInput('');
    setConfirmNewPasswordInput('');
    setShowResetPasswordModal(true);
  };

  const handleResetPassword = async () => {
    if (!resetPasswordTarget) return;
    if (!newPasswordInput || newPasswordInput.length < 6) {
      alert('Password minimal 6 karakter!');
      return;
    }
    if (newPasswordInput !== confirmNewPasswordInput) {
      alert('Password dan konfirmasi tidak cocok!');
      return;
    }
    try {
      const userRef = doc(db, 'users', resetPasswordTarget.uid);
      await updateDoc(userRef, { password: newPasswordInput });
      alert(`Password untuk ${resetPasswordTarget.name} berhasil direset!`);
      setShowResetPasswordModal(false);
      setResetPasswordTarget(null);
      setNewPasswordInput('');
      setConfirmNewPasswordInput('');
    } catch (e) {
      console.error('Gagal reset password:', e);
      alert('Gagal mereset password.');
    }
  };

  const handleApprovePartner = async (partnerId: string, ownerUid: string, name: string) => {
    try {
      const partnerRef = doc(db, 'partners', partnerId);
      await updateDoc(partnerRef, { status: 'approved' });
      
      if (ownerUid) {
        const userRef = doc(db, 'users', ownerUid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          const uData = userSnap.data() as UserData;
          const notifs = [...(uData.notifications || [])];
          notifs.unshift({
            id: Math.random().toString(36).substr(2, 9),
            title: 'Pendaftaran Partner Disetujui! 🏢',
            message: `Selamat, pendaftaran Bank Sampah / TPA Anda (${name}) telah disetujui oleh Admin. Role Anda telah dirubah menjadi Partner. Silahkan masuk ke Dashboard Partner.`,
            date: new Date().toLocaleString('id-ID'),
            type: 'success',
            isRead: false
          });
          await updateDoc(userRef, { role: 'partner', notifications: notifs });
        }
      }
      alert('Partner berhasil disetujui!');
    } catch (e: any) {
      await logError({
        severity: 'ERROR',
        type: 'approve_partner_failed',
        message: e?.message || 'Gagal menyetujui pendaftaran partner',
        context: 'partner_management',
        functionName: 'handleApprovePartner',
        stack: e instanceof Error ? e.stack : undefined,
        metadata: { partnerId, ownerUid, name }
      });
      alert('Gagal menyetujui partner: ' + e.message);
    }
  };

  const handleRejectPartner = async (partnerId: string, ownerUid: string, name: string) => {
    const reason = prompt('Masukkan alasan penolakan pendaftaran partner:') || 'Dokumen tidak lengkap/tidak sesuai kriteria.';
    try {
      const partnerRef = doc(db, 'partners', partnerId);
      await updateDoc(partnerRef, { status: 'rejected', rejectionReason: reason });
      
      if (ownerUid) {
        const userRef = doc(db, 'users', ownerUid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          const uData = userSnap.data() as UserData;
          const notifs = [...(uData.notifications || [])];
          notifs.unshift({
            id: Math.random().toString(36).substr(2, 9),
            title: 'Pendaftaran Partner Ditolak ⚠️',
            message: `Maaf, pendaftaran Bank Sampah / TPA Anda (${name}) ditolak dengan alasan: ${reason}. Silahkan daftar kembali dengan berkas yang benar.`,
            date: new Date().toLocaleString('id-ID'),
            type: 'warning',
            isRead: false
          });
          await updateDoc(userRef, { notifications: notifs });
        }
      }
      alert('Partner berhasil ditolak.');
    } catch (e: any) {
      await logError({
        severity: 'ERROR',
        type: 'reject_partner_failed',
        message: e?.message || 'Gagal menolak pendaftaran partner',
        context: 'partner_management',
        functionName: 'handleRejectPartner',
        stack: e instanceof Error ? e.stack : undefined,
        metadata: { partnerId, ownerUid, name, reason }
      });
      alert('Gagal menolak partner: ' + e.message);
    }
  };

  const handleToggleSuspendPartner = async (partnerId: string, currentStatus: string, name: string) => {
    const isSuspending = currentStatus === 'approved';
    const newStatus = isSuspending ? 'suspended' : 'approved';
    const actionText = isSuspending ? 'men-suspend' : 'mengaktifkan kembali';
    
    if (!window.confirm(`Apakah Anda yakin ingin ${actionText} partner "${name}"?`)) return;

    try {
      const partnerRef = doc(db, 'partners', partnerId);
      await updateDoc(partnerRef, { status: newStatus });
      alert(`Partner berhasil ${isSuspending ? 'di-suspend' : 'diaktifkan kembali'}.`);
    } catch (e: any) {
      await logError({
        severity: 'ERROR',
        type: 'toggle_partner_status_failed',
        message: e?.message || `Gagal ${actionText} partner`,
        context: 'partner_management',
        functionName: 'handleToggleSuspendPartner',
        stack: e instanceof Error ? e.stack : undefined,
        metadata: { partnerId, currentStatus, name }
      });
      alert(`Gagal ${actionText} partner: ` + e.message);
    }
  };

  const [showAssignInstModal, setShowAssignInstModal] = useState(false);
  const [assigningPartnerId, setAssigningPartnerId] = useState('');
  const [selectedInstId, setSelectedInstId] = useState('');

  const handleAssignPartnerInstitution = async (partnerId: string) => {
    setAssigningPartnerId(partnerId);
    setSelectedInstId('');
    setShowAssignInstModal(true);
  };

  const confirmAssignInstitution = async () => {
    if (!assigningPartnerId || !selectedInstId) {
      alert('Pilih institusi terlebih dahulu!');
      return;
    }
    try {
      const partnerRef = doc(db, 'partners', assigningPartnerId);
      await updateDoc(partnerRef, { institutionId: selectedInstId });
      alert('Institusi partner berhasil diubah!');
      setShowAssignInstModal(false);
      setAssigningPartnerId('');
      setSelectedInstId('');
    } catch (e: any) {
      console.error('Gagal assign institution:', e);
      alert('Gagal mengubah institusi partner.');
    }
  };

  const toggleShowPassword = (id: string) => {
    setShowPasswordMap(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const copyToClipboard = (val: string, key: string, label = 'Data') => {
    if (!val || val === '-') return;
    navigator.clipboard.writeText(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleOpenSetInstPassword = (inst: any, currentPass = '') => {
    setTargetInstForPassword(inst);
    setInstPasswordInput(currentPass || inst.password || '');
    setShowSetInstPasswordModal(true);
  };

  const handleSaveInstPassword = async () => {
    if (!targetInstForPassword || !instPasswordInput.trim()) {
      alert('Password tidak boleh kosong!');
      return;
    }
    const newPass = instPasswordInput.trim();
    if (newPass.length < 6) {
      alert('Password minimal 6 karakter!');
      return;
    }
    try {
      await updateDoc(doc(db, 'institutions', targetInstForPassword.id), {
        password: newPass
      });
      const adminUser = users.find(
        (u: any) => (u.role === 'institution_admin' || u.institutionId === targetInstForPassword.id) &&
                    (u.institutionId === targetInstForPassword.id || u.email?.toLowerCase() === targetInstForPassword.email?.toLowerCase() || u.institutionName === targetInstForPassword.name)
      );
      if (adminUser) {
        await updateDoc(doc(db, 'users', adminUser.uid || (adminUser as any).id), {
          password: newPass
        });
      } else if (targetInstForPassword.email) {
        const q = query(collection(db, 'users'), where('email', '==', targetInstForPassword.email));
        const qSnap = await getDocs(q);
        if (!qSnap.empty) {
          await updateDoc(qSnap.docs[0].ref, {
            password: newPass,
            role: 'institution_admin',
            institutionId: targetInstForPassword.id
          });
        }
      }
      alert(`✅ Password untuk institusi "${targetInstForPassword.name}" berhasil diperbarui!`);
      setShowSetInstPasswordModal(false);
      setTargetInstForPassword(null);
    } catch (err: any) {
      console.error('Gagal update password institusi:', err);
      alert('Gagal update password: ' + err.message);
    }
  };

  const handleOpenSetPartnerPassword = (partner: any) => {
    setTargetPartnerForPassword(partner);
    setPartnerPasswordInput(partner.password || '');
    setShowSetPartnerPasswordModal(true);
  };

  const handleSavePartnerPassword = async () => {
    if (!targetPartnerForPassword || !partnerPasswordInput.trim()) {
      alert('Password tidak boleh kosong!');
      return;
    }
    const newPass = partnerPasswordInput.trim();
    if (newPass.length < 6) {
      alert('Password minimal 6 karakter!');
      return;
    }
    try {
      await updateDoc(doc(db, 'partners', targetPartnerForPassword.id), {
        password: newPass
      });
      alert(`✅ Password untuk partner "${targetPartnerForPassword.name}" berhasil diperbarui!`);
      setShowSetPartnerPasswordModal(false);
      setTargetPartnerForPassword(null);
    } catch (err: any) {
      console.error('Gagal update password partner:', err);
      alert('Gagal update password: ' + err.message);
    }
  };

  const handleDeletePartner = async (partnerId: string, name: string) => {
    if (!window.confirm(`Hapus partner "${name}" secara permanen? Data transaksi yang terkait tidak akan hilang.`)) return;
    try {
      await deleteDoc(doc(db, 'partners', partnerId));
      alert(`Partner "${name}" berhasil dihapus.`);
    } catch (err: any) {
      alert('Gagal menghapus partner: ' + err.message);
    }
  };

  const handleApproveFlagged = async (txId: string, userToken: string, category: string, weight: number, partnerUid: string) => {
    try {
      // 1. Update status transaksi
      const txRef = doc(db, 'transactions', txId);
      await updateDoc(txRef, { status: 'approved' });

      // 2. Resolve adminReview
      const reviewRef = doc(db, 'adminReviews', txId);
      await setDoc(reviewRef, { status: 'approved', resolvedAt: new Date().toISOString() }, { merge: true });

      // 3. Cari user berdasarkan qrToken
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('qrToken', '==', userToken));
      const querySnap = await getDocs(q);

      if (!querySnap.empty) {
        const userDoc = querySnap.docs[0];
        const userUid = userDoc.id;
        const uData = userDoc.data() as UserData;

        // Cari poin per kg dari kategori
        const categoryData = WASTE_CATEGORIES.find(c => c.id === category);
        const pointsPerKg = categoryData ? categoryData.pointsPerKg : 1000;
        const totalPoints = weight * pointsPerKg;

        // Cari nama partner
        let partnerName = 'Bank Sampah Partner';
        const partnerQuery = query(collection(db, 'partners'), where('ownerUid', '==', partnerUid));
        const partnerSnap = await getDocs(partnerQuery);
        if (!partnerSnap.empty) {
          partnerName = partnerSnap.docs[0].data().name || 'Bank Sampah Partner';
        }

        // Buat log depositHistory baru untuk user
        const newDeposit: DepositHistoryItem = {
          id: txId,
          date: new Date().toLocaleString('id-ID'),
          items: [{ category: categoryData?.name || category, weight, points: totalPoints }],
          totalPoints,
          totalWeight: weight,
          status: 'Approved',
          image: (await getDoc(txRef)).data()?.photoUrl || '',
          location: partnerName,
          userEmail: uData.email || '',
          userUid
        };

        const updatedPoints = (uData.points || 0) + totalPoints;
        const updatedHistory = [newDeposit, ...(uData.depositHistory || []).filter(item => item.id !== txId)];
        const notifs = [...(uData.notifications || [])];
        notifs.unshift({
          id: Math.random().toString(36).substr(2, 9),
          title: 'Transaksi Flagged Disetujui! 💰',
          message: `Transaksi setoran sampah Anda sebesar ${weight}kg (${category}) telah diverifikasi oleh Admin. Anda mendapatkan ${totalPoints} NeuroPoints!`,
          date: new Date().toLocaleString('id-ID'),
          type: 'success',
          isRead: false,
          depositId: txId
        });

        await updateDoc(doc(db, 'users', userUid), {
          points: updatedPoints,
          depositHistory: updatedHistory,
          notifications: notifs
        });
      }
      alert('Transaksi flagged berhasil disetujui dan poin dikirim!');
    } catch (e: any) {
      await logError({
        severity: 'ERROR',
        type: 'approve_flagged_transaction_failed',
        message: e?.message || 'Gagal menyetujui transaksi flagged',
        context: 'admin_transaction_review',
        functionName: 'handleApproveFlagged',
        stack: e instanceof Error ? e.stack : undefined,
        metadata: { txId, userToken, category, weight, partnerUid }
      });
      alert('Gagal menyetujui transaksi: ' + e.message);
    }
  };

  const handleRejectFlagged = async (txId: string, userToken: string, category: string, weight: number, partnerUid: string) => {
    const reason = prompt('Masukkan alasan penolakan transaksi:') || 'Bukti foto tidak jelas atau data tidak sesuai.';
    try {
      // 1. Update status transaksi
      const txRef = doc(db, 'transactions', txId);
      await updateDoc(txRef, { status: 'rejected', rejectionReason: reason });

      // 2. Resolve adminReview
      const reviewRef = doc(db, 'adminReviews', txId);
      await setDoc(reviewRef, { status: 'rejected', reason, resolvedAt: new Date().toISOString() }, { merge: true });

      // 3. Cari user untuk dikasih notifikasi
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('qrToken', '==', userToken));
      const querySnap = await getDocs(q);

      if (!querySnap.empty) {
        const userDoc = querySnap.docs[0];
        const userUid = userDoc.id;
        const uData = userDoc.data() as UserData;

         // Cari nama partner
        let partnerName = 'Bank Sampah Partner';
        const partnerQuery = query(collection(db, 'partners'), where('ownerUid', '==', partnerUid));
        const partnerSnap = await getDocs(partnerQuery);
        if (!partnerSnap.empty) {
          partnerName = partnerSnap.docs[0].data().name || 'Bank Sampah Partner';
        }

        const newDeposit: DepositHistoryItem = {
          id: txId,
          date: new Date().toLocaleString('id-ID'),
          items: [{ category: category, weight, points: 0 }],
          totalPoints: 0,
          totalWeight: weight,
          status: 'Rejected',
          image: (await getDoc(txRef)).data()?.photoUrl || '',
          location: partnerName,
          userEmail: uData.email || '',
          userUid
        };

        const updatedHistory = [newDeposit, ...(uData.depositHistory || []).filter(item => item.id !== txId)];
        const notifs = [...(uData.notifications || [])];
        notifs.unshift({
          id: Math.random().toString(36).substr(2, 9),
          title: 'Setoran QR Ditolak ⚠️',
          message: `Transaksi setoran sampah Anda sebesar ${weight}kg (${category}) ditolak oleh Admin dengan alasan: ${reason}`,
          date: new Date().toLocaleString('id-ID'),
          type: 'warning',
          isRead: false
        });

        await updateDoc(doc(db, 'users', userUid), {
          depositHistory: updatedHistory,
          notifications: notifs
        });
      }
      alert('Transaksi flagged berhasil ditolak.');
    } catch (e: any) {
      await logError({
        severity: 'ERROR',
        type: 'reject_flagged_transaction_failed',
        message: e?.message || 'Gagal menolak transaksi flagged',
        context: 'admin_transaction_review',
        functionName: 'handleRejectFlagged',
        stack: e instanceof Error ? e.stack : undefined,
        metadata: { txId, userToken, category, weight, partnerUid, reason }
      });
      alert('Gagal menolak transaksi: ' + e.message);
    }
  };

  const allDeposits = users.flatMap(u => (u.depositHistory || []).map(d => ({ ...d, userEmail: u.email, userUid: u.uid, displayName: u.displayName })));
  
  // partnerDeposits: deposit yang jelas dari bank sampah terdaftar (ada tx.partnerUid valid, atau lokasi cocok nama partner)
  const registeredPartnerNames = partners.filter(p => p.status === 'approved').map((p: any) => p.name).filter(Boolean);
  const partnerDeposits = allDeposits.filter(d => {
    const tx = transactions.find(t => t.id === d.id);
    if (tx) {
      // tx dari bank sampah terdaftar memiliki partnerUid yang valid
      return !!(tx.partnerUid || tx.partnerId);
    }
    // Jika tidak ada tx, cek apakah lokasi cocok dengan nama partner terdaftar
    return registeredPartnerNames.some(name => name && d.location && d.location.includes(name));
  });

  // manualDeposits: hanya setoran manual yang memiliki bukti foto sah dan berstatus valid
  const manualDeposits = allDeposits.filter(d => {
    const isFromPartner = partnerDeposits.some(pd => pd.id === d.id);
    if (isFromPartner) return false;
    // Wajib ada foto bukti (bukan draf lama / tanpa foto)
    const hasPhoto = !!(d.image || d.photoUrl);
    return hasPhoto;
  });
  const partnerActivityRows = transactions
    .filter((tx: any) => tx.partnerUid || tx.partnerId)
    .map((tx: any) => {
      const partner = partners.find((p: any) => p.ownerUid === tx.partnerUid || p.id === tx.partnerId);
      const txUser = users.find(u => 
        (tx.userUid && u.uid === tx.userUid) || 
        (tx.userEmail && u.email && u.email.toLowerCase() === tx.userEmail.toLowerCase()) || 
        (tx.userToken && u.qrToken && u.qrToken === tx.userToken)
      );
      const historyItem = txUser?.depositHistory?.find((d: any) => d.id === tx.id);
      const categoryData = WASTE_CATEGORIES.find(c => c.id === tx.category);
      const items = tx.items || historyItem?.items || [{
        category: categoryData?.name || tx.category || 'Campuran',
        weight: tx.weight || 0,
        points: (tx.weight || 0) * (categoryData?.pointsPerKg || 1000)
      }];
      const totalWeight = tx.totalWeight || historyItem?.totalWeight || tx.weight || items.reduce((sum: number, item: any) => sum + (Number(item.weight) || 0), 0);
      const totalPoints = historyItem?.totalPoints ?? items.reduce((sum: number, item: any) => sum + (Number(item.points) || 0), 0);
      const resolvedEmail = tx.userEmail || txUser?.email || historyItem?.userEmail || tx.userToken || '-';
      const resolvedName = tx.userName || txUser?.displayName || (resolvedEmail !== '-' ? resolvedEmail.split('@')[0] : 'User');
      return {
        id: tx.id,
        partnerName: partner?.name || tx.partnerName || historyItem?.location || tx.partnerNameManual || 'Bank Sampah Partner',
        partnerEmail: partner?.email || '',
        userName: resolvedName,
        userEmail: resolvedEmail,
        items,
        totalWeight,
        totalPoints,
        status: tx.status || historyItem?.status || 'pending',
        date: tx.createdAt || historyItem?.date || '',
        image: (tx.photoUrl && tx.photoUrl !== 'leaderboard_reward_badge') ? tx.photoUrl : (tx.image || tx.proofImage || tx.proofPhoto || tx.photo ||
               historyItem?.photoUrl || historyItem?.image || historyItem?.proofImage || ''),
        reason: tx.rejectionReason || tx.anomalyReason || ''
      };
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const parseActivityTimestamp = (dateVal: any): number => {
    if (!dateVal) return 0;
    if (typeof dateVal === 'number') return dateVal;
    if (dateVal?.seconds) return dateVal.seconds * 1000;
    if (dateVal?.toMillis && typeof dateVal.toMillis === 'function') return dateVal.toMillis();
    if (typeof dateVal !== 'string') return 0;

    const trimmed = dateVal.trim();
    const direct = Date.parse(trimmed);
    if (!isNaN(direct) && trimmed.includes('-') && direct > 0) return direct;

    const idMatch = trimmed.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})(?:[,\s]+(\d{1,2})[:.](\d{1,2})(?:[:.](\d{1,2}))?)?/);
    if (idMatch) {
      const day = parseInt(idMatch[1], 10);
      const month = parseInt(idMatch[2], 10) - 1;
      const year = parseInt(idMatch[3], 10);
      const hour = idMatch[4] ? parseInt(idMatch[4], 10) : 0;
      const minute = idMatch[5] ? parseInt(idMatch[5], 10) : 0;
      const second = idMatch[6] ? parseInt(idMatch[6], 10) : 0;
      return new Date(year, month, day, hour, minute, second).getTime();
    }

    const monthNames: Record<string, number> = {
      jan: 0, feb: 1, mar: 2, apr: 3, mei: 4, may: 4, jun: 5, jul: 6,
      agu: 7, aug: 7, sep: 8, okt: 9, oct: 9, nov: 10, des: 11, dec: 11
    };
    const textMatch = trimmed.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})(?:[,\s]+(\d{1,2})[:.](\d{1,2})(?:[:.](\d{1,2}))?)?/);
    if (textMatch) {
      const day = parseInt(textMatch[1], 10);
      const mKey = textMatch[2].toLowerCase().substring(0, 3);
      const month = monthNames[mKey] ?? 0;
      const year = parseInt(textMatch[3], 10);
      const hour = textMatch[4] ? parseInt(textMatch[4], 10) : 0;
      const minute = textMatch[5] ? parseInt(textMatch[5], 10) : 0;
      const second = textMatch[6] ? parseInt(textMatch[6], 10) : 0;
      return new Date(year, month, day, hour, minute, second).getTime();
    }

    return !isNaN(direct) ? direct : 0;
  };

  const formatActivityDate = (dateVal: any): { date: string; time: string } => {
    const ts = parseActivityTimestamp(dateVal);
    if (ts > 0) {
      const d = new Date(ts);
      const day = d.getDate().toString().padStart(2, '0');
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
      const month = monthNames[d.getMonth()];
      const year = d.getFullYear();
      const hours = d.getHours().toString().padStart(2, '0');
      const mins = d.getMinutes().toString().padStart(2, '0');
      return {
        date: `${day} ${month} ${year}`,
        time: `${hours}:${mins} WIB`
      };
    }
    const str = String(dateVal || '-');
    return { date: str, time: '' };
  };

  const allClaims = users.flatMap(u => (u.claimHistory || []).map((c: any) => ({
    ...c,
    userEmail: u.email,
    userUid: u.uid,
    displayName: u.displayName,
    image: c.image || c.photoUrl || ''
  })));

  const allScans = users.flatMap(u => (u.scanHistory || []).map((s: any) => ({
    ...s,
    type: 'Scan AI' as const,
    userEmail: u.email,
    userUid: u.uid,
    displayName: u.displayName,
    image: s.image || s.photoUrl || s.photo || s.thumbnailBase64 || ''
  })));

  const allMissions = allMissionProgress
    .filter(p => p.completed || p.current > 0 || p.proofStatus === 'pending_review' || p.proofStatus === 'approved')
    .map(p => {
      const u = users.find(u => u.uid === p.userId);
      const m = missions.find(m => m.id === p.missionId);
      const isQuiz = m?.type === 'quiz';
      const dateVal = p.completedAt || p.updatedAt || p.createdAt || '';
      return {
        id: `mission_${p.userId}_${p.missionId}`,
        type: (isQuiz ? 'Quiz Komunitas' : 'Misi Lingkungan') as any,
        title: m?.title || 'Misi Lingkungan',
        category: isQuiz ? 'Quiz' : 'Misi',
        status: (p.completed || p.proofStatus === 'approved' ? 'Success' : p.proofStatus === 'pending_review' ? 'Pending' : 'Progress') as any,
        points: p.completed ? (m?.rewardPoints || 100) : 0,
        date: dateVal,
        timestamp: parseActivityTimestamp(dateVal),
        userEmail: u?.email || '-',
        displayName: u?.displayName || 'User',
        extra: m?.description || (isQuiz ? 'Quiz Edukasi Terjawab' : 'Misi Harian Selesai'),
        image: p.proofPhoto || p.proofImage || ''
      };
    });

  const allPartnerTxs = transactions
    .filter((tx: any) => tx.status === 'approved' || tx.status === 'completed' || tx.status === 'flagged')
    .map((tx: any) => {
      const partner = partners.find((p: any) => p.ownerUid === tx.partnerUid || p.id === tx.partnerId);
      // Validasi pencarian user yang ketat agar tidak salah mencocokkan undefined
      const txUser = users.find(u => 
        (tx.userUid && u.uid === tx.userUid) || 
        (tx.userEmail && u.email && u.email.toLowerCase() === tx.userEmail.toLowerCase()) || 
        (tx.userToken && u.qrToken && u.qrToken === tx.userToken)
      );

      const resolvedEmail = tx.userEmail || txUser?.email || tx.userToken || '-';
      const resolvedName = tx.userName || txUser?.displayName || (resolvedEmail !== '-' ? resolvedEmail.split('@')[0] : 'User');
      const dateVal = tx.createdAt || tx.date || '';

      const isLeaderboardReward = tx.type === 'leaderboard_reward' || 
        tx.partnerName?.toLowerCase().includes('hadiah juara') ||
        tx.categoryLabel?.toLowerCase().includes('papan peringkat') ||
        tx.categoryLabel?.toLowerCase().includes('leaderboard') ||
        tx.title?.toLowerCase().includes('hadiah juara') ||
        tx.photoUrl === 'leaderboard_reward_badge';

      if (isLeaderboardReward) {
        return {
          id: `tx_${tx.id}`,
          type: 'Hadiah Juara' as any,
          title: tx.partnerName || tx.title || 'Hadiah Juara Leaderboard',
          category: 'Papan Peringkat',
          status: 'Success' as const,
          points: tx.points || tx.totalPoints || 0,
          date: dateVal,
          timestamp: parseActivityTimestamp(dateVal),
          userEmail: resolvedEmail,
          displayName: resolvedName,
          extra: tx.categoryLabel || `Hadiah ${tx.category || 'Papan Peringkat'}`,
          image: '',
          isLeaderboardBadge: true
        };
      }

      return {
        id: `tx_${tx.id}`,
        type: 'Setoran Mitra' as any,
        title: `${tx.weight || tx.totalWeight || 0} kg (${tx.category || 'Campuran'})`,
        category: 'Setoran Fisik',
        status: tx.status === 'approved' || tx.status === 'completed' ? 'Success' : tx.status === 'flagged' ? 'Rejected' : 'Pending',
        points: tx.points || tx.totalPoints || 0,
        date: dateVal,
        timestamp: parseActivityTimestamp(dateVal),
        userEmail: resolvedEmail,
        displayName: resolvedName,
        extra: partner?.name || tx.partnerName || 'Bank Sampah',
        image: (tx.photoUrl && tx.photoUrl !== 'leaderboard_reward_badge') ? tx.photoUrl : (tx.image || tx.proofImage || ''),
        isLeaderboardBadge: false
      };
    });

  const allActivitiesRaw = [
    ...allScans.map(item => ({
      id: item.id || `scan_${Math.random()}`,
      type: 'Scan AI' as const,
      title: item.name || 'Pemindaian Sampah',
      category: item.category || 'Scan AI',
      status: 'Success' as const,
      points: 25,
      date: item.date,
      timestamp: parseActivityTimestamp(item.date),
      userEmail: item.userEmail,
      displayName: item.displayName,
      extra: item.category,
      image: item.image || item.photoUrl || item.photo || ''
    })),
    ...allDeposits.map(item => ({
      id: item.id || `dep_${Math.random()}`,
      type: 'Setoran TPA' as const,
      title: `${Number(item.totalWeight || 0).toFixed(1)} kg - ${item.status}`,
      category: 'Setoran Fisik',
      status: item.status,
      points: item.totalPoints || 0,
      date: item.date,
      timestamp: parseActivityTimestamp(item.date),
      userEmail: item.userEmail,
      displayName: item.displayName,
      extra: item.location || 'Lokasi belum diisi',
      image: item.image || item.photoUrl || ''
    })),
    ...allClaims.map(item => {
      const isLb = item.id?.startsWith('lb_claim_') || item.title?.toLowerCase().includes('hadiah juara');
      return {
        id: item.id || `claim_${Math.random()}`,
        type: (isLb ? 'Hadiah Juara' : 'Klaim Hadiah') as any,
        title: item.title || (isLb ? 'Hadiah Juara Leaderboard' : 'Klaim Hadiah'),
        category: isLb ? 'Papan Peringkat' : 'Tukar Poin',
        status: isLb ? 'Success' : item.status,
        points: item.points || 0,
        date: item.date,
        timestamp: parseActivityTimestamp(item.date),
        userEmail: item.userEmail,
        displayName: item.displayName,
        extra: item.title,
        image: isLb ? '' : (item.image || item.photoUrl || ''),
        isLeaderboardBadge: isLb
      };
    }),
    ...allMissions,
    ...allPartnerTxs
  ];

  const seenActivityKeys = new Set<string>();
  const allActivities = allActivitiesRaw
    .filter(item => {
      const isLb = item.type === 'Hadiah Juara' || Boolean((item as any).isLeaderboardBadge);
      const lbCat = (item as any).category || (item as any).categoryKey || 
        (item.extra?.toLowerCase().includes('kuis') || item.extra?.toLowerCase().includes('quiz') ? 'quiz' : 
         item.extra?.toLowerCase().includes('kolektor') || item.extra?.toLowerCase().includes('pengumpul') ? 'collector' : 
         item.extra?.toLowerCase().includes('scanner') || item.extra?.toLowerCase().includes('ai') ? 'scanner' : (item.extra || item.title));
      const dedupeKey = isLb
        ? `lb_${item.userEmail || (item as any).userUid || 'user'}_${lbCat}`
        : (item.id || `act_${Math.random()}`);
      if (!dedupeKey || seenActivityKeys.has(dedupeKey)) return false;
      seenActivityKeys.add(dedupeKey);
      return true;
    })
    .sort((a, b) => b.timestamp - a.timestamp);

  const filteredActivities = useMemo(() => {
    return allActivities.filter(item => {
      let typeMatch = true;
      if (activityFilter === 'scan') typeMatch = item.type === 'Scan AI';
      else if (activityFilter === 'deposit') typeMatch = item.type === 'Setoran TPA' || item.type === 'Setoran Mitra';
      else if (activityFilter === 'mission') typeMatch = item.type === 'Misi Lingkungan' || item.type === 'Quiz Komunitas';
      else if (activityFilter === 'leaderboard_reward') typeMatch = item.type === 'Hadiah Juara' || Boolean((item as any).isLeaderboardBadge);

      let searchMatch = true;
      if (activitySearchQuery.trim()) {
        const q = activitySearchQuery.toLowerCase();
        searchMatch =
          Boolean(item.displayName && item.displayName.toLowerCase().includes(q)) ||
          Boolean(item.userEmail && item.userEmail.toLowerCase().includes(q)) ||
          Boolean(item.title && item.title.toLowerCase().includes(q)) ||
          Boolean(item.extra && item.extra.toLowerCase().includes(q));
      }

      return typeMatch && searchMatch;
    });
  }, [allActivities, activityFilter, activitySearchQuery]);

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col font-sans">
      {/* Admin Header */}
      <header className="bg-white border-b border-stone-200 p-6 sticky top-0 z-100">
        <div className="max-w-[1440px] mx-auto flex justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 flex items-center justify-center shrink-0">
              <img src="/logo_NeuroCycle.png" alt="NeuroCycle Logo" className="w-full h-full object-contain drop-shadow-[0_8px_16px_rgba(0,0,0,0.18)]" />
            </div>
            <div>
              <h1 className="text-xl font-display font-black text-stone-900 tracking-tight">NeuroCycle Admin</h1>
              <p className="text-[10px] text-stone-400 font-black uppercase tracking-[0.2em]">Pusat Kendali Ekosistem</p>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="flex items-center gap-2 px-6 py-3 bg-red-50 text-red-600 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-red-100 transition-all active:scale-95"
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </header>

      <main className="max-w-[1440px] mx-auto w-full p-6 flex-1 pb-24">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          {[
            { label: 'Total Pengguna', value: users.length, icon: User, color: 'text-blue-600', bg: 'bg-blue-50' },
            { label: 'Setoran Menunggu', value: manualDeposits.filter(d => d.status === 'Pending').length, icon: MapPin, color: 'text-amber-600', bg: 'bg-amber-50' },
            { label: 'Klaim Hadiah', value: allClaims.filter(c => c.status === 'Pending').length, icon: Award, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          ].map((stat, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="bg-white p-8 rounded-[40px] border border-stone-100 shadow-sm flex items-center gap-6"
            >
              <div className={`w-16 h-16 ${stat.bg} ${stat.color} rounded-3xl flex items-center justify-center`}>
                <stat.icon size={32} />
              </div>
              <div>
                <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1">{stat.label}</p>
                <p className="text-4xl font-display font-black text-stone-900">{stat.value}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Modern Categorized Tab Navigation */}
        {(() => {
          const tabCategories = [
            {
              id: 'monitoring',
              label: 'Monitoring & Log',
              icon: BarChart3,
              tabs: [
                { id: 'activity', label: 'Semua Aktivitas', icon: BarChart3 },
                { id: 'mission_activity', label: 'Aktivitas Misi', icon: Award, badge: allMissionProgress.filter(p => p.proofStatus === 'pending_review').length },
                { id: 'error_logs', label: 'Error Logs', icon: Bug },
              ]
            },
            {
              id: 'transactions',
              label: 'Setoran & Verifikasi',
              icon: Clock,
              tabs: [
                { id: 'deposits', label: 'Verifikasi Setoran', icon: Clock, badge: manualDeposits.filter(d => d.status === 'Pending').length },
                { id: 'flagged_txs', label: 'Transaksi Flagged', icon: AlertTriangle, badge: transactions.filter(t => t.status === 'flagged' || t.status === 'flagged_offline').length },
                { id: 'partner_activity', label: 'Aktivitas Bank Sampah', icon: Activity },
                { id: 'claims', label: 'Persetujuan Klaim', icon: Award, badge: allClaims.filter(c => c.status === 'Pending').length },
              ]
            },
            {
              id: 'users',
              label: 'Pengguna & Lembaga',
              icon: User,
              tabs: [
                { id: 'users', label: 'Daftar User', icon: User },
                { id: 'institutions', label: 'Institusi & Sekolah', icon: Building2, badge: institutions.filter(i => i.approvalStatus === 'pending').length },
                { id: 'bank_partners', label: 'Partner Bank Sampah', icon: Recycle, badge: partners.length },
                { id: 'partners', label: 'Verifikasi Pengajuan', icon: ShieldAlert, badge: partners.filter(p => p.status === 'pending').length },
              ]
            },
            {
              id: 'content',
              label: 'Konten & Gamifikasi',
              icon: Sparkles,
              tabs: [
                { id: 'missions', label: 'Kelola Misi', icon: Sparkles },
                { id: 'articles', label: 'Artikel Edukasi', icon: BookOpen },
                { id: 'rewards', label: 'Kelola Reward', icon: Gift },
                { id: 'leaderboard_rewards', label: 'Reward Leaderboard', icon: Trophy },
              ]
            }
          ];

          const activeCategory = tabCategories.find(cat => cat.tabs.some(t => t.id === activeTab)) || tabCategories[0];

          return (
            <div className="bg-white rounded-3xl p-3 border border-stone-200/80 shadow-xs mb-8">
              {/* Level 1: Category Selector */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 pb-3 border-b border-stone-100">
                {tabCategories.map((cat) => {
                  const isCatActive = activeCategory.id === cat.id;
                  const totalCatBadge = cat.tabs.reduce((sum, t) => sum + (t.badge || 0), 0);
                  return (
                    <button
                      key={cat.id}
                      onClick={() => {
                        if (cat.tabs[0]) setActiveTab(cat.tabs[0].id as any);
                      }}
                      className={`flex items-center justify-between px-4 py-3 rounded-2xl font-bold text-xs transition-all cursor-pointer ${
                        isCatActive
                          ? 'bg-emerald-800 text-white shadow-md shadow-emerald-950/20'
                          : 'bg-stone-50 text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <cat.icon size={16} className={isCatActive ? 'text-emerald-300' : 'text-stone-400'} />
                        <span className="truncate">{cat.label}</span>
                      </div>
                      {totalCatBadge > 0 && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-500 text-white animate-pulse">
                          {totalCatBadge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Level 2: Sub-tabs of Active Category */}
              <div className="flex items-center gap-2 pt-3 flex-wrap">
                {activeCategory.tabs.map((tab) => {
                  const isTabActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id as any)}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer ${
                        isTabActive
                          ? 'bg-stone-900 text-white shadow-sm'
                          : 'bg-stone-100/80 text-stone-600 hover:bg-stone-200/70 hover:text-stone-900'
                      }`}
                    >
                      <tab.icon size={14} />
                      <span>{tab.label}</span>
                      {tab.badge !== undefined && tab.badge > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-rose-500 text-white">
                          {tab.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-32 gap-4">
            <Loader2 className="animate-spin text-emerald-500" size={64} />
            <p className="text-stone-400 font-bold uppercase tracking-widest text-xs">Memuat Data Sinkron...</p>
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 rounded-[40px] p-10 text-center">
            <div className="w-16 h-16 bg-red-100 rounded-3xl flex items-center justify-center mx-auto mb-4 text-red-500">
              <ShieldAlert size={32} />
            </div>
            <h3 className="text-lg font-bold text-red-700 mb-3">Gagal Memuat Data</h3>
            <p className="text-sm text-red-600 leading-relaxed max-w-lg mx-auto">{error}</p>
            <div className="mt-6 p-4 bg-white rounded-2xl border border-red-100 text-left">
              <p className="text-xs font-black text-stone-500 uppercase tracking-widest mb-2">Cara Fix Firestore Rules:</p>
              <code className="text-xs text-stone-700 leading-relaxed block">
                rules_version = '2';<br/>
                service cloud.firestore {'{'}<br/>
                &nbsp;&nbsp;match /databases/{'{'}'{'}'}/documents {'{'}<br/>
                &nbsp;&nbsp;&nbsp;&nbsp;match /{'{'}document=**{'}'} {'{'}<br/>
                &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;allow read, write: if true;<br/>
                &nbsp;&nbsp;&nbsp;&nbsp;{'}'}<br/>
                &nbsp;&nbsp;{'}'}<br/>
                {'}'}
              </code>
            </div>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {activeTab === 'users' && (
              <motion.div
                key="users"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-white rounded-[48px] border border-stone-100 shadow-xl overflow-hidden"
              >
                {users.length === 0 ? (
                  <div className="p-16 text-center text-stone-500">
                    <p className="text-xl font-bold mb-2">Belum ada pengguna terdaftar</p>
                    <p className="text-sm text-stone-400">Tidak ada akun user reguler di koleksi <span className="font-mono">users</span>. Akun partner/institution admin hanya bisa dilihat di dashboard Super Admin.</p>
                  </div>
                ) : (
                  <>
                    <div className="p-6 flex flex-col sm:flex-row gap-4 border-b border-stone-100">
                      <div className="flex-1 relative">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" size={18} />
                        <input
                          type="text"
                          placeholder="Cari nama, email, atau institution..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="w-full pl-12 pr-4 py-3 bg-stone-50 border border-stone-200 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-emerald-500 text-stone-900 placeholder:text-stone-400"
                        />
                      </div>
                    </div>
                    <table className="w-full text-left">
                    <thead className="bg-stone-50/80 border-b border-stone-100">
                      <tr>
                        <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest">Identitas Pengguna</th>
                        <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest">Institusi</th>
                        <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest text-center">Aktivitas</th>
                        <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest">Saldo Poin</th>
                        <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest">Status</th>
                        <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-50">
                      {users.filter(u => {
                        const matchesSearch = !searchQuery || 
                          (u.displayName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (u.email || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (u.institutionId || '').toLowerCase().includes(searchQuery.toLowerCase());
                        const isRegularUser = !u.role || u.role === 'user';
                        return matchesSearch && isRegularUser;
                      }).map(u => {
                        const inst = institutions.find(i => i.id === u.institutionId);
                        const userRole = u.role || 'user';
                        return (
                          <tr key={u.uid} className="hover:bg-stone-50/50 transition-colors group">
                            <td className="px-8 py-6">
                              <div className="flex items-center gap-4">
                                <div className="w-12 h-12 bg-stone-100 rounded-2xl flex items-center justify-center text-stone-400 group-hover:bg-emerald-100 group-hover:text-emerald-600 transition-all">
                                  <User size={24} />
                                </div>
                                <div>
                                  <p className="font-bold text-stone-900 leading-tight">{u.displayName || 'Tanpa Nama'}</p>
                                  <p className="text-xs text-stone-400 font-medium">{u.email}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-8 py-6">
                              {inst ? (
                                <div>
                                  <p className="text-sm font-bold text-stone-800">{inst.name}</p>
                                  <p className="text-[9px] text-stone-400 font-mono">{u.institutionId}</p>
                                </div>
                              ) : (
                                <span className="px-3 py-1 bg-stone-100 text-stone-400 rounded-full text-[10px] font-black uppercase tracking-widest">Belum Ditentukan</span>
                              )}
                            </td>
                            <td className="px-8 py-6 text-center">
                              <span className="text-xs font-black text-stone-800">{(u.scanHistory?.length || 0) + (u.depositHistory?.length || 0)}</span>
                              <p className="text-[9px] text-stone-400 font-bold uppercase tracking-widest">Total Aksi</p>
                            </td>
                            <td className="px-8 py-6">
                              <div className="flex items-center gap-2">
                                <Coins size={14} className="text-amber-500" />
                                <p className="font-display font-black text-emerald-600 text-lg">{u.points?.toLocaleString() || 0}</p>
                              </div>
                            </td>
                            <td className="px-8 py-6">
                              {u.isBanned ? (
                                <span className="px-4 py-1.5 bg-red-100 text-red-600 rounded-full text-[9px] font-black uppercase tracking-widest border border-red-200">Terbanned</span>
                              ) : (
                                <span className="px-4 py-1.5 bg-emerald-100 text-emerald-600 rounded-full text-[9px] font-black uppercase tracking-widest border border-emerald-200">Aktif</span>
                              )}
                            </td>
                            <td className="px-8 py-6">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => setSelectedUser(u)}
                                  className="p-2.5 bg-stone-100 text-stone-600 rounded-xl hover:bg-emerald-500 hover:text-white transition-all shadow-sm"
                                  title="Detail"
                                >
                                  <MoreVertical size={16} />
                                </button>
                                <button
                                  onClick={() => {
                                      if (window.confirm(`Yakin ingin ${u.isBanned ? 'membuka ban' : 'mem-ban'} user ${u.displayName}?`)) {
                                        handleAction(u.uid!, u.isBanned ? 'unban' : 'ban');
                                      }
                                    }}
                                  className={`p-2.5 rounded-xl transition-all shadow-sm ${u.isBanned ? 'bg-emerald-100 text-emerald-600 hover:bg-emerald-500 hover:text-white' : 'bg-red-100 text-red-600 hover:bg-red-500 hover:text-white'}`}
                                >
                                  <Ban size={16} />
                                </button>
                                {(userRole === 'institution_admin') && (
                                  <button
                                    onClick={() => handleOpenResetPassword(u)}
                                    className="p-2.5 rounded-xl bg-amber-100 text-amber-600 hover:bg-amber-500 hover:text-white transition-all shadow-sm"
                                    title="Reset Password"
                                  >
                                    <Eye size={16} />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </>
              )}
            </motion.div>
          )}

                    {activeTab === 'bank_partners' && (
              <motion.div
                key="bank_partners"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-white rounded-[48px] border border-stone-100 shadow-xl overflow-hidden"
              >
                {/* Header & Search */}
                <div className="p-6 sm:p-8 border-b border-stone-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-xl font-display font-black text-stone-900 flex items-center gap-2">
                      <Recycle size={22} className="text-emerald-600" />
                      <span>Data Partner Bank Sampah</span>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                        {partners.length} Mitra
                      </span>
                    </h3>
                    <p className="text-xs text-stone-500 mt-1">
                      Data lengkap seluruh partner bank sampah: username/email login, password, institusi naungan, dan total setoran yang diterima.
                    </p>
                  </div>

                  <div className="flex items-center gap-3 flex-wrap">
                    <div className="relative w-full md:w-72">
                      <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                      <input
                        type="text"
                        placeholder="Cari nama bank sampah, email, institusi..."
                        value={partnerSearchQuery}
                        onChange={(e) => setPartnerSearchQuery(e.target.value)}
                        className="bg-stone-50 border border-stone-200 rounded-xl pl-9 pr-4 py-2.5 text-xs outline-none focus:ring-2 focus:ring-emerald-500 w-full"
                      />
                    </div>
                  </div>
                </div>

                {/* Filter Bar */}
                <div className="px-6 py-3 bg-stone-50/50 border-b border-stone-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-stone-500">Filter Institusi:</span>
                    <select
                      value={partnerInstFilter}
                      onChange={(e) => setPartnerInstFilter(e.target.value)}
                      className="bg-white border border-stone-200 rounded-xl px-3 py-1.5 text-xs text-stone-700 outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                    >
                      <option value="all">Semua Mitra (Seluruh Institusi & Mandiri)</option>
                      <option value="none">Khusus Mitra Umum (Tanpa Institusi)</option>
                      {institutions.map((inst: any) => (
                        <option key={inst.id} value={inst.id}>
                          Institusi: {inst.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-stone-500 mr-1">Status:</span>
                    {['all', 'approved', 'suspended', 'pending'].map((st) => (
                      <button
                        key={st}
                        onClick={() => setPartnerStatusFilter(st as any)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                          partnerStatusFilter === st
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'bg-white text-stone-600 hover:bg-stone-100 border border-stone-200'
                        }`}
                      >
                        {st === 'all' ? 'Semua' : st === 'approved' ? 'Aktif' : st === 'suspended' ? 'Suspended' : 'Pending'}
                      </button>
                    ))}
                  </div>
                </div>

                {partners.length === 0 ? (
                  <div className="p-16 text-center text-stone-500">
                    <Recycle size={36} className="mx-auto text-stone-300 mb-3" />
                    <p className="text-lg font-bold mb-1">Belum ada partner bank sampah</p>
                    <p className="text-xs text-stone-400">Pendaftaran mitra baru akan muncul di sini.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="bg-stone-50/70 border-b border-stone-100">
                        <tr>
                          <th className="px-4 py-3 text-[10px] font-black text-stone-400 uppercase tracking-widest min-w-[170px]">Nama Bank Sampah</th>
                          <th className="px-3.5 py-3 text-[10px] font-black text-stone-400 uppercase tracking-widest">Username / Email Login</th>
                          <th className="px-3.5 py-3 text-[10px] font-black text-stone-400 uppercase tracking-widest">Password Login</th>
                          <th className="px-3.5 py-3 text-[10px] font-black text-stone-400 uppercase tracking-widest">Institusi Naungan</th>
                          <th className="px-3 py-3 text-[10px] font-black text-stone-400 uppercase tracking-widest text-center whitespace-nowrap">Setoran</th>
                          <th className="px-3 py-3 text-[10px] font-black text-stone-400 uppercase tracking-widest text-center">Status</th>
                          <th className="px-4 py-3 text-[10px] font-black text-stone-400 uppercase tracking-widest text-right min-w-[180px]">Aksi Langsung</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {partners
                          .filter((p: any) => {
                            if (partnerStatusFilter !== 'all' && p.status !== partnerStatusFilter) return false;
                            if (partnerInstFilter !== 'all') {
                              if (partnerInstFilter === 'none' && p.institutionId) return false;
                              if (partnerInstFilter !== 'none' && p.institutionId !== partnerInstFilter) return false;
                            }
                            if (!partnerSearchQuery.trim()) return true;
                            const q = partnerSearchQuery.toLowerCase();
                            const instName = institutions.find((i: any) => i.id === p.institutionId)?.name || '';
                            return (
                              Boolean(p.name && p.name.toLowerCase().includes(q)) ||
                              Boolean(p.email && p.email.toLowerCase().includes(q)) ||
                              Boolean(p.address && p.address.toLowerCase().includes(q)) ||
                              Boolean(instName && instName.toLowerCase().includes(q))
                            );
                          })
                          .map((p: any) => {
                            const affiliatedInst = institutions.find((i: any) => i.id === p.institutionId);
                            // Hitung setoran dari transactions
                            const pTxs = transactions.filter((t: any) =>
                              t.partnerId === p.id ||
                              t.partnerUid === p.id ||
                              t.partnerUid === p.ownerUid ||
                              (t.partnerName && p.name && t.partnerName.toLowerCase().includes(p.name.toLowerCase().trim()))
                            );
                            const depositCount = pTxs.length;
                            const totalKg = pTxs.reduce((sum: number, t: any) => sum + (Number(t.weight || t.totalWeight) || 0), 0);
                            const isRevealed = showPasswordMap[`bp_${p.id}`] !== undefined ? showPasswordMap[`bp_${p.id}`] : true;

                            return (
                              <tr key={p.id} className="hover:bg-stone-50/60 transition-colors">
                                {/* Nama Bank Sampah */}
                                <td className="px-4 py-3 min-w-[170px]">
                                  <p className="text-sm font-bold text-stone-900 leading-snug">{p.name}</p>
                                  <p className="text-[10px] text-stone-400 font-mono mt-0.5">ID: {p.id.slice(0, 8)}...</p>
                                  {p.address && <p className="text-[11px] text-stone-500 truncate max-w-[200px] mt-0.5" title={p.address}>{p.address}</p>}
                                </td>

                                {/* Username / Email Login */}
                                <td className="px-3.5 py-3 whitespace-nowrap">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-semibold text-stone-800">{p.email || '-'}</span>
                                    {p.email && (
                                      <button
                                        onClick={() => copyToClipboard(p.email, `bp_email_${p.id}`, 'Email')}
                                        className="p-1 text-stone-400 hover:text-stone-700 transition-colors cursor-pointer"
                                        title="Salin Email"
                                      >
                                        {copiedKey === `bp_email_${p.id}` ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                                      </button>
                                    )}
                                  </div>
                                  {p.phone && <p className="text-[10px] text-stone-400 mt-0.5">{p.phone}</p>}
                                </td>

                                {/* Password Login */}
                                <td className="px-3.5 py-3 whitespace-nowrap">
                                  {p.password ? (
                                    <div className="flex items-center gap-1">
                                      <code className="text-xs font-mono bg-emerald-50 font-bold px-2 py-0.5 rounded-lg border border-emerald-200 text-emerald-900">
                                        {isRevealed ? p.password : '••••••••'}
                                      </code>
                                      <button
                                        onClick={() => toggleShowPassword(`bp_${p.id}`)}
                                        className="p-1 text-stone-400 hover:text-stone-700 transition-colors cursor-pointer"
                                        title={isRevealed ? "Sembunyikan" : "Tampilkan"}
                                      >
                                        {isRevealed ? <EyeOff size={13} /> : <Eye size={13} />}
                                      </button>
                                      <button
                                        onClick={() => copyToClipboard(p.password, `bp_pass_${p.id}`, 'Password')}
                                        className="p-1 text-stone-400 hover:text-stone-700 transition-colors cursor-pointer"
                                        title="Salin Password"
                                      >
                                        {copiedKey === `bp_pass_${p.id}` ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                                      </button>
                                      <button
                                        onClick={() => handleOpenSetPartnerPassword(p)}
                                        className="p-1 text-stone-400 hover:text-amber-600 transition-colors cursor-pointer"
                                        title="Ubah Password"
                                      >
                                        <KeyRound size={12} />
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      onClick={() => handleOpenSetPartnerPassword(p)}
                                      className="px-2 py-1 bg-amber-100 hover:bg-amber-200 text-amber-800 rounded-lg text-[11px] font-bold border border-amber-300 flex items-center gap-1 transition-all cursor-pointer"
                                    >
                                      <KeyRound size={12} />
                                      <span>+ Atur Password</span>
                                    </button>
                                  )}
                                </td>

                                {/* Institusi Naungan */}
                                <td className="px-3.5 py-3 whitespace-nowrap">
                                  {affiliatedInst ? (
                                    <div className="flex items-center gap-1.5">
                                      <span className="px-2.5 py-1 bg-blue-50 text-blue-700 rounded-xl text-xs font-bold border border-blue-200 inline-flex items-center gap-1">
                                        <Building2 size={12} className="text-blue-600 shrink-0" />
                                        <span className="truncate max-w-[140px]" title={affiliatedInst.name}>{affiliatedInst.name}</span>
                                      </span>
                                      <button
                                        onClick={() => handleAssignPartnerInstitution(p.id)}
                                        className="text-[10px] text-blue-600 hover:underline font-bold cursor-pointer"
                                        title="Ganti institusi naungan"
                                      >
                                        Ganti
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-1.5">
                                      <span className="px-2.5 py-1 bg-stone-100 text-stone-500 rounded-xl text-xs font-medium">
                                        Mitra Umum (Mandiri)
                                      </span>
                                      <button
                                        onClick={() => handleAssignPartnerInstitution(p.id)}
                                        className="text-[10px] text-blue-600 hover:underline font-bold cursor-pointer"
                                      >
                                        + Tautkan
                                      </button>
                                    </div>
                                  )}
                                </td>

                                {/* Setoran Diterima */}
                                <td className="px-3 py-3 text-center whitespace-nowrap">
                                  <span className="inline-block px-2.5 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-black">
                                    {depositCount} Setoran
                                  </span>
                                  <p className="text-[10px] text-stone-500 font-bold mt-0.5">
                                    {totalKg.toFixed(1)} Kg
                                  </p>
                                </td>

                                {/* Status */}
                                <td className="px-3 py-3 text-center whitespace-nowrap">
                                  <span className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider border ${
                                    p.status === 'approved'
                                      ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                                      : p.status === 'suspended'
                                      ? 'bg-rose-100 text-rose-700 border-rose-200'
                                      : 'bg-amber-100 text-amber-700 border-amber-200'
                                  }`}>
                                    {p.status === 'approved' ? 'Aktif' : p.status === 'suspended' ? 'Suspended' : 'Pending'}
                                  </span>
                                </td>

                                {/* Aksi Langsung */}
                                <td className="px-4 py-3 text-right whitespace-nowrap min-w-[180px]">
                                  <div className="flex items-center justify-end gap-1.5">
                                    <button
                                      onClick={() => handleToggleSuspendPartner(p.id, p.status, p.name)}
                                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                                        p.status === 'approved'
                                          ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                                          : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                      }`}
                                      title={p.status === 'approved' ? 'Suspend mitra ini' : 'Aktifkan mitra ini'}
                                    >
                                      {p.status === 'approved' ? 'Suspend' : 'Aktifkan'}
                                    </button>
                                    <button
                                      onClick={() => handleOpenSetPartnerPassword(p)}
                                      className="px-2.5 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
                                      title="Atur Password Login"
                                    >
                                      Password
                                    </button>
                                    <button
                                      onClick={() => handleDeletePartner(p.id, p.name)}
                                      className="p-1.5 text-stone-400 hover:text-rose-600 rounded-xl transition-colors cursor-pointer"
                                      title="Hapus Partner"
                                    >
                                      <Trash2 size={15} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'partners' && (
              <motion.div
                key="partners"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-white rounded-[48px] border border-stone-100 shadow-xl overflow-hidden"
              >
                {/* Header & Filter Bar */}
                <div className="p-6 sm:p-8 border-b border-stone-100 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-xl font-display font-black text-stone-900 flex items-center gap-2">
                        Verifikasi & Data Partner Bank Sampah
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                          {partners.length} Mitra
                        </span>
                      </h3>
                      <p className="text-xs text-stone-500 mt-1">
                        Kelola data login (username/password), institusi naungan, dan otorisasi seluruh partner bank sampah.
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="relative w-full md:w-64">
                        <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                        <input
                          type="text"
                          placeholder="Cari partner, email, institusi..."
                          value={partnerSearchQuery}
                          onChange={(e) => setPartnerSearchQuery(e.target.value)}
                          className="bg-stone-50 border border-stone-200 rounded-xl pl-9 pr-4 py-2.5 text-xs outline-none focus:ring-2 focus:ring-emerald-500 w-full"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Filter Tabs & Institusi Dropdown */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <div className="flex items-center gap-1.5 p-1 bg-stone-100 rounded-2xl flex-wrap">
                      {[
                        { id: 'all', label: 'Semua Status' },
                        { id: 'pending', label: `Pending (${partners.filter(p => p.status === 'pending').length})` },
                        { id: 'approved', label: 'Disetujui' },
                        { id: 'suspended', label: 'Suspended' }
                      ].map((st) => (
                        <button
                          key={st.id}
                          onClick={() => setPartnerStatusFilter(st.id as any)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                            partnerStatusFilter === st.id
                              ? 'bg-white text-stone-900 shadow-xs'
                              : 'text-stone-500 hover:text-stone-800'
                          }`}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <Building2 size={14} className="text-stone-400" />
                      <select
                        value={partnerInstFilter}
                        onChange={(e) => setPartnerInstFilter(e.target.value)}
                        className="bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-700 outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                      >
                        <option value="all">Semua Institusi / Mandiri</option>
                        <option value="none">Khusus Mitra Umum (Tanpa Institusi)</option>
                        {institutions.map((inst: any) => (
                          <option key={inst.id} value={inst.id}>
                            Institusi: {inst.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {partners.length === 0 ? (
                  <div className="p-16 text-center text-stone-500">
                    <p className="text-xl font-bold mb-2">Belum ada partner terdaftar</p>
                    <p className="text-sm text-stone-400">Pendaftaran partner baru akan muncul di sini.</p>
                  </div>
                ) : (
                  <div className="p-6 space-y-4">
                    {partners
                      .filter((p: any) => {
                        if (partnerStatusFilter !== 'all' && p.status !== partnerStatusFilter) return false;
                        if (partnerInstFilter !== 'all') {
                          if (partnerInstFilter === 'none' && p.institutionId) return false;
                          if (partnerInstFilter !== 'none' && p.institutionId !== partnerInstFilter) return false;
                        }
                        if (!partnerSearchQuery.trim()) return true;
                        const q = partnerSearchQuery.toLowerCase();
                        const instName = institutions.find((i: any) => i.id === p.institutionId)?.name || '';
                        return (
                          Boolean(p.name && p.name.toLowerCase().includes(q)) ||
                          Boolean(p.email && p.email.toLowerCase().includes(q)) ||
                          Boolean(p.address && p.address.toLowerCase().includes(q)) ||
                          Boolean(instName && instName.toLowerCase().includes(q))
                        );
                      })
                      .map((p: any) => {
                        const affiliatedInst = institutions.find((i: any) => i.id === p.institutionId);
                        const isPassRevealed = Boolean(showPasswordMap[`partner_${p.id}`]);

                        return (
                          <div key={p.id} className="bg-stone-50/70 rounded-3xl border border-stone-100 p-6 hover:shadow-md transition-all">
                            {/* Baris Atas: Nama + Status */}
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h4 className="font-bold text-lg text-stone-900 leading-tight">{p.name}</h4>
                                  <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${
                                    p.status === 'approved'
                                      ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                                      : p.status === 'rejected'
                                      ? 'bg-rose-100 text-rose-700 border-rose-200'
                                      : p.status === 'suspended'
                                      ? 'bg-stone-200 text-stone-700 border-stone-300'
                                      : 'bg-amber-100 text-amber-700 border-amber-200'
                                  }`}>
                                    {p.status === 'approved' ? 'Disetujui' : p.status === 'rejected' ? 'Ditolak' : p.status === 'suspended' ? 'Suspended' : 'Menunggu'}
                                  </span>
                                </div>
                                <p className="text-[10px] text-stone-400 font-mono mt-0.5">ID: {p.id}</p>
                              </div>

                              {/* Tombol Hapus */}
                              <button
                                onClick={() => handleDeletePartner(p.id, p.name)}
                                className="self-end sm:self-auto p-2 text-stone-400 hover:text-rose-600 rounded-xl hover:bg-rose-50 transition-colors"
                                title="Hapus Partner"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>

                            {/* Grid Detail Kredensial & Institusi */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
                              {/* Institusi Induk */}
                              <div className="bg-white rounded-2xl p-4 border border-stone-100 flex flex-col justify-between">
                                <div>
                                  <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1.5 flex items-center gap-1">
                                    <Building2 size={12} className="text-blue-600" />
                                    <span>Institusi Naungan</span>
                                  </p>
                                  {affiliatedInst ? (
                                    <div>
                                      <p className="text-sm font-bold text-stone-800">{affiliatedInst.name}</p>
                                      <span className="text-[10px] text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full font-medium inline-block mt-1">
                                        Tipe: {affiliatedInst.type === 'school' ? 'Sekolah' : affiliatedInst.type || 'Lembaga'}
                                      </span>
                                    </div>
                                  ) : (
                                    <div>
                                      <p className="text-sm font-semibold text-stone-500 italic">Mitra Umum / Mandiri</p>
                                      <span className="text-[10px] text-stone-400">Tidak terafiliasi institusi spesifik</span>
                                    </div>
                                  )}
                                </div>
                                <button
                                  onClick={() => handleAssignPartnerInstitution(p.id)}
                                  className="mt-3 text-xs font-bold text-blue-600 hover:text-blue-800 hover:underline self-start flex items-center gap-1"
                                >
                                  <span>{affiliatedInst ? 'Ganti Institusi' : '+ Tautkan ke Institusi'}</span>
                                  <ChevronRight size={12} />
                                </button>
                              </div>

                              {/* Username / Email Login */}
                              <div className="bg-white rounded-2xl p-4 border border-stone-100 flex flex-col justify-between">
                                <div>
                                  <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1.5">
                                    Email / Username Login
                                  </p>
                                  <p className="text-sm font-semibold text-stone-800 break-all">{p.email || '-'}</p>
                                  <p className="text-xs text-stone-400 mt-1">{p.phone || '-'}</p>
                                </div>
                                <div className="mt-3 flex items-center gap-2">
                                  <button
                                    onClick={() => copyToClipboard(p.email, `p_email_${p.id}`, 'Email')}
                                    className="px-2.5 py-1 bg-stone-100 hover:bg-stone-200 rounded-lg text-xs font-bold text-stone-700 transition-colors flex items-center gap-1"
                                  >
                                    {copiedKey === `p_email_${p.id}` ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                                    <span>Salin Email</span>
                                  </button>
                                </div>
                              </div>

                              {/* Password Login */}
                              <div className="bg-white rounded-2xl p-4 border border-stone-100 flex flex-col justify-between">
                                <div>
                                  <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1.5">
                                    Password Login
                                  </p>
                                  {p.password ? (
                                    <div className="flex items-center gap-2 mt-1">
                                      <code className="text-sm font-mono bg-stone-100 px-2.5 py-1 rounded-lg border border-stone-200 text-stone-800">
                                        {isPassRevealed ? p.password : '••••••••'}
                                      </code>
                                      <button
                                        onClick={() => toggleShowPassword(`partner_${p.id}`)}
                                        className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100 transition-colors"
                                        title={isPassRevealed ? "Sembunyikan" : "Tampilkan"}
                                      >
                                        {isPassRevealed ? <EyeOff size={14} /> : <Eye size={14} />}
                                      </button>
                                      <button
                                        onClick={() => copyToClipboard(p.password, `p_pass_${p.id}`, 'Password')}
                                        className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100 transition-colors"
                                        title="Salin Password"
                                      >
                                        {copiedKey === `p_pass_${p.id}` ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                                      </button>
                                    </div>
                                  ) : (
                                    <span className="text-xs text-amber-600 bg-amber-50 px-2.5 py-1 rounded-lg font-bold border border-amber-200 inline-block mt-1">
                                      Belum Memiliki Password
                                    </span>
                                  )}
                                </div>
                                <button
                                  onClick={() => handleOpenSetPartnerPassword(p)}
                                  className="mt-3 text-xs font-bold text-amber-700 hover:text-amber-900 hover:underline self-start flex items-center gap-1"
                                >
                                  <KeyRound size={12} />
                                  <span>{p.password ? 'Ubah Password' : '+ Atur Password Baru'}</span>
                                </button>
                              </div>
                            </div>

                            {/* Alamat & Catatan */}
                            <div className="bg-white rounded-2xl p-4 border border-stone-100 mb-4 text-xs text-stone-600">
                              <span className="font-bold text-stone-800">Alamat:</span> {p.address || '-'}
                              {p.notes && (
                                <p className="mt-1 text-stone-500"><strong className="text-stone-700">Catatan:</strong> {p.notes}</p>
                              )}
                            </div>

                            {/* Action Buttons */}
                            <div className="flex items-center justify-between gap-3 pt-3 border-t border-stone-100 flex-wrap">
                              {p.status === 'pending' && (
                                <div className="flex gap-2 flex-1">
                                  <button
                                    onClick={() => {
                                      if (window.confirm(`Setujui kemitraan dengan "${p.name}"?`)) {
                                        handleApprovePartner(p.id, p.ownerUid, p.name);
                                      }
                                    }}
                                    className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5"
                                  >
                                    <CheckCircle2 size={14} />
                                    <span>Setujui Partner</span>
                                  </button>
                                  <button
                                    onClick={() => handleRejectPartner(p.id, p.ownerUid, p.name)}
                                    className="flex-1 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                                  >
                                    <AlertTriangle size={14} />
                                    <span>Tolak Partner</span>
                                  </button>
                                </div>
                              )}

                              {(p.status === 'approved' || p.status === 'suspended') && (
                                <button
                                  onClick={() => handleToggleSuspendPartner(p.id, p.status, p.name)}
                                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                                    p.status === 'approved'
                                      ? 'bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200'
                                      : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                                  }`}
                                >
                                  {p.status === 'approved' ? 'Suspend Partner' : 'Aktifkan Kembali'}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'institutions' && (
              <motion.div
                key="institutions"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-white rounded-[48px] border border-stone-100 shadow-xl overflow-hidden"
              >
                <div className="p-6 sm:p-8 border-b border-stone-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-xl font-display font-black text-stone-900">Daftar Institusi & Sekolah</h3>
                    <p className="text-xs text-stone-500 mt-1">Verifikasi sekolah dan lembaga mitra untuk program Adiwiyata dan pengelolaan sampah.</p>
                  </div>
                  <input
                    type="text"
                    placeholder="Cari nama institusi atau email..."
                    value={instSearch}
                    onChange={(e) => setInstSearch(e.target.value)}
                    className="bg-stone-50 border border-stone-200 rounded-xl px-4 py-2.5 text-xs outline-none focus:ring-2 focus:ring-emerald-500 w-full md:w-64"
                  />
                </div>

                {institutions.length === 0 ? (
                  <div className="p-16 text-center text-stone-500">
                    <Building2 size={36} className="mx-auto text-stone-300 mb-3" />
                    <p className="text-lg font-bold mb-1">Belum ada institusi terdaftar</p>
                    <p className="text-xs text-stone-400">Pengajuan institusi baru akan muncul di sini.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="bg-stone-50/70 border-b border-stone-100">
                        <tr>
                          <th className="px-6 py-4 text-[10px] font-black text-stone-400 uppercase tracking-widest">Nama Institusi</th>
                          <th className="px-6 py-4 text-[10px] font-black text-stone-400 uppercase tracking-widest">Tipe</th>
                          <th className="px-6 py-4 text-[10px] font-black text-stone-400 uppercase tracking-widest">Email Admin</th>
                          <th className="px-6 py-4 text-[10px] font-black text-stone-400 uppercase tracking-widest">Password</th>
                          <th className="px-6 py-4 text-[10px] font-black text-stone-400 uppercase tracking-widest">Approval</th>
                          <th className="px-6 py-4 text-[10px] font-black text-stone-400 uppercase tracking-widest">Status</th>
                          <th className="px-6 py-4 text-[10px] font-black text-stone-400 uppercase tracking-widest text-center">Partner</th>
                          <th className="px-6 py-4 text-[10px] font-black text-stone-400 uppercase tracking-widest text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {institutions
                          .filter((inst) => {
                            if (!instSearch.trim()) return true;
                            const q = instSearch.toLowerCase();
                            return (
                              Boolean(inst.name && inst.name.toLowerCase().includes(q)) ||
                              Boolean(inst.email && inst.email.toLowerCase().includes(q)) ||
                              Boolean(inst.address && inst.address.toLowerCase().includes(q))
                            );
                          })
                          .map((inst: any) => {
                            const adminUser = users.find(
                              (u: any) =>
                                (inst.adminUid && (u.uid === inst.adminUid || u.id === inst.adminUid)) ||
                                (u.institutionId && u.institutionId === inst.id) ||
                                (inst.email && u.email && u.email.toLowerCase().trim() === inst.email.toLowerCase().trim()) ||
                                (inst.name && u.institutionName && u.institutionName.toLowerCase().trim() === inst.name.toLowerCase().trim())
                            );
                            const displayEmail = inst.email || adminUser?.email || '-';
                            const displayPassword = inst.password || (adminUser as any)?.password || '';
                            const instPartners = partners.filter((p: any) => p.institutionId === inst.id);
                            const partnerCount = instPartners.length;
                            const isInstPassRevealed = showPasswordMap[`inst_${inst.id}`] !== undefined ? showPasswordMap[`inst_${inst.id}`] : true;

                            return (
                              <tr key={inst.id} className="hover:bg-stone-50/60 transition-colors">
                                <td className="px-6 py-4">
                                  <p className="text-sm font-bold text-stone-900">{inst.name}</p>
                                  <p className="text-[10px] text-stone-400 font-mono mt-0.5">ID: {inst.id.slice(0, 8)}...</p>
                                </td>
                                <td className="px-6 py-4 text-xs text-stone-600 capitalize">
                                  {inst.type === 'school' ? 'Sekolah' : inst.type || '-'}
                                </td>
                                <td className="px-6 py-4">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-semibold text-stone-800">{displayEmail}</span>
                                    {displayEmail !== '-' && (
                                      <button
                                        onClick={() => copyToClipboard(displayEmail, `inst_email_${inst.id}`, 'Email')}
                                        className="p-1 text-stone-400 hover:text-stone-700 transition-colors"
                                        title="Salin Email"
                                      >
                                        {copiedKey === `inst_email_${inst.id}` ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                                      </button>
                                    )}
                                  </div>
                                </td>
                                <td className="px-6 py-4">
                                  {displayPassword ? (
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <code className="text-xs font-mono bg-amber-50 font-bold px-2.5 py-1 rounded-lg border border-amber-200 text-amber-900">
                                        {isInstPassRevealed ? displayPassword : '••••••••'}
                                      </code>
                                      <button
                                        onClick={() => toggleShowPassword(`inst_${inst.id}`)}
                                        className="p-1 text-stone-400 hover:text-stone-700 transition-colors"
                                        title={isInstPassRevealed ? "Sembunyikan" : "Tampilkan"}
                                      >
                                        {isInstPassRevealed ? <EyeOff size={13} /> : <Eye size={13} />}
                                      </button>
                                      <button
                                        onClick={() => copyToClipboard(displayPassword, `inst_pass_${inst.id}`, 'Password')}
                                        className="p-1 text-stone-400 hover:text-stone-700 transition-colors"
                                        title="Salin Password"
                                      >
                                        {copiedKey === `inst_pass_${inst.id}` ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                                      </button>
                                      <button
                                        onClick={() => handleOpenSetInstPassword(inst, displayPassword)}
                                        className="p-1 text-stone-400 hover:text-amber-600 transition-colors"
                                        title="Ubah Password"
                                      >
                                        <KeyRound size={12} />
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      onClick={() => handleOpenSetInstPassword(inst, '')}
                                      className="px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-amber-800 rounded-lg text-[11px] font-bold border border-amber-300 flex items-center gap-1 transition-all"
                                    >
                                      <KeyRound size={12} />
                                      <span>+ Atur Password</span>
                                    </button>
                                  )}
                                </td>
                                <td className="px-6 py-4">
                                  <span
                                    className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-wider border ${
                                      inst.approvalStatus === 'approved'
                                        ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                                        : inst.approvalStatus === 'rejected'
                                        ? 'bg-rose-100 text-rose-700 border-rose-200'
                                        : 'bg-amber-100 text-amber-700 border-amber-200'
                                    }`}
                                  >
                                    {inst.approvalStatus === 'approved'
                                      ? 'Disetujui'
                                      : inst.approvalStatus === 'rejected'
                                      ? 'Ditolak'
                                      : 'Menunggu'}
                                  </span>
                                </td>
                                <td className="px-6 py-4">
                                  <span
                                    className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-wider border ${
                                      inst.status === 'active'
                                        ? 'bg-blue-100 text-blue-700 border-blue-200'
                                        : 'bg-stone-100 text-stone-600 border-stone-200'
                                    }`}
                                  >
                                    {inst.status === 'active' ? 'Aktif' : inst.status || 'Pending'}
                                  </span>
                                </td>
                                <td className="px-6 py-4 text-center">
                                  {partnerCount > 0 ? (
                                    <button
                                      onClick={() => setSelectedInstPartners(inst)}
                                      className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-bold border border-blue-200 inline-flex items-center gap-1.5 transition-all shadow-xs"
                                      title="Lihat daftar partner bank sampah institusi ini"
                                    >
                                      <Recycle size={13} className="text-blue-600" />
                                      <span>{partnerCount} Bank Sampah</span>
                                      <ChevronRight size={13} />
                                    </button>
                                  ) : (
                                    <span className="text-stone-400 text-xs italic">0 Partner</span>
                                  )}
                                </td>
                                <td className="px-6 py-4 text-right">
                                  <div className="flex items-center justify-end gap-2 flex-wrap">
                                    {inst.approvalStatus === 'pending' && (
                                      <>
                                        <button
                                          onClick={async () => {
                                            try {
                                              await updateDoc(doc(db, 'institutions', inst.id), {
                                                approvalStatus: 'approved',
                                                status: 'active'
                                              });
                                              if (adminUser) {
                                                const notifs = [...(adminUser.notifications || [])];
                                                notifs.unshift({
                                                  id: Math.random().toString(36).substr(2, 9),
                                                  title: 'Institusi Disetujui! 🎉',
                                                  message: `Institusi "${inst.name}" Anda telah disetujui. Anda sekarang bisa login sebagai Institution Admin.`,
                                                  date: new Date().toLocaleString('id-ID'),
                                                  type: 'success',
                                                  isRead: false
                                                });
                                                await updateDoc(doc(db, 'users', (adminUser as any).id || (adminUser as any).uid), {
                                                  notifications: notifs
                                                });
                                              }
                                              alert(`✅ Institusi "${inst.name}" berhasil disetujui!`);
                                            } catch (e) {
                                              console.error('Gagal menyetujui institusi:', e);
                                              alert('Gagal menyetujui institusi.');
                                            }
                                          }}
                                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[10px] font-black uppercase tracking-wider transition-all active:scale-95 shadow-sm"
                                        >
                                          Approve
                                        </button>
                                        <button
                                          onClick={async () => {
                                            const reason = prompt(`Alasan penolakan untuk "${inst.name}":`) || 'Tidak memenuhi kriteria';
                                            try {
                                              await updateDoc(doc(db, 'institutions', inst.id), {
                                                approvalStatus: 'rejected',
                                                status: 'suspended'
                                              });
                                              if (adminUser) {
                                                const notifs = [...(adminUser.notifications || [])];
                                                notifs.unshift({
                                                  id: Math.random().toString(36).substr(2, 9),
                                                  title: 'Institusi Ditolak',
                                                  message: `Institusi "${inst.name}" ditolak oleh Admin. Alasan: ${reason}`,
                                                  date: new Date().toLocaleString('id-ID'),
                                                  type: 'warning',
                                                  isRead: false
                                                });
                                                await updateDoc(doc(db, 'users', (adminUser as any).id || (adminUser as any).uid), {
                                                  notifications: notifs
                                                });
                                              }
                                              alert(`❌ Institusi "${inst.name}" ditolak.`);
                                            } catch (e) {
                                              console.error('Gagal menolak institusi:', e);
                                              alert('Gagal menolak institusi.');
                                            }
                                          }}
                                          className="px-3 py-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-xl text-[10px] font-black uppercase tracking-wider border border-rose-200 transition-all active:scale-95"
                                        >
                                          Tolak
                                        </button>
                                      </>
                                    )}

                                    {inst.approvalStatus === 'approved' && (
                                      <button
                                        onClick={async () => {
                                          const nextStatus = inst.status === 'active' ? 'suspended' : 'active';
                                          try {
                                            await updateDoc(doc(db, 'institutions', inst.id), { status: nextStatus });
                                            alert(`Status institusi "${inst.name}" diubah menjadi: ${nextStatus}`);
                                          } catch (e) {
                                            console.error('Gagal ubah status institusi:', e);
                                            alert('Gagal mengubah status institusi.');
                                          }
                                        }}
                                        className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-all active:scale-95 ${
                                          inst.status === 'active'
                                            ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                                            : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                        }`}
                                      >
                                        {inst.status === 'active' ? 'Suspend' : 'Aktifkan'}
                                      </button>
                                    )}

                                    <button
                                      onClick={async () => {
                                        if (window.confirm(`Hapus institusi "${inst.name}" secara permanen?`)) {
                                          try {
                                            await deleteDoc(doc(db, 'institutions', inst.id));
                                            alert(`Institusi "${inst.name}" berhasil dihapus.`);
                                          } catch (e) {
                                            console.error('Gagal hapus institusi:', e);
                                            alert('Gagal menghapus institusi.');
                                          }
                                        }
                                      }}
                                      className="p-1.5 text-stone-400 hover:text-rose-600 rounded-lg transition-colors"
                                      title="Hapus Institusi"
                                    >
                                      <Trash2 size={15} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'flagged_txs' && (
              <motion.div
                key="flagged_txs"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-white rounded-[48px] border border-stone-100 shadow-xl overflow-hidden"
              >
                {transactions.filter(t => t.status === 'flagged' || t.status === 'flagged_offline').length === 0 ? (
                  <div className="p-16 text-center text-stone-500">
                    <p className="text-xl font-bold mb-2">Tidak ada transaksi flagged</p>
                    <p className="text-sm text-stone-400">Semua transaksi berjalan lancar tanpa terdeteksi anomali.</p>
                  </div>
                ) : (
                  <table className="w-full text-left">
                    <thead className="bg-stone-50/80 border-b border-stone-100">
                      <tr>
                        <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest">Detail Transaksi</th>
                        <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest">Token User</th>
                        <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest">Kategori & Berat</th>
                        <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest">Alasan Flagging</th>
                        <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest">Bukti Foto</th>
                        <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-50">
                      {transactions.filter(t => t.status === 'flagged' || t.status === 'flagged_offline').map(t => {
                        const review = reviews.find(r => r.txId === t.id);
                        return (
                          <tr key={t.id} className="hover:bg-stone-50/50 transition-colors">
                            <td className="px-8 py-6">
                              <div>
                                <p className="font-bold text-stone-900 leading-tight">Tx ID: {t.id}</p>
                                <p className="text-xs text-stone-400 mt-1">{t.createdAt ? new Date(t.createdAt).toLocaleString() : '-'}</p>
                              </div>
                            </td>
                            <td className="px-8 py-6">
                              <span className="font-mono text-sm bg-stone-100 px-3 py-1.5 rounded-lg">{t.userToken}</span>
                            </td>
                            <td className="px-8 py-6">
                              <p className="text-sm font-bold text-stone-800">{t.category}</p>
                              <p className="text-xs text-stone-500 font-medium">{t.weight} kg</p>
                            </td>
                            <td className="px-8 py-6">
                              <span className="text-xs font-bold text-red-600 bg-red-50 border border-red-200 px-3 py-1.5 rounded-full flex items-center gap-1.5 w-fit">
                                <AlertTriangle size={12} />
                                {review?.reason || (t.weight > 50 ? 'Berat melebihi 50kg' : 'Frekuensi transaksi tinggi')}
                              </span>
                            </td>
                            <td className="px-8 py-6">
                              {t.photoUrl ? (
                                <button onClick={() => setSelectedPhotoPreview({ image: t.photoUrl, user: t.userToken || 'User', title: `Bukti Transaksi ${t.id}`, date: t.createdAt ? new Date(t.createdAt).toLocaleString() : undefined })} className="text-emerald-600 hover:text-emerald-800 font-bold text-xs underline">Lihat Foto</button>
                              ) : (
                                <span className="text-stone-400 text-xs italic">Tanpa foto</span>
                              )}
                            </td>
                            <td className="px-8 py-6 text-right space-x-2">
                              <button
                                onClick={() => {
                                  if (window.confirm(`Setujui transaksi ini dan kirimkan poin ke user?`)) {
                                    handleApproveFlagged(t.id, t.userToken, t.category, t.weight, t.partnerUid);
                                  }
                                }}
                                className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition-all shadow-sm"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => {
                                  handleRejectFlagged(t.id, t.userToken, t.category, t.weight, t.partnerUid);
                                }}
                                className="px-4 py-2 bg-red-100 text-red-600 rounded-xl text-xs font-bold hover:bg-red-200 transition-all shadow-sm"
                              >
                              Reject
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    </tbody>
                  </table>
                )}
              </motion.div>
            )}

            {activeTab === 'deposits' && (
              <motion.div
                key="activity"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                {manualDeposits.length === 0 && (
                  <div className="text-center py-32 bg-white rounded-[48px] border border-stone-100 shadow-sm">
                    <div className="w-24 h-24 bg-emerald-50 rounded-[40px] flex items-center justify-center mx-auto mb-6">
                      <CheckCircle className="text-emerald-200" size={64} />
                    </div>
                    <h3 className="text-xl font-display font-bold text-stone-900 mb-2">Belum ada setoran manual</h3>
                    <p className="text-stone-400 text-sm max-w-xs mx-auto">Pengguna belum mengajukan setoran manual atau data belum tercatat.</p>
                  </div>
                )}
                {manualDeposits.filter(d => d.status === 'Pending').length > 0 && (
                  <div className="space-y-4">
                    <div className="text-sm font-black uppercase tracking-widest text-amber-600">Permintaan Setoran Menunggu</div>
                    {manualDeposits.filter(d => d.status === 'Pending').map(d => (
                      <div key={d.id} className="bg-white p-8 rounded-[48px] border border-stone-100 shadow-xl flex flex-col md:flex-row gap-10">
                        <div className="w-full md:w-64 h-64 bg-stone-100 rounded-4xl overflow-hidden shrink-0 border-4 border-white shadow-inner">
                          {d.image ? (
                            <button onClick={() => setSelectedPhotoPreview({ image: d.image || '', user: d.displayName || d.userEmail || 'User', title: 'Bukti Setoran Manual', date: d.date })} className="w-full h-full block focus:outline-none">
                              <img src={d.image} alt="Waste Proof" className="w-full h-full object-cover" />
                            </button>
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-stone-300 bg-stone-50">
                              <ImageIcon size={64} className="mb-4 opacity-20" />
                              <p className="text-[10px] font-black uppercase tracking-widest">Tanpa Foto</p>
                            </div>
                          )}
                        </div>
                        <div className="flex-1 flex flex-col">
                          <div className="flex justify-between items-start mb-8">
                            <div>
                              <div className="flex items-center gap-2 mb-2">
                                <span className="w-2 h-2 bg-amber-500 rounded-full animate-pulse" />
                                <p className="text-[10px] font-black text-amber-600 uppercase tracking-widest">Menunggu Verifikasi</p>
                              </div>
                              <h3 className="text-2xl font-display font-bold text-stone-900 mb-1">{d.displayName || 'User'}</h3>
                              <p className="text-xs text-stone-400 font-medium">{d.userEmail}</p>
                            </div>
                            <div className="text-right">
                              <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1">Diajukan Pada</p>
                              <p className="text-sm font-bold text-stone-700">{d.date}</p>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-6 mb-10">
                            <div className="bg-stone-50 p-6 rounded-[28px] border border-stone-100">
                              <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                                <MapPin size={12} className="text-blue-500" />
                                Lokasi TPA/TPU
                              </p>
                              <p className="text-base font-bold text-stone-800 leading-tight">{d.location || 'Lokasi tidak disertakan'}</p>
                            </div>
                            <div className="bg-emerald-50 p-6 rounded-[28px] border border-emerald-100">
                              <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-3 flex items-center gap-2">
                                <Coins size={12} className="text-amber-500" />
                                Imbalan Poin
                              </p>
                              <p className="text-2xl font-display font-black text-emerald-700">+{d.totalPoints?.toLocaleString()} NP</p>
                            </div>
                          </div>

                          <div className="flex gap-4 mt-auto">
                            <button
                              onClick={() => handleAction(d.userUid!, 'approve_deposit', d.id)}
                              className="flex-1 bg-emerald-600 text-white font-black text-xs uppercase tracking-widest py-5 rounded-3xl hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 active:scale-95 flex items-center justify-center gap-3"
                            >
                              <CheckCircle size={20} />
                              Setujui & Kirim Poin
                            </button>
                            <button
                              onClick={() => handleAction(d.userUid!, 'reject_deposit', d.id)}
                              className="px-8 bg-red-50 text-red-600 font-black text-xs uppercase tracking-widest py-5 rounded-3xl hover:bg-red-100 transition-all active:scale-95 flex items-center justify-center gap-3"
                            >
                              <XCircle size={20} />
                              Tolak
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {manualDeposits.filter(d => d.status !== 'Pending').length > 0 && (
                  <div className="bg-white rounded-[48px] border border-stone-100 shadow-sm p-8">
                    <h3 className="text-xl font-display font-bold text-stone-900 mb-6">Riwayat Setoran Manual</h3>
                    <div className="space-y-4">
                      {manualDeposits.filter(d => d.status !== 'Pending').sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(d => (
                        <div key={d.id} className="flex items-center justify-between p-6 rounded-[28px] bg-stone-50 border border-stone-100 hover:bg-white hover:shadow-md transition-all">
                          <div className="flex items-center gap-6">
                            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-inner ${
                              d.status === 'Approved' ? 'bg-emerald-100 text-emerald-600' :
                              d.status === 'Rejected' ? 'bg-red-100 text-red-600' :
                              'bg-stone-200 text-stone-500'
                            }`}>
                              {d.status === 'Approved' ? <CheckCircle size={24} /> :
                               d.status === 'Rejected' ? <XCircle size={24} /> :
                               <Clock size={24} />}
                            </div>
                            <div>
                              <h4 className="font-bold text-stone-900 text-base mb-1">{d.displayName || 'User'}</h4>
                              <p className="text-xs text-stone-500 font-medium">{d.userEmail} • {d.date}</p>
                              <p className="text-xs font-bold text-stone-400 mt-1">{d.location || 'Lokasi tidak tersedia'}</p>
                              {d.items && d.items.length > 0 && (
                                <p className="text-xs text-stone-400 mt-0.5">{d.items.map((i: any) => `${i.category} (${i.weight}kg)`).join(', ')}</p>
                              )}
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-display font-black text-lg text-stone-900">{d.totalWeight?.toFixed(1)} kg</p>
                            <p className={`text-sm font-bold mt-1 ${
                              d.status === 'Approved' ? 'text-emerald-600' :
                              d.status === 'Rejected' ? 'text-red-500' :
                              'text-stone-400'
                            }`}>
                              {d.status === 'Approved' ? `+${d.totalPoints?.toLocaleString()} NP` : d.status}
                            </p>
                            {d.image && (
                              <button onClick={() => setSelectedPhotoPreview({ image: d.image || '', user: d.displayName || d.userEmail || 'User', title: 'Riwayat Bukti Setoran', date: d.date })} className="text-[10px] uppercase font-black tracking-widest text-emerald-600 underline mt-1 block">Lihat Bukti</button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'claims' && (
              <motion.div
                key="claims"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="grid gap-6"
              >
                {allClaims.length === 0 && (
                  <div className="text-center py-32 bg-white rounded-[48px] border border-stone-100 shadow-sm col-span-full">
                    <div className="w-24 h-24 bg-blue-50 rounded-[40px] flex items-center justify-center mx-auto mb-6">
                      <Award className="text-blue-200" size={64} />
                    </div>
                    <h3 className="text-xl font-display font-bold text-stone-900 mb-2">Belum Ada Klaim</h3>
                    <p className="text-stone-400 text-sm max-w-xs mx-auto">Pengguna belum mengajukan klaim hadiah atau data belum tersedia di dashboard admin.</p>
                  </div>
                )}
                {allClaims.filter(c => c.status === 'Pending').length > 0 && (
                  <div className="space-y-4">
                    <div className="text-sm font-black uppercase tracking-widest text-amber-600">Klaim Menunggu</div>
                    {allClaims.filter(c => c.status === 'Pending').map(c => (
                      <div key={c.id} className="bg-white p-8 rounded-[40px] border border-stone-100 shadow-xl flex items-center justify-between">
                        <div className="flex items-center gap-8">
                          <div className="w-20 h-20 bg-emerald-50 rounded-[28px] flex items-center justify-center text-emerald-600 border border-emerald-100">
                            <Award size={40} />
                          </div>
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded-md text-[8px] font-black uppercase tracking-widest">Reward Claim</span>
                              <span className="text-[10px] text-stone-400 font-bold">{c.date}</span>
                            </div>
                            <h3 className="text-2xl font-display font-bold text-stone-900 mb-1">{c.title}</h3>
                            <div className="flex items-center gap-2">
                              <p className="text-xs text-stone-500 font-medium">Oleh: <span className="text-stone-800 font-bold">{c.displayName || c.userEmail}</span></p>
                              <span className="text-stone-300">|</span>
                              <p className="text-xs text-stone-500 font-medium">{c.userEmail}</p>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-10">
                          <div className="text-right">
                            <p className="text-[10px] text-stone-400 uppercase font-black tracking-widest mb-1">Harga Poin</p>
                            <p className="text-2xl font-display font-black text-red-500">-{c.points?.toLocaleString()} NP</p>
                          </div>
                          <div className="flex gap-3">
                            <button
                              onClick={() => handleAction(c.userUid!, 'approve_claim', c.id)}
                              className="p-5 bg-emerald-600 text-white rounded-3xl hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 active:scale-95"
                              title="Selesaikan Klaim"
                            >
                              <CheckCircle size={24} />
                            </button>
                            <button
                              onClick={() => handleAction(c.userUid!, 'reject_claim', c.id)}
                              className="p-5 bg-red-50 text-red-600 rounded-3xl hover:bg-red-100 transition-all active:scale-95"
                              title="Tolak Klaim"
                            >
                              <XCircle size={24} />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {allClaims.filter(c => c.status !== 'Pending').length > 0 && (
                  <div className="bg-white rounded-[48px] border border-stone-100 shadow-sm p-8">
                    <h3 className="text-xl font-display font-bold text-stone-900 mb-6">Riwayat Klaim</h3>
                    <div className="space-y-4">
                      {allClaims.filter(c => c.status !== 'Pending').map(c => (
                        <div key={c.id} className="p-6 rounded-3xl border border-stone-100 bg-stone-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                          <div>
                            <p className="text-[10px] font-black uppercase tracking-widest text-stone-400">{c.displayName || c.userEmail}</p>
                            <h4 className="font-bold text-stone-900">{c.title}</h4>
                            <p className="text-xs text-stone-500 mt-1">{c.date}</p>
                          </div>
                          <div className="text-right">
                            <p className={`text-sm font-black uppercase tracking-widest ${c.status === 'Success' ? 'text-emerald-600' : 'text-red-600'}`}>{c.status}</p>
                            <p className="text-xl font-display font-black text-stone-900 mt-2">-{c.points} NP</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'partner_activity' && (
              <motion.div
                key="partner-activity"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-white rounded-[48px] border border-stone-100 shadow-xl overflow-hidden"
              >
                {partnerActivityRows.length === 0 ? (
                  <div className="p-16 text-center">
                    <Activity size={48} className="text-stone-200 mx-auto mb-4" />
                    <p className="text-stone-400 font-bold">Belum ada aktivitas bank sampah.</p>
                    <p className="text-stone-400 text-xs mt-2">Transaksi partner akan tampil saat user mengajukan setoran atau petugas mencatat transaksi.</p>
                  </div>
                ) : (
                  <table className="w-full text-left">
                    <thead className="bg-stone-50/80 border-b border-stone-100">
                      <tr>
                        <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest">Bank Sampah</th>
                        <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest">Pengguna</th>
                        <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest">Setoran</th>
                        <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest">Bukti</th>
                        <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest">Tanggal</th>
                        <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-50">
                      {partnerActivityRows.map((item) => {
                        const normalizedStatus = String(item.status || '').toLowerCase();
                        const proofUrl = normalizePhotoUrl(item.image || '');
                        const isApproved = normalizedStatus === 'approved';
                        const isRejected = normalizedStatus === 'rejected';
                        const isFlagged = normalizedStatus.includes('flagged');
                        const isPending = normalizedStatus.includes('pending');
                        return (
                          <tr key={item.id} className="hover:bg-stone-50/50 transition-colors">
                            <td className="px-8 py-5">
                              <p className="font-bold text-stone-800 text-sm">{item.partnerName}</p>
                              <p className="text-[10px] text-stone-400">{item.partnerEmail || 'Mitra terdaftar'}</p>
                            </td>
                            <td className="px-8 py-5">
                              <p className="font-bold text-stone-800 text-sm">{item.userName}</p>
                              <p className="text-[10px] text-stone-400">{item.userEmail}</p>
                            </td>
                            <td className="px-8 py-5">
                              <p className="font-display font-black text-lg text-stone-900">{Number(item.totalWeight || 0).toFixed(1)} kg</p>
                              <p className="text-xs text-stone-500 font-medium mt-1">
                                {item.items.map((i: any) => `${i.category || i.name} (${i.weight}kg)`).join(', ')}
                              </p>
                              <p className="text-xs font-black text-emerald-600 mt-1">+{Number(item.totalPoints || 0).toLocaleString()} NP</p>
                              {item.reason && (
                                <p className="text-[10px] text-red-500 font-bold mt-1">{item.reason}</p>
                              )}
                            </td>
                            <td className="px-8 py-5">
                              {item.image ? (
                                <button onClick={() => setSelectedPhotoPreview({ image: item.image, user: item.userName || item.userEmail || 'User', title: 'Bukti Setoran Bank Sampah', date: item.date ? new Date(item.date).toLocaleString('id-ID') : undefined })} className="inline-block group/thumb">
                                  <img
                                    src={proofUrl}
                                    alt="Bukti Setoran Bank Sampah"
                                    className="w-12 h-12 object-cover rounded-xl border border-stone-200 group-hover/thumb:scale-110 group-hover/thumb:shadow-md transition-all duration-200"
                                  />
                                </button>
                              ) : (
                                <span className="text-stone-300 text-xs italic">Tanpa foto</span>
                              )}
                            </td>
                            <td className="px-8 py-5">
                              <p className="text-xs text-stone-500 font-medium">
                                {item.date ? new Date(item.date).toLocaleString('id-ID') : '-'}
                              </p>
                            </td>
                            <td className="px-8 py-5">
                              <span className={`px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest ${
                                isApproved ? 'bg-emerald-100 text-emerald-700' :
                                isRejected ? 'bg-red-100 text-red-600' :
                                isFlagged ? 'bg-orange-100 text-orange-700' :
                                isPending ? 'bg-amber-100 text-amber-700' :
                                'bg-stone-100 text-stone-600'
                              }`}>
                                {isApproved ? 'Diterima' :
                                 isRejected ? 'Ditolak' :
                                 isFlagged ? 'Flagged' :
                                 isPending ? 'Menunggu' : item.status}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </motion.div>
            )}

            {activeTab === 'activity' && (
              <motion.div
                key="activity-all"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-6"
              >
                {/* Header & Quick Stats */}
                <div className="bg-white rounded-3xl p-6 border border-stone-200/80 shadow-xs">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full border border-emerald-200">
                          Audit Trail & Timeline
                        </span>
                        <span className="text-xs text-stone-400">· Real-time Sync</span>
                      </div>
                      <h2 className="text-xl font-display font-black text-stone-900">Semua Aktivitas Ekosistem</h2>
                      <p className="text-xs text-stone-500">Rekap riwayat seluruh aktivitas: Scan AI, Setoran Fisik, Misi Lingkungan, dan Penukaran Hadiah.</p>
                    </div>

                    {/* Quick Metric Pills */}
                    <div className="flex flex-wrap gap-2">
                      <div className="bg-stone-50 px-3.5 py-2 rounded-2xl border border-stone-200/70 text-center">
                        <p className="text-[10px] font-bold text-stone-400 uppercase">Total Log</p>
                        <p className="text-base font-display font-black text-stone-800">{allActivities.length}</p>
                      </div>
                      <div className="bg-blue-50 px-3.5 py-2 rounded-2xl border border-blue-100 text-center">
                        <p className="text-[10px] font-bold text-blue-500 uppercase">Scan AI</p>
                        <p className="text-base font-display font-black text-blue-700">
                          {allActivities.filter(a => a.type === 'Scan AI').length}
                        </p>
                      </div>
                      <div className="bg-emerald-50 px-3.5 py-2 rounded-2xl border border-emerald-100 text-center">
                        <p className="text-[10px] font-bold text-emerald-600 uppercase">Setoran</p>
                        <p className="text-base font-display font-black text-emerald-800">
                          {allActivities.filter(a => a.type === 'Setoran TPA' || (a.type as any) === 'Setoran Mitra').length}
                        </p>
                      </div>
                      <div className="bg-purple-50 px-3.5 py-2 rounded-2xl border border-purple-100 text-center">
                        <p className="text-[10px] font-bold text-purple-600 uppercase">Misi / Quiz</p>
                        <p className="text-base font-display font-black text-purple-800">
                          {allActivities.filter(a => (a.type as any) === 'Misi Lingkungan' || (a.type as any) === 'Quiz Komunitas').length}
                        </p>
                      </div>
                      <div className="bg-amber-50 px-3.5 py-2 rounded-2xl border border-amber-200 text-center">
                        <p className="text-[10px] font-bold text-amber-600 uppercase">Reward Juara</p>
                        <p className="text-base font-display font-black text-amber-800">
                          {allActivities.filter(a => a.type === 'Hadiah Juara' || Boolean((a as any).isLeaderboardBadge)).length}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Filter & Search Bar */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-stone-100">
                    {/* Search Input */}
                    <div className="relative flex-1 max-w-md">
                      <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                      <input
                        type="text"
                        value={activitySearchQuery}
                        onChange={(e) => setActivitySearchQuery(e.target.value)}
                        placeholder="Cari user, email, nama sampah, atau mitra..."
                        className="w-full pl-10 pr-8 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm font-medium focus:outline-none focus:border-emerald-500 focus:bg-white transition-all"
                      />
                      {activitySearchQuery && (
                        <button
                          onClick={() => setActivitySearchQuery('')}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 text-xs cursor-pointer"
                        >
                          ✕
                        </button>
                      )}
                    </div>

                    {/* Filter Pills */}
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                      {[
                        { id: 'all', label: 'Semua' },
                        { id: 'scan', label: 'Scan AI' },
                        { id: 'deposit', label: 'Setoran' },
                        { id: 'mission', label: 'Misi & Quiz' },
                        { id: 'leaderboard_reward', label: 'Reward Leaderboard' }
                      ].map((f) => (
                        <button
                          key={f.id}
                          onClick={() => setActivityFilter(f.id as any)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                            activityFilter === f.id
                              ? 'bg-stone-900 text-white shadow-xs'
                              : 'bg-stone-100 text-stone-600 hover:bg-stone-200 hover:text-stone-900'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Activities Table Card */}
                <div className="bg-white rounded-3xl border border-stone-200/80 shadow-xs overflow-hidden">
                  {filteredActivities.length === 0 ? (
                    <div className="p-16 text-center">
                      <BarChart3 size={48} className="text-stone-300 mx-auto mb-3" />
                      <p className="text-stone-700 font-bold text-base mb-1">Tidak ada aktivitas ditemukan</p>
                      <p className="text-stone-400 text-xs">Coba ubah kata kunci pencarian atau filter tipe aktivitas.</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead className="bg-stone-50 border-b border-stone-200/70">
                          <tr>
                            <th className="px-6 py-4 text-[10px] font-black text-stone-500 uppercase tracking-wider">Pengguna</th>
                            <th className="px-6 py-4 text-[10px] font-black text-stone-500 uppercase tracking-wider">Aktivitas</th>
                            {activityFilter !== 'leaderboard_reward' && (
                              <th className="px-6 py-4 text-[10px] font-black text-stone-500 uppercase tracking-wider">Bukti Foto / Visual</th>
                            )}
                            <th className="px-6 py-4 text-[10px] font-black text-stone-500 uppercase tracking-wider">Tanggal & Waktu</th>
                            <th className="px-6 py-4 text-[10px] font-black text-stone-500 uppercase tracking-wider">Mutasi Poin</th>
                            <th className="px-6 py-4 text-[10px] font-black text-stone-500 uppercase tracking-wider">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100 text-sm">
                          {filteredActivities.slice(0, 100).map((item, i) => {
                            const dateInfo = formatActivityDate(item.date);
                            const isOrganik = item.extra === 'Organik' || item.title?.toLowerCase().includes('banana') || item.title?.toLowerCase().includes('hotdog') || item.title?.toLowerCase().includes('buah') || item.title?.toLowerCase().includes('makanan');
                            const isPlastik = item.extra === 'Plastik' || item.title?.toLowerCase().includes('botol') || item.title?.toLowerCase().includes('bottle') || item.title?.toLowerCase().includes('bucket') || item.title?.toLowerCase().includes('pail');
                            const isKertas = item.extra === 'Kertas' || item.title?.toLowerCase().includes('buku') || item.title?.toLowerCase().includes('kardus') || item.title?.toLowerCase().includes('karton');
                            const isLogam = item.extra === 'Logam' || item.title?.toLowerCase().includes('logam') || item.title?.toLowerCase().includes('kaleng') || item.title?.toLowerCase().includes('besi');

                            return (
                              <tr key={`${item.id}-${i}`} className="hover:bg-stone-50/80 transition-colors">
                                {/* Pengguna */}
                                <td className="px-6 py-4">
                                  <div className="flex items-center gap-2.5">
                                    <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center shrink-0 uppercase">
                                      {(item.displayName || item.userEmail || 'U').substring(0, 2)}
                                    </div>
                                    <div className="min-w-0">
                                      <p className="font-bold text-stone-900 text-xs sm:text-sm truncate max-w-[180px]">{item.displayName || item.userEmail}</p>
                                      <p className="text-[10px] text-stone-400 truncate max-w-[180px]">{item.userEmail}</p>
                                    </div>
                                  </div>
                                </td>

                                {/* Aktivitas */}
                                <td className="px-6 py-4">
                                  <div className="flex items-center gap-3">
                                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                                      item.type === 'Scan AI' ? 'bg-blue-50 text-blue-600' :
                                      item.type === 'Setoran TPA' || (item.type as any) === 'Setoran Mitra' ? 'bg-emerald-50 text-emerald-600' :
                                      (item.type as any) === 'Misi Lingkungan' || (item.type as any) === 'Quiz Komunitas' ? 'bg-purple-50 text-purple-600' :
                                      (item.type as any) === 'Hadiah Juara' ? 'bg-amber-50 text-amber-600 border border-amber-200 shadow-xs' :
                                      'bg-amber-50 text-amber-600'
                                    }`}>
                                      {item.type === 'Scan AI' ? <Camera size={16} /> :
                                       item.type === 'Setoran TPA' || (item.type as any) === 'Setoran Mitra' ? <Recycle size={16} /> :
                                       (item.type as any) === 'Misi Lingkungan' || (item.type as any) === 'Quiz Komunitas' ? <Sparkles size={16} /> :
                                       (item.type as any) === 'Hadiah Juara' ? <Award size={17} className="text-amber-500 animate-pulse" /> :
                                       <Award size={16} />}
                                    </div>
                                    <div className="min-w-0">
                                      <span className={`text-[9px] font-black uppercase tracking-widest block ${
                                        (item.type as any) === 'Hadiah Juara' ? 'text-amber-600' : 'text-stone-400'
                                      }`}>{item.type}</span>
                                      <p className="font-bold text-stone-900 text-xs sm:text-sm truncate max-w-[200px]">{item.title}</p>
                                      {item.extra && (
                                        <p className="text-[10px] text-stone-500 font-medium truncate max-w-[200px]">{item.extra}</p>
                                      )}
                                    </div>
                                  </div>
                                </td>

                                {/* Bukti Foto / Visual — hanya tampil jika bukan tab reward leaderboard */}
                                {activityFilter !== 'leaderboard_reward' && (
                                  <td className="px-6 py-4">
                                    {(item as any).isLeaderboardBadge || (item.type as any) === 'Hadiah Juara' ? (
                                      <div className="flex items-center gap-1.5" title="Medali Penghargaan Juara Papan Peringkat">
                                        <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0 shadow-xs">
                                          <Award size={18} className="text-amber-500" />
                                        </div>
                                        <span className="text-[9px] font-black uppercase tracking-wider text-amber-800 bg-amber-100/80 px-2 py-0.5 rounded-md border border-amber-200">
                                          Medali Juara
                                        </span>
                                      </div>
                                    ) : item.image && item.image !== 'leaderboard_reward_badge' ? (
                                      <button
                                        onClick={() => setSelectedPhotoPreview({
                                          image: item.image || '',
                                          user: item.displayName || item.userEmail || 'User',
                                          title: item.title || item.type,
                                          date: item.date
                                        })}
                                        className="inline-block group/thumb cursor-pointer"
                                        title="Klik untuk memperbesar foto bukti"
                                      >
                                        <img
                                          src={normalizePhotoUrl(item.image)}
                                          alt="Bukti Foto"
                                          onError={(e) => {
                                            (e.target as HTMLElement).style.display = 'none';
                                          }}
                                          className="w-11 h-11 object-cover rounded-xl border-2 border-stone-200 group-hover/thumb:border-emerald-500 group-hover/thumb:scale-110 shadow-xs transition-all duration-200"
                                        />
                                      </button>
                                    ) : (
                                      <div className="flex items-center gap-1.5" title={item.type === 'Scan AI' ? 'Data arsip scan AI (foto kompresi lama tidak disimpan)' : 'Data tersimpan tanpa lampiran foto'}>
                                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                                          isOrganik ? 'bg-emerald-50 border-emerald-200 text-emerald-600' :
                                          isPlastik ? 'bg-blue-50 border-blue-200 text-blue-600' :
                                          isKertas ? 'bg-amber-50 border-amber-200 text-amber-600' :
                                          isLogam ? 'bg-slate-100 border-slate-200 text-slate-600' :
                                          'bg-stone-100 border-stone-200 text-stone-500'
                                        }`}>
                                          {isOrganik ? <Leaf size={15} /> :
                                           isPlastik ? <Recycle size={15} /> :
                                           isKertas ? <FileText size={15} /> :
                                           isLogam ? <Package size={15} /> :
                                           <Camera size={15} />}
                                        </div>
                                        <span className="text-[9px] font-bold text-stone-400 bg-stone-100 px-2 py-0.5 rounded-md">
                                          {item.type === 'Scan AI' ? 'Arsip AI' : 'Arsip'}
                                        </span>
                                      </div>
                                    )}
                                  </td>
                                )}

                                {/* Tanggal & Waktu */}
                                <td className="px-6 py-4">
                                  <p className="text-xs font-bold text-stone-800">{dateInfo.date}</p>
                                  {dateInfo.time && (
                                    <p className="text-[10px] text-stone-400 font-medium">{dateInfo.time}</p>
                                  )}
                                </td>

                                {/* Poin */}
                                <td className="px-6 py-4">
                                  <p className={`font-display font-black text-sm sm:text-base ${
                                    item.type === 'Klaim Hadiah' ? 'text-rose-500' : 'text-emerald-600'
                                  }`}>
                                    {item.type === 'Klaim Hadiah' ? '-' : '+'}{Math.abs(item.points || 0).toLocaleString()} NP
                                  </p>
                                </td>

                                {/* Status */}
                                <td className="px-6 py-4">
                                  <span className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider ${
                                    item.status === 'Success' || item.status === 'Approved' ? 'bg-emerald-100 text-emerald-800' :
                                    item.status === 'Pending' ? 'bg-amber-100 text-amber-800' :
                                    item.status === 'Rejected' ? 'bg-rose-100 text-rose-700' :
                                    'bg-blue-100 text-blue-800'
                                  }`}>
                                    {item.status === 'Success' || item.status === 'Approved' ? (
                                      (item.type as any) === 'Hadiah Juara' ? 'Diklaim' : 'Diterima'
                                    ) :
                                     item.status === 'Pending' ? 'Menunggu' :
                                     item.status === 'Rejected' ? 'Ditolak' : item.status}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Footer Table Info */}
                  <div className="p-4 bg-stone-50 border-t border-stone-100 flex items-center justify-between text-xs text-stone-500">
                    <span>Menampilkan {Math.min(filteredActivities.length, 100)} dari {filteredActivities.length} aktivitas</span>
                    <span className="text-[11px] text-stone-400">Urut berdasarkan tanggal & waktu terbaru</span>
                  </div>
                </div>
              </motion.div>
            )}
            {activeTab === 'missions' && (
              <motion.div
                key="missions"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                {/* Create Mission Form */}
                <div className="bg-white rounded-[48px] border border-stone-100 shadow-xl p-10">
                  <h3 className="text-xl font-display font-bold text-stone-900 mb-8 flex items-center gap-3">
                    <div className="w-10 h-10 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600">
                      <Plus size={20} />
                    </div>
                    Buat Misi Baru
                  </h3>
                  <div className="grid grid-cols-2 gap-6">
                    <div className="col-span-2">
                      <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Judul Misi</label>
                      <input
                        value={missionForm.title}
                        onChange={e => setMissionForm(p => ({ ...p, title: e.target.value }))}
                        placeholder="cth: Scan 3 Sampah Hari Ini"
                        className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Deskripsi</label>
                      <textarea
                        value={missionForm.description}
                        onChange={e => setMissionForm(p => ({ ...p, description: e.target.value }))}
                        placeholder="Jelaskan cara menyelesaikan misi ini..."
                        rows={2}
                        className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-medium text-stone-700 outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Tipe Misi</label>
                      <select
                        value={missionForm.type}
                        onChange={e => setMissionForm(p => ({ ...p, type: e.target.value }))}
                        className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-emerald-500"
                      >
                        <option value="scan">📷 Scan Sampah</option>
                        <option value="login">🔑 Login Harian</option>
                        <option value="read_article">📖 Baca Artikel</option>
                        <option value="photo_proof">📸 Upload Foto Bukti</option>
                        <option value="deposit">♻️ Setor Sampah</option>
                        <option value="quiz">🧠 Quiz Pengetahuan</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Target</label>
                      <input
                        type="number" min={1} max={10}
                        value={missionForm.target}
                        onChange={e => setMissionForm(p => ({ ...p, target: +e.target.value }))}
                        className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Reward (NP)</label>
                      <input
                        type="number" min={50} step={50}
                        value={missionForm.rewardPoints}
                        onChange={e => setMissionForm(p => ({ ...p, rewardPoints: +e.target.value }))}
                        className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    {/* Durasi baca — hanya untuk read_article */}
                    {missionForm.type === 'read_article' && (
                      <div className="col-span-2">
                        <div className="p-5 bg-purple-50 rounded-2xl border border-purple-100">
                          <label className="text-[10px] font-black text-purple-700 uppercase tracking-widest mb-3 flex items-center gap-2">
                            <Clock size={12} /> Durasi Baca Minimum (menit)
                          </label>
                          <div className="flex items-center gap-4">
                            <input
                              type="number" min={1} max={30}
                              value={missionForm.minReadMinutes}
                              onChange={e => setMissionForm(p => ({ ...p, minReadMinutes: +e.target.value }))}
                              className="w-28 px-5 py-4 bg-white border border-purple-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-purple-500 text-center text-xl"
                            />
                            <div className="flex-1">
                              <p className="text-xs font-bold text-purple-700">Tombol "Selesai Baca" baru muncul setelah user membaca selama {missionForm.minReadMinutes} menit.</p>
                              <p className="text-[10px] text-purple-500 mt-1">Rekomendasi: 2–5 menit untuk artikel pendek, 5–10 menit untuk artikel panjang.</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Form Input Soal & Jawaban Quiz — hanya untuk quiz */}
                    {missionForm.type === 'quiz' && (
                      <div className="col-span-2 space-y-6 p-6 bg-indigo-50/50 rounded-[32px] border border-indigo-100">
                        <div className="flex items-center justify-between border-b border-indigo-100 pb-4">
                          <h4 className="font-display font-bold text-indigo-900 text-sm flex items-center gap-2">
                            <span>🧠 Atur Pertanyaan & Kunci Jawaban</span>
                          </h4>
                          <button
                            type="button"
                            onClick={() => {
                              setQuizQuestions(p => [
                                ...p,
                                {
                                  id: 'q_' + Math.random().toString(36).substr(2, 9),
                                  question: '',
                                  options: { a: '', b: '', c: '', d: '' },
                                  correctAnswer: 'a',
                                  points: 10
                                } as any
                              ]);
                            }}
                            className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold text-xs hover:bg-indigo-700 transition-colors flex items-center gap-1.5"
                          >
                            <Plus size={14} /> Tambah Soal
                          </button>
                        </div>

                        {quizQuestions.map((q, idx) => (
                          <div key={q.id} className="p-5 bg-white rounded-2xl border border-indigo-100/50 space-y-4 shadow-sm relative">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-black text-indigo-600 uppercase tracking-widest bg-indigo-100/50 px-3 py-1 rounded-lg">
                                Soal #{idx + 1}
                              </span>
                              {quizQuestions.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setQuizQuestions(p => p.filter(item => item.id !== q.id));
                                  }}
                                  className="text-red-500 hover:text-red-700 text-xs font-bold flex items-center gap-1"
                                >
                                  <Trash2 size={14} /> Hapus Soal
                                </button>
                              )}
                            </div>

                            <div>
                              <label className="text-[9px] font-black text-stone-400 uppercase tracking-widest block mb-1">Pertanyaan / Soal</label>
                              <input
                                value={q.question}
                                onChange={e => {
                                  const text = e.target.value;
                                  setQuizQuestions(prev => prev.map(item => item.id === q.id ? { ...item, question: text } : item));
                                }}
                                placeholder="Tuliskan pertanyaan disini..."
                                className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl font-bold text-stone-800 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                              />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                              {(['a', 'b', 'c', 'd'] as const).map(opt => (
                                <div key={opt}>
                                  <label className="text-[9px] font-black text-stone-400 uppercase tracking-widest block mb-1">Pilihan {opt.toUpperCase()}</label>
                                  <input
                                    value={q.options[opt]}
                                    onChange={e => {
                                      const val = e.target.value;
                                      setQuizQuestions(prev => prev.map(item => item.id === q.id ? {
                                        ...item,
                                        options: { ...item.options, [opt]: val }
                                      } : item));
                                    }}
                                    placeholder={`Pilihan jawaban ${opt}...`}
                                    className="w-full px-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl font-medium text-stone-700 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                                  />
                                </div>
                              ))}
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="text-[9px] font-black text-stone-400 uppercase tracking-widest block mb-1">Kunci Jawaban</label>
                                <select
                                  value={q.correctAnswer}
                                  onChange={e => {
                                    const val = e.target.value as 'a' | 'b' | 'c' | 'd';
                                    setQuizQuestions(prev => prev.map(item => item.id === q.id ? { ...item, correctAnswer: val } : item));
                                  }}
                                  className="w-full px-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl font-bold text-stone-800 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                                >
                                  <option value="a">A</option>
                                  <option value="b">B</option>
                                  <option value="c">C</option>
                                  <option value="d">D</option>
                                </select>
                              </div>
                              <div>
                                <label className="text-[9px] font-black text-stone-400 uppercase tracking-widest block mb-1">Poin Soal ini</label>
                                <input
                                  type="number"
                                  value={(q as any).points || 10}
                                  onChange={e => {
                                    const val = parseInt(e.target.value) || 0;
                                    setQuizQuestions(prev => {
                                      const updated = prev.map(item => item.id === q.id ? { ...item, points: val } : item);
                                      const totalPoints = updated.reduce((acc, curr) => acc + ((curr as any).points || 0), 0);
                                      setMissionForm(prevForm => ({ ...prevForm, rewardPoints: totalPoints }));
                                      return updated;
                                    });
                                  }}
                                  className="w-full px-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl font-bold text-stone-800 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                                />
                              </div>
                            </div>
                          </div>
                        ))}

                        <div className="pt-4 border-t border-indigo-100">
                          <label className="text-[10px] font-black text-indigo-700 uppercase tracking-widest block mb-2 flex items-center gap-1">
                            <Clock size={12} /> Total Timer yang dibutuhkan (detik)
                          </label>
                          <input
                            type="number"
                            min={10}
                            value={quizTimeLimit}
                            onChange={e => setQuizTimeLimit(parseInt(e.target.value) || 300)}
                            className="w-full px-5 py-4 bg-white border border-indigo-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-indigo-500"
                            placeholder="cth: 300 (5 menit)"
                          />
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Mulai</label>
                      <input
                        type="datetime-local"
                        value={missionForm.launchAt}
                        onChange={e => setMissionForm(p => ({ ...p, launchAt: e.target.value }))}
                        className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Berakhir</label>
                      <input
                        type="datetime-local"
                        value={missionForm.expiresAt}
                        onChange={e => setMissionForm(p => ({ ...p, expiresAt: e.target.value }))}
                        className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>
                  <button
                    disabled={savingMission || !missionForm.title.trim()}
                    onClick={async () => {
                      setSavingMission(true);
                      try {
                        const { createMission } = await import('./services/missionService');
                        await createMission({
                          title: missionForm.title,
                          description: missionForm.description,
                          type: missionForm.type as any,
                          target: missionForm.target,
                          rewardPoints: missionForm.rewardPoints,
                          minReadMinutes: missionForm.type === 'read_article' ? missionForm.minReadMinutes : undefined,
                          questions: missionForm.type === 'quiz' ? quizQuestions : undefined,
                          timeLimitSeconds: missionForm.type === 'quiz' ? quizTimeLimit : undefined,
                          launchAt: new Date(missionForm.launchAt).toISOString(),
                          expiresAt: new Date(missionForm.expiresAt).toISOString(),
                          status: 'active',
                          createdAt: new Date().toISOString(),
                          icon: missionForm.type === 'quiz' ? '🧠' : '🎯',
                        });
                        setMissionForm(p => ({ ...p, title: '', description: '' }));
                        setQuizQuestions([
                          {
                            id: 'q_' + Math.random().toString(36).substr(2, 9),
                            question: '',
                            options: { a: '', b: '', c: '', d: '' },
                            correctAnswer: 'a',
                            points: 10
                          } as any
                        ]);
                        alert('Misi berhasil dibuat!');
                      } catch (e) {
                        alert('Gagal membuat misi.');
                      } finally {
                        setSavingMission(false);
                      }
                    }}
                    className="mt-8 w-full py-5 bg-emerald-600 text-white rounded-3xl font-black text-sm uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 disabled:opacity-30 flex items-center justify-center gap-3"
                  >
                    {savingMission ? <><Loader2 size={18} className="animate-spin" /> Menyimpan...</> : <><Plus size={18} /> Buat Misi</>}
                  </button>
                </div>

                {/* Mission List */}
                <div className="bg-white rounded-[48px] border border-stone-100 shadow-sm p-10">
                  <h3 className="text-xl font-display font-bold text-stone-900 mb-6">Daftar Misi ({missions.length})</h3>
                  {missions.length === 0 ? (
                    <div className="text-center py-16 text-stone-400">
                      <Sparkles size={48} className="mx-auto mb-4 opacity-20" />
                      <p className="font-bold">Belum ada misi dibuat.</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {missions.sort((a, b) => b.createdAt?.localeCompare(a.createdAt || '') || 0).map((m: any) => (
                        <div key={m.id} className="p-6 rounded-3xl border border-stone-100 bg-stone-50 flex items-center justify-between gap-4">
                          <div className="flex items-center gap-4">
                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl ${
                              m.status === 'active' ? 'bg-emerald-100' : m.status === 'expired' ? 'bg-stone-100' : 'bg-amber-100'
                            }`}>
                              {m.icon || '🎯'}
                            </div>
                            <div>
                              <h4 className="font-bold text-stone-800">{m.title}</h4>
                              <div className="flex items-center gap-3 mt-1">
                                <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${
                                  m.status === 'active' ? 'bg-emerald-100 text-emerald-700' :
                                  m.status === 'expired' ? 'bg-stone-200 text-stone-500' :
                                  'bg-amber-100 text-amber-700'
                                }`}>{m.status}</span>
                                <span className="text-[10px] text-stone-400 font-bold">{m.type} · Target: {m.target} · +{m.rewardPoints} NP</span>
                              </div>
                            </div>
                          </div>
                          <button
                            onClick={async () => {
                              if (!window.confirm('Hapus misi ini?')) return;
                              const { updateMissionStatus } = await import('./services/missionService');
                              await updateMissionStatus(m.id, 'expired');
                            }}
                            className="p-3 bg-red-50 text-red-500 rounded-2xl hover:bg-red-100 transition-colors"
                          >
                            <X size={18} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
            {activeTab === 'articles' && (
              <motion.div
                key="articles"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                {/* Form Tambah Artikel */}
                <div className="bg-white rounded-[48px] border border-stone-100 shadow-xl p-10">
                  <h3 className="text-xl font-display font-bold text-stone-900 mb-8 flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600">
                      <BookOpen size={20} />
                    </div>
                    Tambah Artikel Edukasi
                  </h3>
                  <div className="grid grid-cols-2 gap-6">
                    <div className="col-span-2">
                      <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Judul Artikel</label>
                      <input
                        value={articleForm.title}
                        onChange={e => setArticleForm(p => ({ ...p, title: e.target.value }))}
                        placeholder="cth: Bahaya Sampah Plastik di Laut"
                        className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Ringkasan (Excerpt)</label>
                      <input
                        value={articleForm.excerpt}
                        onChange={e => setArticleForm(p => ({ ...p, excerpt: e.target.value }))}
                        placeholder="Deskripsi singkat artikel..."
                        className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-medium text-stone-700 outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    {/* Input URL PDF Google Drive */}
                    <div className="col-span-2">
                      <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">URL PDF Google Drive <span className="text-red-400">*</span></label>
                      <div className="flex items-center gap-3 bg-stone-50 border-2 border-stone-200 rounded-2xl px-5 py-4 focus-within:border-blue-400 transition-colors">
                        <BookOpen size={20} className="text-stone-400 shrink-0" />
                        <input
                          value={articleForm.pdfUrl}
                          onChange={e => setArticleForm(p => ({ ...p, pdfUrl: e.target.value }))}
                          placeholder="https://drive.google.com/file/d/..."
                          className="flex-1 bg-transparent outline-none font-medium text-stone-700 placeholder:text-stone-300 text-sm"
                        />
                        {articleForm.pdfUrl && (
                          <button type="button" onClick={() => setArticleForm(p => ({ ...p, pdfUrl: '' }))}
                            className="p-1.5 bg-red-50 text-red-400 rounded-lg hover:bg-red-100">
                            <X size={14} />
                          </button>
                        )}
                      </div>
                      {/* Panduan Google Drive */}
                      <div className="mt-3 p-4 bg-blue-50 rounded-2xl border border-blue-100 space-y-1.5">
                        <p className="text-[10px] font-black text-blue-700 uppercase tracking-widest">Cara dapat link Google Drive:</p>
                        <ol className="text-[10px] text-blue-600 space-y-1 list-decimal list-inside leading-relaxed">
                          <li>Upload PDF ke Google Drive</li>
                          <li>Klik kanan file → <strong>Share</strong></li>
                          <li>Ubah akses ke <strong>"Anyone with the link"</strong></li>
                          <li>Klik <strong>Copy link</strong> → paste di sini</li>
                        </ol>
                        <p className="text-[10px] text-blue-500 mt-2">Format: <span className="font-mono">https://drive.google.com/file/d/ID_FILE/view</span></p>
                      </div>
                      {/* Preview link jika valid */}
                      {articleForm.pdfUrl.includes('drive.google.com') && (
                        <div className="mt-2 flex items-center gap-2 p-3 bg-emerald-50 rounded-xl border border-emerald-100">
                          <CheckCircle size={14} className="text-emerald-600 shrink-0" />
                          <p className="text-[10px] font-bold text-emerald-700">Link Google Drive terdeteksi ✓</p>
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Penulis</label>
                      <input
                        value={articleForm.author}
                        onChange={e => setArticleForm(p => ({ ...p, author: e.target.value }))}
                        placeholder="cth: Tim NeuroCycle"
                        className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Waktu Baca</label>
                      <input
                        value={articleForm.readTime}
                        onChange={e => setArticleForm(p => ({ ...p, readTime: e.target.value }))}
                        placeholder="cth: 5 min"
                        className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Icon</label>
                      <select
                        value={articleForm.icon}
                        onChange={e => setArticleForm(p => ({ ...p, icon: e.target.value }))}
                        className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="Recycle">♻️ Recycle</option>
                        <option value="Leaf">🌿 Leaf</option>
                        <option value="Droplets">💧 Droplets</option>
                        <option value="TrendingDown">📉 TrendingDown</option>
                        <option value="Sprout">🌱 Sprout</option>
                        <option value="Trees">🌳 Trees</option>
                        <option value="AlertTriangle">⚠️ AlertTriangle</option>
                        <option value="Lightbulb">💡 Lightbulb</option>
                        <option value="ShoppingBag">🛍️️ ShoppingBag</option>
                        <option value="Zap">⚡ Zap</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Warna</label>
                      <select
                        value={articleForm.color}
                        onChange={e => setArticleForm(p => ({ ...p, color: e.target.value }))}
                        className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="emerald">Emerald (Hijau)</option>
                        <option value="blue">Blue (Biru)</option>
                        <option value="amber">Amber (Kuning)</option>
                        <option value="red">Red (Merah)</option>
                        <option value="indigo">Indigo (Ungu)</option>
                        <option value="rose">Rose (Pink)</option>
                        <option value="teal">Teal (Tosca)</option>
                        <option value="green">Green (Hijau Tua)</option>
                      </select>
                    </div>
                    <div className="col-span-2 flex items-center gap-4 p-4 bg-stone-50 rounded-2xl border border-stone-200">
                      <label className="text-sm font-bold text-stone-700 flex-1">Langsung Publish?</label>
                      <button
                        type="button"
                        onClick={() => setArticleForm(p => ({ ...p, isPublished: !p.isPublished }))}
                        className={`w-14 h-7 rounded-full transition-colors relative ${
                          articleForm.isPublished ? 'bg-emerald-500' : 'bg-stone-300'
                        }`}
                      >
                        <div className={`w-5 h-5 bg-white rounded-full absolute top-1 transition-all shadow-sm ${
                          articleForm.isPublished ? 'left-8' : 'left-1'
                        }`} />
                      </button>
                    </div>
                  </div>
                  <button
                    disabled={savingArticle || !articleForm.title.trim() || !articleForm.pdfUrl.trim()}
                    onClick={async () => {
                      if (!articleForm.pdfUrl.trim()) { alert('Masukkan URL PDF Google Drive terlebih dahulu!'); return; }
                      setSavingArticle(true);
                      try {
                        const { uploadArticle } = await import('./services/missionService');
                        // Konversi link Google Drive ke embed URL
                        let pdfUrl = articleForm.pdfUrl.trim();
                        const match = pdfUrl.match(/\/d\/([a-zA-Z0-9_-]+)/);
                        if (match) {
                          pdfUrl = `https://drive.google.com/file/d/${match[1]}/preview`;
                        }
                        await uploadArticle({
                          title: articleForm.title,
                          excerpt: articleForm.excerpt,
                          content: '',
                          author: articleForm.author || 'Admin NeuroCycle',
                          readTime: articleForm.readTime,
                          icon: articleForm.icon,
                          color: articleForm.color,
                          isPublished: articleForm.isPublished,
                          contentType: 'pdf',
                          pdfUrl,
                          createdAt: new Date().toISOString(),
                        });
                        setArticleForm({ title: '', excerpt: '', author: '', readTime: '3 min', icon: 'Recycle', color: 'emerald', isPublished: true, pdfUrl: '' });
                        alert('Artikel berhasil disimpan!');
                      } catch (e) {
                        console.error(e);
                        alert('Gagal menyimpan artikel.');
                      } finally {
                        setSavingArticle(false);
                      }
                    }}
                    className="mt-8 w-full py-5 bg-blue-600 text-white rounded-3xl font-black text-sm uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 disabled:opacity-30 flex items-center justify-center gap-3"
                  >
                    {savingArticle ? <><Loader2 size={18} className="animate-spin" /> Menyimpan...</> : <><Plus size={18} /> Simpan Artikel</>}
                  </button>
                </div>

                {/* Daftar Artikel */}
                <div className="bg-white rounded-[48px] border border-stone-100 shadow-sm p-10">
                  <h3 className="text-xl font-display font-bold text-stone-900 mb-6">Daftar Artikel ({firestoreArticles.length})</h3>
                  {firestoreArticles.length === 0 ? (
                    <div className="text-center py-16 text-stone-400">
                      <BookOpen size={48} className="mx-auto mb-4 opacity-20" />
                      <p className="font-bold">Belum ada artikel. Tambahkan artikel pertama!</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {firestoreArticles.map((a: any) => (
                        <div key={a.id} className="p-6 rounded-3xl border border-stone-100 bg-stone-50 flex items-center justify-between gap-4">
                          <div className="flex items-center gap-4 flex-1 min-w-0">
                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                              a.isPublished ? 'bg-blue-100 text-blue-600' : 'bg-stone-200 text-stone-400'
                            }`}>
                              <BookOpen size={20} />
                            </div>
                            <div className="min-w-0">
                              <h4 className="font-bold text-stone-800 truncate">{a.title}</h4>
                              <div className="flex items-center gap-3 mt-1">
                                <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${
                                  a.isPublished ? 'bg-emerald-100 text-emerald-700' : 'bg-stone-200 text-stone-500'
                                }`}>
                                  {a.isPublished ? 'Published' : 'Draft'}
                                </span>
                                <span className="text-[10px] text-stone-400 font-bold">{a.author} · {a.readTime}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex gap-2 shrink-0">
                            <button
                              onClick={async () => {
                                const { toggleArticlePublish } = await import('./services/missionService');
                                await toggleArticlePublish(a.id, !a.isPublished);
                              }}
                              className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-colors ${
                                a.isPublished
                                  ? 'bg-amber-50 text-amber-600 hover:bg-amber-100'
                                  : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                              }`}
                            >
                              {a.isPublished ? 'Unpublish' : 'Publish'}
                            </button>
                            <button
                              onClick={async () => {
                                if (!window.confirm('Hapus artikel ini?')) return;
                                const { deleteArticle } = await import('./services/missionService');
                                await deleteArticle(a.id);
                              }}
                              className="p-2 bg-red-50 text-red-500 rounded-xl hover:bg-red-100 transition-colors"
                            >
                              <X size={16} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
            {activeTab === 'mission_activity' && (() => {
              const enriched = allMissionProgress
                .filter(p => p.current > 0 || p.completed || p.proofStatus === 'pending_review')
                .map(p => {
                  const u = users.find(u => u.uid === p.userId);
                  const m = missions.find(m => m.id === p.missionId);
                  return { ...p, user: u, mission: m };
                })
                .filter(p => p.mission)
                .sort((a, b) => {
                  // Pending review selalu di atas
                  if (a.proofStatus === 'pending_review' && b.proofStatus !== 'pending_review') return -1;
                  if (b.proofStatus === 'pending_review' && a.proofStatus !== 'pending_review') return 1;
                  return (b.startedAt || '').localeCompare(a.startedAt || '');
                });

              const pendingProofs = enriched.filter(p => p.proofStatus === 'pending_review');
              const others = enriched.filter(p => p.proofStatus !== 'pending_review');

              return (
                <motion.div key="mission_activity" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6">

                  {/* Foto Bukti Menunggu Review */}
                  {pendingProofs.length > 0 && (
                    <div className="space-y-4">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 bg-orange-500 rounded-full animate-pulse" />
                        <p className="text-sm font-black uppercase tracking-widest text-orange-600">Foto Bukti Menunggu Verifikasi ({pendingProofs.length})</p>
                      </div>
                      {pendingProofs.map((p: any, i: number) => (
                        <div key={i} className="bg-white p-6 rounded-[40px] border-2 border-orange-200 shadow-xl">
                          <div className="flex items-start gap-6">
                            {/* Foto bukti */}
                            <button
                              onClick={() => setSelectedProof({ image: p.pendingProofImage, user: p.user?.displayName || 'User', mission: p.mission?.title || '' })}
                              className="w-24 h-24 rounded-2xl overflow-hidden border-2 border-orange-200 hover:border-orange-500 transition-colors shrink-0"
                            >
                              <img src={p.pendingProofImage} alt="Bukti" className="w-full h-full object-cover" />
                            </button>
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="text-lg">{p.mission?.icon || '🎯'}</span>
                                <p className="font-bold text-stone-800">{p.mission?.title}</p>
                              </div>
                              <p className="text-xs text-stone-500 mb-1">{p.user?.displayName} · {p.user?.email}</p>
                              <p className="text-[10px] text-stone-400">Progress saat ini: {p.current}/{p.target}</p>
                              <div className="flex gap-3 mt-4">
                                <button
                                  onClick={async () => {
                                    const u = users.find(u => u.uid === p.userId);
                                    const { approvePhotoProof } = await import('./services/missionService');
                                    await approvePhotoProof(p.userId, p.missionId, p.current, p.target, p.pendingProofImage, u?.notifications || []);
                                  }}
                                  className="flex-1 py-3 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-emerald-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-200"
                                >
                                  <CheckCircle size={16} /> Setujui
                                </button>
                                <button
                                  onClick={async () => {
                                    const u = users.find(u => u.uid === p.userId);
                                    const { rejectPhotoProof } = await import('./services/missionService');
                                    await rejectPhotoProof(p.userId, p.missionId, u?.notifications || []);
                                  }}
                                  className="flex-1 py-3 bg-red-50 text-red-600 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-red-100 transition-all flex items-center justify-center gap-2"
                                >
                                  <XCircle size={16} /> Tolak
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Semua Aktivitas Misi */}
                  <div className="bg-white rounded-[48px] border border-stone-100 shadow-xl overflow-hidden">
                    {others.length === 0 && pendingProofs.length === 0 ? (
                      <div className="p-16 text-center">
                        <Award size={48} className="text-stone-200 mx-auto mb-4" />
                        <p className="text-stone-400 font-bold">Belum ada aktivitas misi.</p>
                      </div>
                    ) : others.length === 0 ? (
                      <div className="p-10 text-center text-stone-400 text-sm">Tidak ada aktivitas lain.</div>
                    ) : (
                      <table className="w-full text-left">
                        <thead className="bg-stone-50/80 border-b border-stone-100">
                          <tr>
                            <th className="px-6 py-5 text-[10px] font-black text-stone-400 uppercase tracking-widest">Pengguna</th>
                            <th className="px-6 py-5 text-[10px] font-black text-stone-400 uppercase tracking-widest">Misi</th>
                            <th className="px-6 py-5 text-[10px] font-black text-stone-400 uppercase tracking-widest">Detail</th>
                            <th className="px-6 py-5 text-[10px] font-black text-stone-400 uppercase tracking-widest">Progress</th>
                            <th className="px-6 py-5 text-[10px] font-black text-stone-400 uppercase tracking-widest">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-50">
                          {others.map((p: any, i: number) => (
                            <tr key={i} className="hover:bg-stone-50/50 transition-colors">
                              <td className="px-6 py-5">
                                <p className="font-bold text-stone-800 text-sm">{p.user?.displayName || 'Unknown'}</p>
                                <p className="text-[10px] text-stone-400">{p.user?.email}</p>
                              </td>
                              <td className="px-6 py-5">
                                <div className="flex items-center gap-2">
                                  <span className="text-lg">{p.mission?.icon || '🎯'}</span>
                                  <div>
                                    <p className="font-bold text-stone-800 text-sm">{p.mission?.title}</p>
                                    <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${
                                      p.mission?.type === 'scan' ? 'bg-emerald-100 text-emerald-700' :
                                      p.mission?.type === 'read_article' ? 'bg-purple-100 text-purple-700' :
                                      p.mission?.type === 'photo_proof' ? 'bg-orange-100 text-orange-700' :
                                      p.mission?.type === 'deposit' ? 'bg-teal-100 text-teal-700' :
                                      'bg-blue-100 text-blue-700'
                                    }`}>{p.mission?.type}</span>
                                  </div>
                                </div>
                              </td>
                              <td className="px-6 py-5">
                                {p.mission?.type === 'read_article' && p.articlesRead?.length > 0 && (
                                  <div className="space-y-1">
                                    {p.articlesRead.map((aid: string, idx: number) => (
                                      <p key={idx} className="text-[10px] text-purple-600 font-bold flex items-center gap-1">
                                        <BookOpen size={10} /> Artikel #{idx + 1}
                                      </p>
                                    ))}
                                  </div>
                                )}
                               {p.mission?.type === 'photo_proof' && p.proofImages?.length > 0 && (
                                  <div className="flex gap-2 flex-wrap">
                                    {p.proofImages.map((img: string, idx: number) => (
                                      <button key={idx}
                                        onClick={() => setSelectedProof({ image: img, user: p.user?.displayName || 'User', mission: p.mission?.title || '' })}
                                        className="w-10 h-10 rounded-xl overflow-hidden border-2 border-emerald-200 hover:border-emerald-500 transition-colors">
                                        <img src={img} alt="Bukti" className="w-full h-full object-cover" />
                                      </button>
                                    ))}
                                  </div>
                                )}
                                {p.mission?.type === 'scan' && <p className="text-[10px] text-emerald-600 font-bold">{p.current}x scan</p>}
                                {p.mission?.type === 'deposit' && <p className="text-[10px] text-teal-600 font-bold">{p.current}x setor</p>}
                                {p.mission?.type === 'login' && <p className="text-[10px] text-blue-600 font-bold">Login ✓</p>}
                              </td>
                              <td className="px-6 py-5">
                                <div className="flex items-center gap-2">
                                  <div className="h-2 w-20 bg-stone-100 rounded-full overflow-hidden">
                                    <div className="h-full bg-emerald-500 rounded-full"
                                      style={{ width: `${Math.min((p.current / p.target) * 100, 100)}%` }} />
                                  </div>
                                  <span className="text-xs font-bold text-stone-600">{p.current}/{p.target}</span>
                                </div>
                              </td>
                              <td className="px-6 py-5">
                                <span className={`px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest ${
                                  p.claimed ? 'bg-emerald-100 text-emerald-700' :
                                  p.completed ? 'bg-amber-100 text-amber-700' :
                                  'bg-stone-100 text-stone-500'
                                }`}>
                                  {p.claimed ? 'Diklaim' : p.completed ? 'Selesai' : 'Berjalan'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </motion.div>
              );
            })()}
            {activeTab === 'rewards' && (
              <motion.div
                key="rewards"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <RewardManagement />
              </motion.div>
            )}

            {activeTab === 'leaderboard_rewards' && (
              <motion.div
                key="leaderboard_rewards"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-white rounded-[48px] border border-stone-100 shadow-xl p-6 sm:p-8"
              >
                <div className="mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
                      <Trophy size={20} />
                    </div>
                    <div>
                      <h3 className="text-xl font-display font-black text-stone-900">Pengaturan Bonus Leaderboard</h3>
                      <p className="text-xs text-stone-500 mt-0.5">Kelola besaran bonus poin untuk Top 3 peringkat Scanner, Kolektor, dan Kuis.</p>
                    </div>
                  </div>
                </div>
                <LeaderboardRewardSettings />
              </motion.div>
            )}

            {activeTab === 'error_logs' && (
              <motion.div
                key="error_logs"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="bg-white rounded-[48px] border border-stone-100 shadow-xl overflow-hidden">
                  <div className="p-8 border-b border-stone-100 flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div>
                      <h2 className="text-2xl font-display font-black text-stone-900">Error Logs</h2>
                      <p className="text-xs text-stone-400 font-bold mt-1">Monitor dan kelola error yang tercatat di sistem.</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2 bg-stone-50 rounded-2xl p-1.5 border border-stone-100">
                        <Filter size={16} className="text-stone-400 ml-2" />
                        <select
                          value={errorLogFilter}
                          onChange={e => setErrorLogFilter(e.target.value as any)}
                          className="bg-transparent text-xs font-black uppercase tracking-widest text-stone-700 outline-none px-2 py-2"
                        >
                          <option value="all">Semua Severity</option>
                          <option value="CRITICAL">Critical</option>
                          <option value="ERROR">Error</option>
                          <option value="WARNING">Warning</option>
                          <option value="INFO">Info</option>
                        </select>
                      </div>
                      <div className="flex items-center gap-2 bg-stone-50 rounded-2xl p-1.5 border border-stone-100">
                        <select
                          value={errorLogStatus}
                          onChange={e => setErrorLogStatus(e.target.value as any)}
                          className="bg-transparent text-xs font-black uppercase tracking-widest text-stone-700 outline-none px-2 py-2"
                        >
                          <option value="all">Semua Status</option>
                          <option value="unresolved">Unresolved</option>
                          <option value="acknowledged">Acknowledged</option>
                          <option value="fixed">Fixed</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4 p-6 bg-stone-50/50 border-b border-stone-100">
                    <div className="bg-white rounded-2xl p-4 border border-stone-100 text-center">
                      <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1">Total</p>
                      <p className="text-2xl font-display font-black text-stone-900">{errorLogStats.total}</p>
                    </div>
                    <div className="bg-red-50 rounded-2xl p-4 border border-red-100 text-center">
                      <p className="text-[10px] font-black text-red-500 uppercase tracking-widest mb-1">Critical</p>
                      <p className="text-2xl font-display font-black text-red-600">{errorLogStats.CRITICAL}</p>
                    </div>
                    <div className="bg-orange-50 rounded-2xl p-4 border border-orange-100 text-center">
                      <p className="text-[10px] font-black text-orange-500 uppercase tracking-widest mb-1">Error</p>
                      <p className="text-2xl font-display font-black text-orange-600">{errorLogStats.ERROR}</p>
                    </div>
                    <div className="bg-amber-50 rounded-2xl p-4 border border-amber-100 text-center">
                      <p className="text-[10px] font-black text-amber-500 uppercase tracking-widest mb-1">Warning</p>
                      <p className="text-2xl font-display font-black text-amber-600">{errorLogStats.WARNING}</p>
                    </div>
                    <div className="bg-blue-50 rounded-2xl p-4 border border-blue-100 text-center">
                      <p className="text-[10px] font-black text-blue-500 uppercase tracking-widest mb-1">Unresolved</p>
                      <p className="text-2xl font-display font-black text-blue-600">{errorLogStats.unresolved}</p>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    {filteredErrorLogs.length === 0 ? (
                      <div className="p-16 text-center text-stone-500">
                        <Bug size={48} className="mx-auto mb-4 text-stone-300" />
                        <p className="text-xl font-bold mb-2">Tidak ada error logs</p>
                        <p className="text-sm text-stone-400">Belum ada error yang tercatat atau filter tidak menghasilkan data.</p>
                      </div>
                    ) : (
                      <table className="w-full text-left">
                        <thead className="bg-stone-50/80 border-b border-stone-100">
                          <tr>
                            <th className="px-6 py-4 text-[10px] font-black text-stone-400 uppercase tracking-widest">Severity</th>
                            <th className="px-6 py-4 text-[10px] font-black text-stone-400 uppercase tracking-widest">Type</th>
                            <th className="px-6 py-4 text-[10px] font-black text-stone-400 uppercase tracking-widest">Message</th>
                            <th className="px-6 py-4 text-[10px] font-black text-stone-400 uppercase tracking-widest">Context</th>
                            <th className="px-6 py-4 text-[10px] font-black text-stone-400 uppercase tracking-widest">Function</th>
                            <th className="px-6 py-4 text-[10px] font-black text-stone-400 uppercase tracking-widest">Count</th>
                            <th className="px-6 py-4 text-[10px] font-black text-stone-400 uppercase tracking-widest">Status</th>
                            <th className="px-6 py-4 text-[10px] font-black text-stone-400 uppercase tracking-widest text-right">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-50">
                          {filteredErrorLogs.map((log: any) => (
                            <tr key={log.id} className="hover:bg-stone-50/50 transition-colors">
                              <td className="px-6 py-4">
                                <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${
                                  log.severity === 'CRITICAL' ? 'bg-red-100 text-red-600 border-red-200' :
                                  log.severity === 'ERROR' ? 'bg-orange-100 text-orange-600 border-orange-200' :
                                  log.severity === 'WARNING' ? 'bg-amber-100 text-amber-600 border-amber-200' :
                                  'bg-blue-100 text-blue-600 border-blue-200'
                                }`}>
                                  {log.severity}
                                </span>
                              </td>
                              <td className="px-6 py-4">
                                <span className="text-xs font-bold text-stone-700 font-mono">{log.type}</span>
                              </td>
                              <td className="px-6 py-4">
                                <p className="text-xs font-semibold text-stone-800 max-w-xs truncate" title={log.message}>{log.message}</p>
                                {log.metadata?.errorMessage && (
                                  <p className="text-[10px] text-stone-400 mt-1 truncate max-w-xs" title={log.metadata.errorMessage}>{log.metadata.errorMessage}</p>
                                )}
                              </td>
                              <td className="px-6 py-4">
                                <span className="text-xs font-medium text-stone-500">{log.context}</span>
                              </td>
                              <td className="px-6 py-4">
                                <span className="text-xs font-mono text-stone-500">{log.functionName}</span>
                              </td>
                              <td className="px-6 py-4">
                                <span className="text-xs font-black text-stone-800">{log.count || 1}</span>
                              </td>
                              <td className="px-6 py-4">
                                <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${
                                  log.status === 'fixed' ? 'bg-emerald-100 text-emerald-600 border-emerald-200' :
                                  log.status === 'acknowledged' ? 'bg-blue-100 text-blue-600 border-blue-200' :
                                  'bg-red-100 text-red-600 border-red-200'
                                }`}>
                                  {log.status || 'unresolved'}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-right">
                                <div className="flex items-center justify-end gap-2">
                                  {log.status !== 'acknowledged' && (
                                    <button
                                      onClick={() => handleUpdateErrorLogStatus(log.id, 'acknowledged')}
                                      className="px-3 py-1.5 bg-blue-50 text-blue-600 rounded-xl text-[10px] font-black uppercase tracking-widest border border-blue-200 hover:bg-blue-100 transition-all"
                                    >
                                      Ack
                                    </button>
                                  )}
                                  {log.status !== 'fixed' && (
                                    <button
                                      onClick={() => handleUpdateErrorLogStatus(log.id, 'fixed')}
                                      className="px-3 py-1.5 bg-emerald-50 text-emerald-600 rounded-xl text-[10px] font-black uppercase tracking-widest border border-emerald-200 hover:bg-emerald-100 transition-all"
                                    >
                                      Fix
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </main>

      {/* Modal Preview Foto Aktivitas Admin */}
      <AnimatePresence>
        {selectedPhotoPreview && (
          <div className="fixed inset-0 z-210 flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setSelectedPhotoPreview(null)}
              className="absolute inset-0 bg-stone-900/90 backdrop-blur-md"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="relative bg-white rounded-[40px] p-8 w-full max-w-2xl shadow-2xl"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">📸 Preview Bukti Foto</p>
                  <h3 className="font-bold text-stone-800">{selectedPhotoPreview.user}</h3>
                  <p className="text-xs text-stone-400">{selectedPhotoPreview.title}{selectedPhotoPreview.date ? ` · ${selectedPhotoPreview.date}` : ''}</p>
                </div>
                <button onClick={() => setSelectedPhotoPreview(null)} className="p-2 bg-stone-100 rounded-xl text-stone-500">
                  <X size={18} />
                </button>
              </div>
              <div className="rounded-[28px] overflow-hidden border border-stone-100 bg-stone-50 flex items-center justify-center min-h-[160px]">
                <img
                  src={normalizePhotoUrl(selectedPhotoPreview.image)}
                  alt="Preview Bukti"
                  className="w-full max-h-[65vh] object-contain"
                  onError={(e) => {
                    const parent = (e.target as HTMLElement).parentElement;
                    if (parent) {
                      parent.innerHTML = '<div class="py-16 text-center text-stone-400 text-xs font-bold px-6"><p>⚠️ Gambar bukti tidak dapat dimuat atau telah kedaluwarsa dari penyimpanan server.</p></div>';
                    }
                  }}
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal Preview Foto Bukti Misi */}
      <AnimatePresence>
        {selectedProof && (
          <div className="fixed inset-0 z-200 flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setSelectedProof(null)}
              className="absolute inset-0 bg-stone-900/90 backdrop-blur-md"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="relative bg-white rounded-[40px] p-8 w-full max-w-sm shadow-2xl"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-[10px] font-black text-orange-600 uppercase tracking-widest">📸 Bukti Foto Misi</p>
                  <h3 className="font-bold text-stone-800">{selectedProof.user}</h3>
                  <p className="text-xs text-stone-400">{selectedProof.mission}</p>
                </div>
                <button onClick={() => setSelectedProof(null)} className="p-2 bg-stone-100 rounded-xl text-stone-500">
                  <X size={18} />
                </button>
              </div>
              <div className="rounded-[28px] overflow-hidden border border-stone-100">
                <img src={normalizePhotoUrl(selectedProof.image)} alt="Bukti" className="w-full object-cover" />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* User Details Modal */}
      <AnimatePresence>
        {selectedUser && (
          <div className="fixed inset-0 z-200 flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedUser(null)}
              className="absolute inset-0 bg-stone-900/80 backdrop-blur-md"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-4xl bg-white rounded-[48px] overflow-hidden shadow-2xl flex flex-col max-h-[80vh]"
            >
              <div className="p-10 border-b border-stone-100 flex justify-between items-center bg-stone-50/50">
                <div className="flex items-center gap-6">
                  <div className="w-20 h-20 bg-white rounded-4xl shadow-sm flex items-center justify-center text-stone-400">
                    <User size={40} />
                  </div>
                  <div>
                    <h2 className="text-3xl font-display font-bold text-stone-900">{selectedUser.displayName}</h2>
                    <p className="text-stone-500 font-medium">{selectedUser.email}</p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedUser(null)}
                  className="p-4 bg-white rounded-2xl text-stone-400 hover:text-stone-600 shadow-sm border border-stone-100"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-10">
                <div className="grid grid-cols-3 gap-6 mb-10">
                  <div className="bg-emerald-50 p-6 rounded-4xl border border-emerald-100 text-center">
                    <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-1">Saldo Saat Ini</p>
                    <p className="text-3xl font-display font-black text-emerald-700">{selectedUser.points?.toLocaleString()} NP</p>
                  </div>
                  <div className="bg-blue-50 p-6 rounded-4xl border border-blue-100 text-center">
                    <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-1">Total Pemindaian</p>
                    <p className="text-3xl font-display font-black text-blue-700">{selectedUser.scanHistory?.length || 0}</p>
                  </div>
                  <div className="bg-stone-50 p-6 rounded-4xl border border-stone-100 text-center">
                    <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1">Setoran Sukses</p>
                    <p className="text-3xl font-display font-black text-stone-700">{selectedUser.depositHistory?.filter(d => d.status === 'Approved').length || 0}</p>
                  </div>
                </div>

                <div className="space-y-10">
                  {/* Coin Log / Activity History */}
                  <section>
                    <h3 className="text-sm font-black text-stone-400 uppercase tracking-widest mb-6 flex items-center gap-2">
                      <BarChart3 size={16} />
                      Log Aktivitas & Transaksi Poin
                    </h3>
                    <div className="space-y-3">
                      {[
                        ...(selectedUser.scanHistory || []).map(s => ({ ...s, type: 'Scan AI', p: '+25', color: 'emerald' })),
                        ...(selectedUser.depositHistory || []).map(d => ({ ...d, type: 'Setoran TPA', p: d.status === 'Approved' ? `+${d.totalPoints}` : `(${d.status})`, color: d.status === 'Approved' ? 'emerald' : 'amber' })),
                        ...(selectedUser.claimHistory || []).map(c => ({ ...c, type: 'Klaim Hadiah', p: `-${c.points}`, color: 'red' }))
                      ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map((log, i) => {
                        const logLabel = 'name' in log ? log.name : 'title' in log ? log.title : 'Setoran Sampah';
                        return (
                          <div key={i} className="flex items-center justify-between p-4 bg-white border border-stone-100 rounded-2xl">
                            <div className="flex items-center gap-4">
                              <div className={`w-10 h-10 bg-${log.color}-50 text-${log.color}-600 rounded-xl flex items-center justify-center`}>
                                {log.type === 'Scan AI' ? <Camera size={18} /> : log.type === 'Setoran TPA' ? <MapPin size={18} /> : <Award size={18} />}
                              </div>
                              <div>
                                <p className="font-bold text-stone-800 text-sm">{log.type}: {logLabel}</p>
                                <p className="text-[10px] text-stone-400 font-bold">{log.date}</p>
                              </div>
                            </div>
                            <p className={`font-display font-black text-lg text-${log.color}-600`}>{log.p} NP</p>
                          </div>
                        );
                      })}
                      {(!selectedUser.scanHistory?.length && !selectedUser.depositHistory?.length && !selectedUser.claimHistory?.length) && (
                        <p className="text-center py-10 text-stone-400 italic text-sm">Belum ada riwayat aktivitas.</p>
                      )}
                    </div>
                  </section>
                </div>
              </div>
            </motion.div>
          </div>
        )}
        {showAssignInstModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-70 flex items-center justify-center p-6"
            onClick={() => setShowAssignInstModal(false)}
          >
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              className="bg-white rounded-[32px] p-6 w-full max-w-sm shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-lg font-display font-black text-stone-900 mb-4">Assign Institusi ke Partner</h3>
              <div className="space-y-3">
<select
                   value={selectedInstId}
                   onChange={(e) => setSelectedInstId(e.target.value)}
                   className="w-full p-4 border border-stone-200 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                 >
                   <option value="">-- Pilih Institusi --</option>
                   {institutions.filter((inst: any) => inst.status === 'active').map((inst: any) => (
                     <option key={inst.id} value={inst.id}>{inst.name} ({inst.code || '-'})</option>
                   ))}
                 </select>
                <div className="flex gap-3">
                  <button
                    onClick={confirmAssignInstitution}
                    className="flex-1 py-3 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 transition-all"
                  >
                    Simpan
                  </button>
                  <button
                    onClick={() => { setShowAssignInstModal(false); setAssigningPartnerId(''); setSelectedInstId(''); }}
                    className="flex-1 py-3 bg-stone-100 text-stone-600 rounded-2xl font-bold hover:bg-stone-200 transition-all"
                  >
                    Batal
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {showResetPasswordModal && resetPasswordTarget && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-6">
          <div className="bg-white rounded-[32px] p-6 w-full max-w-sm shadow-2xl">
            <h3 className="text-lg font-display font-black text-stone-900 mb-1">Reset Password</h3>
            <p className="text-xs text-stone-500 mb-4">Atur password baru untuk <span className="font-bold text-stone-800">{resetPasswordTarget.name}</span></p>
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Password Baru"
                value={newPasswordInput}
                onChange={(e) => setNewPasswordInput(e.target.value)}
                className="w-full bg-stone-50 px-4 py-3 rounded-2xl border border-stone-200 outline-none focus:ring-2 focus:ring-emerald-500 text-sm text-stone-900"
              />
              <input
                type="text"
                placeholder="Konfirmasi Password Baru"
                value={confirmNewPasswordInput}
                onChange={(e) => setConfirmNewPasswordInput(e.target.value)}
                className="w-full bg-stone-50 px-4 py-3 rounded-2xl border border-stone-200 outline-none focus:ring-2 focus:ring-emerald-500 text-sm text-stone-900"
              />
              <div className="flex gap-3">
                <button
                  onClick={handleResetPassword}
                  className="flex-1 py-3 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 transition-all"
                >
                  Simpan Password Baru
                </button>
                <button
                  onClick={() => { setShowResetPasswordModal(false); setResetPasswordTarget(null); setNewPasswordInput(''); setConfirmNewPasswordInput(''); }}
                  className="flex-1 py-3 bg-stone-100 text-stone-600 rounded-2xl font-bold hover:bg-stone-200 transition-all"
                >
                  Batal
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal List Partner Bank Sampah Binaan Institusi */}
      {selectedInstPartners && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-4 sm:p-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-[36px] max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden"
          >
            <div className="p-6 border-b border-stone-100 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-display font-black text-stone-900 flex items-center gap-2">
                  <Recycle size={20} className="text-blue-600" />
                  <span>Mitra Bank Sampah Binaan</span>
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Unit bank sampah di bawah naungan: <strong className="text-stone-800">{selectedInstPartners.name}</strong>
                </p>
              </div>
              <button
                onClick={() => setSelectedInstPartners(null)}
                className="w-9 h-9 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-600 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-3 flex-1">
              {partners.filter(p => p.institutionId === selectedInstPartners.id).length === 0 ? (
                <p className="text-center py-10 text-stone-400 text-sm italic">
                  Belum ada partner bank sampah yang terdaftar di bawah institusi ini.
                </p>
              ) : (
                partners
                  .filter(p => p.institutionId === selectedInstPartners.id)
                  .map(p => {
                    const isRevealed = Boolean(showPasswordMap[`inst_part_${p.id}`]);
                    return (
                      <div key={p.id} className="bg-stone-50 rounded-2xl p-4 border border-stone-200/80 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="font-bold text-sm text-stone-900">{p.name}</h4>
                          <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border ${
                            p.status === 'approved' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' :
                            p.status === 'suspended' ? 'bg-stone-200 text-stone-600 border-stone-300' :
                            'bg-amber-100 text-amber-700 border-amber-200'
                          }`}>
                            {p.status}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                          <div className="bg-white p-2.5 rounded-xl border border-stone-100">
                            <p className="text-[10px] font-black text-stone-400 uppercase">Email Login</p>
                            <div className="flex items-center justify-between gap-2 mt-0.5">
                              <span className="font-mono text-stone-800 truncate">{p.email || '-'}</span>
                              <button
                                onClick={() => copyToClipboard(p.email, `sub_email_${p.id}`, 'Email')}
                                className="text-stone-400 hover:text-stone-700"
                              >
                                {copiedKey === `sub_email_${p.id}` ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                              </button>
                            </div>
                          </div>

                          <div className="bg-white p-2.5 rounded-xl border border-stone-100">
                            <p className="text-[10px] font-black text-stone-400 uppercase">Password Login</p>
                            <div className="flex items-center justify-between gap-2 mt-0.5">
                              <span className="font-mono text-stone-800 truncate">
                                {isRevealed ? (p.password || '-') : '••••••••'}
                              </span>
                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => toggleShowPassword(`inst_part_${p.id}`)}
                                  className="text-stone-400 hover:text-stone-700"
                                >
                                  {isRevealed ? <EyeOff size={13} /> : <Eye size={13} />}
                                </button>
                                <button
                                  onClick={() => copyToClipboard(p.password, `sub_pass_${p.id}`, 'Password')}
                                  className="text-stone-400 hover:text-stone-700"
                                >
                                  {copiedKey === `sub_pass_${p.id}` ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-1 text-[11px] text-stone-500">
                          <span>Alamat: {p.address || '-'}</span>
                          <button
                            onClick={() => {
                              setSelectedInstPartners(null);
                              handleOpenSetPartnerPassword(p);
                            }}
                            className="text-blue-600 hover:underline font-bold"
                          >
                            Ubah Password
                          </button>
                        </div>
                      </div>
                    );
                  })
              )}
            </div>

            <div className="p-4 border-t border-stone-100 bg-stone-50 flex justify-end">
              <button
                onClick={() => setSelectedInstPartners(null)}
                className="px-5 py-2.5 bg-stone-900 text-white rounded-xl text-xs font-bold hover:bg-stone-800 transition-colors"
              >
                Tutup
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Modal Atur/Ubah Password Institusi */}
      {showSetInstPasswordModal && targetInstForPassword && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-6">
          <div className="bg-white rounded-[32px] p-6 w-full max-w-sm shadow-2xl">
            <h3 className="text-lg font-display font-black text-stone-900 mb-1 flex items-center gap-2">
              <KeyRound size={20} className="text-amber-500" />
              <span>Atur Password Institusi</span>
            </h3>
            <p className="text-xs text-stone-500 mb-4">
              Atur password login admin untuk: <strong className="text-stone-800">{targetInstForPassword.name}</strong> ({targetInstForPassword.email})
            </p>
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Password Baru (min. 6 karakter)"
                value={instPasswordInput}
                onChange={(e) => setInstPasswordInput(e.target.value)}
                className="w-full bg-stone-50 px-4 py-3 rounded-2xl border border-stone-200 outline-none focus:ring-2 focus:ring-emerald-500 text-sm text-stone-900 font-mono"
              />
              <div className="flex gap-2 pt-2">
                <button
                  onClick={handleSaveInstPassword}
                  className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold transition-all shadow-md shadow-emerald-600/20"
                >
                  Simpan Password
                </button>
                <button
                  onClick={() => { setShowSetInstPasswordModal(false); setTargetInstForPassword(null); }}
                  className="py-3 px-4 bg-stone-100 hover:bg-stone-200 text-stone-600 rounded-2xl text-xs font-bold transition-all"
                >
                  Batal
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Atur/Ubah Password Partner */}
      {showSetPartnerPasswordModal && targetPartnerForPassword && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-6">
          <div className="bg-white rounded-[32px] p-6 w-full max-w-sm shadow-2xl">
            <h3 className="text-lg font-display font-black text-stone-900 mb-1 flex items-center gap-2">
              <KeyRound size={20} className="text-amber-500" />
              <span>Atur Password Partner</span>
            </h3>
            <p className="text-xs text-stone-500 mb-4">
              Atur password login untuk: <strong className="text-stone-800">{targetPartnerForPassword.name}</strong> ({targetPartnerForPassword.email})
            </p>
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Password Baru (min. 6 karakter)"
                value={partnerPasswordInput}
                onChange={(e) => setPartnerPasswordInput(e.target.value)}
                className="w-full bg-stone-50 px-4 py-3 rounded-2xl border border-stone-200 outline-none focus:ring-2 focus:ring-emerald-500 text-sm text-stone-900 font-mono"
              />
              <div className="flex gap-2 pt-2">
                <button
                  onClick={handleSavePartnerPassword}
                  className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold transition-all shadow-md shadow-emerald-600/20"
                >
                  Simpan Password
                </button>
                <button
                  onClick={() => { setShowSetPartnerPasswordModal(false); setTargetPartnerForPassword(null); }}
                  className="py-3 px-4 bg-stone-100 hover:bg-stone-200 text-stone-600 rounded-2xl text-xs font-bold transition-all"
                >
                  Batal
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// --- NeuroBot Chatbot ---
interface ChatMessage {
  role: 'user' | 'bot';
  text: string;
}

const NeuroBot = ({ userData }: { userData: UserData }) => {
  const [open, setOpen] = React.useState(false);
  const [messages, setMessages] = React.useState<ChatMessage[]>([{
    role: 'bot',
    text: 'Halo ' + (userData.displayName?.split(' ')[0] || 'Kamu') + '! Saya NeuroBot, asisten NeuroCycle. Ada yang bisa saya bantu?'
  }]);
  const [input, setInput] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const bottomRef = React.useRef<HTMLDivElement>(null);

  const QUICK_REPLIES = [
    'Cara setor sampah?',
    'Cara klaim hadiah?',
    'Bagaimana sistem poin?',
    'Jenis sampah apa saja?',
    'Kenapa setoran saya pending?',
    'Apa itu flagged transaction?',
  ];

  const totalDeposits = userData.depositHistory?.length || 0;
  const totalKg = userData.depositHistory?.reduce((a: number, d: any) => a + (d.totalWeight || 0), 0) || 0;
  const score = userData.scans + (totalDeposits * 3) + Math.floor(totalKg * 0.5);

  const getQuickAnswer = (text: string) => {
    const q = text.toLowerCase();

    // 1. Prioritaskan status transaksi (pending / ditolak / review)
    if (q.includes('pending') || q.includes('tertunda') || q.includes('belum masuk') || q.includes('menunggu')) {
      return 'Status setoran pending artinya setoranmu sedang menunggu konfirmasi/verifikasi dari petugas bank sampah mitra. Pastikan foto bukti sudah jelas. Setelah petugas mengklik konfirmasi, NeuroPoints akan otomatis bertambah ke akunmu.';
    }

    // 2. Transaksi Flagged
    if (q.includes('flagged') || q.includes('curiga') || q.includes('tinjau') || q.includes('anomali')) {
      return 'Status Flagged berarti sistem mendeteksi hal yang perlu ditinjau admin (seperti berat tidak wajar atau perbedaan foto). Jangan khawatir, transaksi tetap aman dan akan diproses secara manual oleh admin.';
    }

    // 3. Bank Sampah mana saja / Lokasi / Cara Memilih
    if (q.includes('bank sampah mana') || q.includes('lokasi') || q.includes('mitra mana') || (q.includes('pilih') && q.includes('bank sampah')) || (q.includes('tersedia') && q.includes('bank sampah'))) {
      return 'Untuk melihat daftar Bank Sampah mitra yang tersedia dan memilihnya, buka menu "Lokasi" pada navigasi bawah. Kamu bisa memilih bank sampah terdekat, melihat alamat lengkap, jam operasional, dan nomor kontak pengelolanya.';
    }

    // 4. Waktu & Jadwal ("Kapan bisa setor")
    if (q.includes('kapan') || q.includes('jadwal') || q.includes('jam buka') || q.includes('hari apa') || q.includes('operasional')) {
      return 'Kamu bisa menyetorkan sampah kapan saja sesuai jadwal operasional mitra/bank sampah terdaftar di kotamu (umumnya Senin–Sabtu pukul 08.00–16.00). Cek daftar dan lokasi mitra terdekat di menu "Lokasi" pada navigasi bawah.';
    }

    // 5. Jenis / Apa saja sampah yang bisa disetor
    if (q.includes('apa saja') || q.includes('jenis sampah') || q.includes('bisa disetor') || q.includes('kategori') || q.includes('terima sampah apa')) {
      return 'Sampah yang diterima meliputi: 1) Plastik (botol PET, gelas, emberan), 2) Kertas & Kardus, 3) Logam & Aluminium, 4) Kaca/Botol kaca, 5) Minyak jelantah, dan 6) Limbah elektronik kecil. Pastikan sampah dalam kondisi kering dan sudah dipilah ya!';
    }

    // 6. Cara / Prosedur Setor (dukung variasi kata & typo seperti caraa, setoran, dll)
    if (q.includes('setor') || q.includes('setoran') || q.includes('menyetor') || q.includes('prosedur') || q.includes('langkah')) {
      return 'Cara setor sampah: 1) Pilah sampah di rumah, 2) Kunjungi Bank Sampah terdaftar (lihat menu Lokasi), 3) Tunjukkan QR Token akunmu ke petugas atau scan QR mitra, 4) Timbang dan foto bukti setoran. Petugas akan memvalidasi dan poinmu langsung masuk!';
    }

    // 7. Hadiah / Redeem / Tukar
    if (q.includes('klaim') || q.includes('hadiah') || q.includes('reward') || q.includes('tukar poin') || q.includes('redeem')) {
      return 'Untuk menukar hadiah: Buka menu Tukar Poin / Hadiah, pilih voucher atau merchandise yang kamu inginkan, lalu klik Tukar. Pengajuan penukaran akan diverifikasi oleh admin sebelum voucher dikirimkan.';
    }

    // 8. Poin / Saldo
    if (q.includes('poin') || q.includes('neuropoints') || q.includes('saldo') || q.includes('np')) {
      return `Saldo NeuroPoints kamu saat ini adalah ${userData.points.toLocaleString()} NP. Kamu bisa dapat poin dari: scan deteksi AI sampah, setor sampah ke bank sampah, dan menyelesaikan misi harian!`;
    }

    // 9. Misi Harian / Level
    if (q.includes('misi') || q.includes('level') || q.includes('streak')) {
      return `Level kamu saat ini: "${userData.level}" dengan streak ${userData.streak} hari. Selesaikan misi harian di menu Misi setiap hari untuk mendapatkan bonus NeuroPoints dan menjaga streak apimu tetap menyala!`;
    }

    return '';
  };

  const getGeminiFallbackMessage = (text: string, err: unknown) => {
    console.error('NeuroBot error:', err);
    return getQuickAnswer(text) || 'Halo! Saya NeuroBot siap membantu seputar fitur NeuroCycle. Kamu bisa menanyakan jadwal setor, jenis sampah yang diterima, cara tukar hadiah, atau alasan status setoran pending.';
  };

  const buildPrompt = (text: string) => {
    const recentHistory = [
      ...messages.slice(-6),
      { role: 'user' as const, text },
    ]
      .map(msg => `${msg.role === 'user' ? 'User' : 'NeuroBot'}: ${msg.text}`)
      .join('\n');

    return (
      'Kamu adalah NeuroBot, asisten AI resmi dari aplikasi NeuroCycle (aplikasi pemilahan dan daur ulang sampah cerdas berbasis AI di Indonesia).\n\n' +
      'Pedoman Jawaban:\n' +
      '- Jawablah secara spesifik dan relevan terhadap apa yang ditanyakan user.\n' +
      '- Jika user bertanya tentang waktu/jadwal setor: jelaskan bahwa setoran mengikuti jam operasional mitra bank sampah (Senin-Sabtu 08.00-16.00) dan arahkan cek menu Lokasi.\n' +
      '- Jika user bertanya kenapa pending: jelaskan bahwa petugas mitra sedang memverifikasi fisik setoran dan foto bukti, dan poin akan masuk setelah disetujui.\n' +
      '- Jika user bertanya jenis sampah: sebutkan Plastik, Kertas, Kardus, Logam/Aluminium, Kaca, dan jelaskan harus bersih/kering.\n' +
      '- Jika user bertanya cara setor: jelaskan langkahnya (pilah, bawa ke bank sampah, scan QR/token, timbang, tunggu verifikasi).\n' +
      '- Gunakan Bahasa Indonesia yang ramah, ringkas, padat, dan mudah dipahami (maksimal 3-4 kalimat).\n\n' +
      'Informasi Pengguna:\n' +
      `- Nama: ${userData.displayName || 'Pengguna'}\n` +
      `- Saldo Poin: ${userData.points.toLocaleString()} NeuroPoints\n` +
      `- Level: ${userData.level}\n` +
      `- Streak Aktif: ${userData.streak} hari\n` +
      `- Total Setoran: ${totalDeposits} kali (${totalKg.toFixed(1)} kg)\n\n` +
      'Riwayat Percakapan:\n' +
      `${recentHistory}\n\n` +
      'Pertanyaan Pengguna Saat Ini:\n' +
      text
    );
  };

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading) return;
    setMessages(prev => [...prev, { role: 'user', text }]);
    setInput('');
    setLoading(true);

    // Model cepat berurutan
    const FALLBACK_MODELS = [
      'gemini-3.5-flash-lite',
      'gemini-flash-latest',
      'gemini-3.5-flash',
      'gemini-3.7-flash',
    ];

    let replySuccess = false;
    let lastError: unknown = null;

    // Timeout helper 4 detik agar tidak menggantung lama
    const withTimeout = <T,>(promise: Promise<T>, ms: number = 4000): Promise<T> =>
      Promise.race([
        promise,
        new Promise<T>((_, reject) => setTimeout(() => reject(new Error('TIMEOUT')), ms))
      ]);

    for (const modelName of FALLBACK_MODELS) {
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          generationConfig: {
            maxOutputTokens: 250,
            temperature: 0.7,
          }
        });
        const promptText = buildPrompt(text);
        const result = await withTimeout(model.generateContent(promptText), 4500);
        const rawText = result.response.text().trim();
        if (rawText) {
          setMessages(prev => [...prev, { role: 'bot', text: rawText }]);
          replySuccess = true;
          break;
        }
      } catch (err) {
        lastError = err;
        console.warn(`NeuroBot model ${modelName} gagal/timeout, mencoba alternatif...`, err);
      }
    }

    if (!replySuccess) {
      setMessages(prev => [...prev, { role: 'bot', text: getGeminiFallbackMessage(text, lastError) }]);
    }
    setLoading(false);
  };

  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  return (
    <>
      {!open && (
        <motion.button
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => setOpen(true)}
          className="fixed bottom-28 md:bottom-8 right-4 md:right-8 z-90 w-14 h-14 bg-gradient-to-tr from-emerald-600 to-teal-500 text-white rounded-full shadow-xl shadow-emerald-600/30 border-2 border-white/80 flex items-center justify-center cursor-pointer hover:scale-105 active:scale-95 transition-all"
        >
          <Sparkles size={24} />
        </motion.button>
      )}

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 100, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 100, scale: 0.95 }}
            transition={{ type: 'spring', damping: 25 }}
            className="fixed bottom-24 md:bottom-24 right-4 left-4 md:left-auto md:right-8 md:w-[420px] z-90 bg-white rounded-4xl shadow-2xl border border-stone-100 flex flex-col overflow-hidden"
            style={{ maxHeight: '70vh' }}
          >
            <div className="flex items-center justify-between px-5 py-4 bg-emerald-600 text-white">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-white/20 rounded-2xl flex items-center justify-center">
                  <Sparkles size={18} />
                </div>
                <div>
                  <p className="font-black text-sm">NeuroBot</p>
                  <p className="text-[10px] text-emerald-100 font-bold uppercase tracking-widest">Asisten NeuroCycle</p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="p-2 bg-white/10 rounded-xl hover:bg-white/20 transition-colors">
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  {msg.role === 'bot' && (
                    <div className="w-7 h-7 bg-emerald-100 rounded-xl flex items-center justify-center mr-2 shrink-0 mt-1">
                      <Sparkles size={14} className="text-emerald-600" />
                    </div>
                  )}
                  <div className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-emerald-600 text-white rounded-br-sm'
                      : 'bg-stone-100 text-stone-800 rounded-bl-sm'
                  }`}>
                    {msg.text}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="w-7 h-7 bg-emerald-100 rounded-xl flex items-center justify-center mr-2 shrink-0">
                    <Sparkles size={14} className="text-emerald-600" />
                  </div>
                  <div className="bg-stone-100 px-4 py-3 rounded-2xl rounded-bl-sm flex gap-1 items-center">
                    {[0,1,2].map(i => (
                      <motion.div key={i} animate={{ y: [0, -4, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
                        className="w-1.5 h-1.5 bg-stone-400 rounded-full" />
                    ))}
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {messages.length === 1 && (
              <div className="px-4 pb-2 flex flex-wrap gap-2">
                {QUICK_REPLIES.map(q => (
                  <button key={q} onClick={() => sendMessage(q)}
                    className="px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-full text-xs font-bold border border-emerald-100 hover:bg-emerald-100 transition-colors">
                    {q}
                  </button>
                ))}
              </div>
            )}

            <div className="px-4 py-3 border-t border-stone-100 flex gap-2">
              <input
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && sendMessage(input)}
                placeholder="Tanya sesuatu..."
                className="flex-1 bg-stone-50 border border-stone-200 rounded-2xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-400"
              />
              <button
                onClick={() => sendMessage(input)}
                disabled={!input.trim() || loading}
                className="w-10 h-10 bg-emerald-600 text-white rounded-2xl flex items-center justify-center disabled:opacity-30 active:scale-95 transition-all"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
// --- Reading Timer Component ---
const ReadingTimer = ({
  minReadMinutes, missionTitle, progressCurrent, progressTarget, onFinish
}: {
  minReadMinutes: number;
  missionTitle: string;
  progressCurrent: number;
  progressTarget: number;
  onFinish: () => void;
}) => {
  const totalSeconds = minReadMinutes * 60;
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (done) return;
    const id = setInterval(() => {
      setSecondsLeft(prev => {
        if (prev <= 1) { clearInterval(id); setDone(true); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [done]);

  const pct = Math.round(((totalSeconds - secondsLeft) / totalSeconds) * 100);
  const mm = Math.floor(secondsLeft / 60).toString().padStart(2, '0');
  const ss = (secondsLeft % 60).toString().padStart(2, '0');

  return (
    <div className="fixed bottom-0 left-0 right-0 p-5 bg-white/95 backdrop-blur-md border-t border-stone-100 max-w-md mx-auto">
      <div className="mb-3 p-3 bg-purple-50 rounded-2xl border border-purple-100 flex items-center justify-between">
        <div>
          <p className="text-[10px] font-black text-purple-600 uppercase tracking-widest">📖 {missionTitle}</p>
          <p className="text-[10px] text-purple-500 mt-0.5">Progress: {progressCurrent}/{progressTarget}</p>
        </div>
        {!done && (
          <div className="text-right">
            <p className="text-lg font-display font-black text-purple-700">{mm}:{ss}</p>
            <p className="text-[9px] text-purple-400 font-bold uppercase tracking-widest">tersisa</p>
          </div>
        )}
      </div>

      {/* Progress bar */}
      {!done && (
        <div className="h-2 bg-purple-100 rounded-full overflow-hidden mb-3">
          <motion.div
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.5 }}
            className="h-full bg-purple-500 rounded-full"
          />
        </div>
      )}

      <button
        disabled={!done}
        onClick={onFinish}
        className={`w-full py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all ${
          done
            ? 'bg-purple-600 text-white shadow-lg shadow-purple-200 active:scale-95'
            : 'bg-stone-100 text-stone-400 cursor-not-allowed'
        }`}
      >
        {done ? (
          <><CheckCircle size={20} /> Selesai Baca — Hitung Progress Misi</>
        ) : (
          <><Clock size={18} /> Baca dulu {mm}:{ss} lagi...</>
        )}
      </button>
    </div>
  );
};

// SuperAdminDashboard & InstitutionAdminDashboard modularized to src/components/


 export default function App() {

  const [state, setState] = useState<AppState>('login');
  const stateRef = useRef<AppState>('login');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<WasteAnalysis | null>(null);
  const [scannedImage, setScannedImage] = useState<string | null>(null);
  const [isRenaming, setIsRenaming] = useState(false);
  const [newName, setNewName] = useState('');
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [partnerData, setPartnerData] = useState<any>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [userData, setUserData] = useState<UserData>({
    email: '',
    displayName: '',
    points: 0,
    scans: 0,
    level: 'Pemula',
    streak: 1,
    lastLogin: new Date().toDateString(),
    mascotName: 'NeuroFlame',
    history: [
      { date: '01/05', co2: 50, water: 20, energy: 5 },
      { date: '02/05', co2: 120, water: 45, energy: 12 },
      { date: '03/05', co2: 80, water: 30, energy: 8 },
      { date: '04/05', co2: 150, water: 60, energy: 15 },
      { date: '05/05', co2: 200, water: 80, energy: 20 },
    ],
    scanHistory: [],
    claimHistory: [],
    depositHistory: [],
    notifications: []
  });
  const [progressMsg, setProgressMsg] = useState('Menganalisis gambar...');
  const [selectedArticle, setSelectedArticle] = useState<any>(null);
  const [showRewardModal, setShowRewardModal] = useState<{ total: number, bonus: number } | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [depositApprovalAlert, setDepositApprovalAlert] = useState<NotificationItem | null>(null);
  const [showChatbot, setShowChatbot] = useState(false);
  const [missionArticleContext, setMissionArticleContext] = useState<{ mission: Mission; progress: MissionProgress } | null>(null);
  const [quizMissionContext, setQuizMissionContext] = useState<Mission | null>(null);
  const [showUserQR, setShowUserQR] = useState(false);
  const [showPartnerSelfSubmit, setShowPartnerSelfSubmit] = useState(false);
  const [showInstRegisterModal, setShowInstRegisterModal] = useState(false);
  const [showPartnerOnboard, setShowPartnerOnboard] = useState(false);
  const [showPartnerDashboard, setShowPartnerDashboard] = useState(false);
  const [showPartnerTx, setShowPartnerTx] = useState(false);
  const [showUserDeposit, setShowUserDeposit] = useState(false);
  const [prevState, setPrevState] = useState<AppState | null>(null);
  const [instAdminId, setInstAdminId] = useState<string | null>(null);
  const seenNotificationIdsRef = useRef<Set<string>>(new Set());
  const notificationsBootstrappedRef = useRef(false);
  const authHandledRef = useRef(false);

  // View Mode: Desktop vs Mobile
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    try {
      const saved = localStorage.getItem('neurocycle_view_mode');
      if (saved === 'desktop' || saved === 'mobile') return saved;
      return window.innerWidth >= 1024 ? 'desktop' : 'mobile';
    } catch {
      return 'desktop';
    }
  });

  const handleToggleViewMode = (mode: ViewMode) => {
    setViewMode(mode);
    try {
      localStorage.setItem('neurocycle_view_mode', mode);
    } catch (e) {}
  };

  const isDesktop = viewMode === 'desktop';

  // Leaderboard & Achievement Modals
  const [showAchievementModal, setShowAchievementModal] = useState(false);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const handleMarkAsRead = async (notificationId: string) => {
    const updatedNotifications = (userData.notifications || []).map(n =>
      n.id === notificationId ? { ...n, isRead: true } : n
    );
    saveUserData({ ...userData, notifications: updatedNotifications });
  };

  const handleDeleteNotification = (notificationId: string) => {
    const updatedNotifications = (userData.notifications || []).filter(n => n.id !== notificationId);
    saveUserData({ ...userData, notifications: updatedNotifications });
  };

  const handleClearAllNotifications = () => {
    if (window.confirm('Apakah Anda yakin ingin menghapus semua riwayat notifikasi?')) {
      saveUserData({ ...userData, notifications: [] });
    }
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const isDepositApprovalNotification = (notification: NotificationItem) => {
    const text = `${notification.title} ${notification.message}`.toLowerCase();
    return (
      notification.type === 'success' &&
      text.includes('setoran') &&
      (text.includes('diterima') || text.includes('disetujui') || text.includes('diverifikasi'))
    );
  };

  const notificationMatchesApprovedDeposit = (notification: NotificationItem) => {
    if (notification.depositId) {
      return (userData.depositHistory || []).some(
        deposit => deposit.id === notification.depositId && deposit.status === 'Approved'
      );
    }

    return (userData.depositHistory || []).some(deposit => deposit.status === 'Approved');
  };

  useEffect(() => {
    const notifications = userData.notifications || [];

    if (state !== 'main') return;

    if (!notificationsBootstrappedRef.current) {
      seenNotificationIdsRef.current = new Set(notifications.map((n) => n.id));
      notificationsBootstrappedRef.current = true;
      return;
    }

    const newApproval = notifications.find((n) => {
      return (
        !seenNotificationIdsRef.current.has(n.id) &&
        isDepositApprovalNotification(n) &&
        notificationMatchesApprovedDeposit(n)
      );
    });

    seenNotificationIdsRef.current = new Set(notifications.map((n) => n.id));

    if (newApproval) {
      setDepositApprovalAlert(newApproval);
    }
  }, [userData.notifications, userData.depositHistory, state]);

  const sendNotificationToInstitutionAdmins = async (institutionId: string, title: string, message: string, type: 'success' | 'warning' | 'info' = 'info') => {
    try {
      const adminsQuery = query(collection(db, 'users'), where('institutionId', '==', institutionId), where('role', '==', 'institution_admin'));
      const adminsSnap = await getDocs(adminsQuery);
      
      const promises = adminsSnap.docs.map(adminDoc => {
        const adminData = adminDoc.data() as UserData;
        const newNotification: NotificationItem = {
          id: Math.random().toString(36).substr(2, 9),
          title,
          message,
          date: new Date().toLocaleString('id-ID'),
          type,
          isRead: false
        };
        const updatedNotifications = [newNotification, ...(adminData.notifications || [])];
        return updateDoc(doc(db, 'users', adminDoc.id), { notifications: updatedNotifications });
      });
      
      await Promise.all(promises);
    } catch (e) {
      console.error('Gagal mengirim notifikasi ke institution admin:', e);
    }
  };

  // --- Waste Bank State & Handlers ---
  const [selectedWaste, setSelectedWaste] = useState<Record<string, number>>({});

  const handleWasteToggle = (id: string) => {
    setSelectedWaste(prev => {
      const newSelected = { ...prev };
      if (newSelected[id] !== undefined) {
        delete newSelected[id];
      } else {
        newSelected[id] = 1.0; // Default 1kg
      }
      return newSelected;
    });
  };

  const handleUpdateWeight = (id: string, weight: number) => {
    setSelectedWaste(prev => ({
      ...prev,
      [id]: weight
    }));
  };

  const handleVerificationSuccess = async (image: string, location: string) => {
    const depositItems = WASTE_CATEGORIES.filter(cat => selectedWaste[cat.id]).map(cat => ({
      category: cat.name,
      weight: selectedWaste[cat.id],
      points: selectedWaste[cat.id] * cat.pointsPerKg
    }));

    const basePoints = depositItems.reduce((acc, item) => acc + item.points, 0);
    const bonus = 150; // Bonus for TPA delivery
    const total = basePoints + bonus;

    const newDeposit: DepositHistoryItem = {
      id: Math.random().toString(36).substr(2, 9),
      date: new Date().toLocaleString('id-ID'),
      items: depositItems,
      totalPoints: total,
      totalWeight: (Object.values(selectedWaste) as number[]).reduce((a, b) => a + b, 0),
      status: 'Pending',
      image,
      location,
      userEmail: userData.email || user?.email || '',
      userUid: user?.uid || userData.uid || ''
    };

    await saveUserData({
      ...userData,
      depositHistory: [newDeposit, ...(userData.depositHistory || [])]
    });

    setSelectedWaste({});
    alert("Pengajuan setoran berhasil dikirim! Mohon tunggu verifikasi dari Admin untuk mendapatkan NeuroPoints.");
    setState('main');
  };

  const initUserData = async (currentUser: any) => {
    if (authHandledRef.current) return;
    authHandledRef.current = true;

    try {
      const userRef = doc(db, 'users', currentUser.uid);
      const snapOnce = await getDoc(userRef);

      if (snapOnce.exists()) {
        const data = snapOnce.data() as UserData;
        if (data.isBanned) {
          alert("Akun Anda telah ditangguhkan oleh Admin karena pelanggaran kebijakan.");
          await signOut(auth);
          authHandledRef.current = false;
          setState('login');
          setIsInitializing(false);
          return;
        }

        let updatedData = { ...data };
        let hasChanges = false;
        if (!data.qrToken) {
          updatedData.qrToken = Math.random().toString(36).substr(2, 9);
          hasChanges = true;
        }
        if (hasChanges) {
          await setDoc(userRef, updatedData, { merge: true });
        }

        setUserData({
          ...updatedData,
          email: currentUser.email || updatedData.email || '',
          uid: currentUser.uid,
          displayName: currentUser.displayName || updatedData.displayName || currentUser.email?.split('@')[0] || 'User',
          notifications: updatedData.notifications || []
        });

        const todayStr = new Date().toDateString();
        const lastLoginStr = updatedData.lastLogin || '';
        const yesterdayStr = new Date(Date.now() - 86400000).toDateString();
        if (lastLoginStr !== todayStr) {
          const newStreak = lastLoginStr === yesterdayStr ? (updatedData.streak || 1) + 1 : 1;
          const userRefStreak = doc(db, 'users', currentUser.uid);
          setDoc(userRefStreak, { streak: newStreak, lastLogin: todayStr }, { merge: true });
        }

        setState('welcome');
        setIsInitializing(false);
      } else {
        const initialData: UserData = {
          ...userData,
          uid: currentUser.uid,
          email: currentUser.email || '',
          displayName: currentUser.displayName || currentUser.email?.split('@')[0] || 'User',
          role: 'user',
          level: 'Pemula',
          qrToken: Math.random().toString(36).substr(2, 9),
          isBanned: false,
          notifications: []
        };
        await setDoc(userRef, initialData);
        setUserData(initialData);
        setState('welcome');
        setIsInitializing(false);
      }
    } catch (err) {
      console.error("initUserData error:", err);
      authHandledRef.current = false;
      setIsInitializing(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      authHandledRef.current = false;
      const res = await signInWithPopup(auth, googleProvider);
      if (res?.user) {
        setUser(res.user);
        await initUserData(res.user);
      }
    } catch (error: any) {
      console.error("Login failed:", error?.code, error?.message);
      alert("Gagal login dengan Google. Error: " + (error?.code || error?.message || 'Unknown'));
    }
  };

  const handleStaffLogin = async (identifier: string, pass: string): Promise<boolean> => {
    const idTrim = identifier.trim();
    const passTrim = pass;
    if (!idTrim || !passTrim) {
      alert('Silakan masukkan Email / Username dan Password!');
      return false;
    }

    // 1. Cek Admin atau Super Admin -> Keduanya otomatis diarahkan ke Dashboard Admin!
    const adminUser = import.meta.env.VITE_ADMIN_USER || 'adminNeuroCycle';
    const adminPass = import.meta.env.VITE_ADMIN_PASS || 'DaurUlangSampahmu';
    const superAdminEmail = import.meta.env.VITE_SUPER_ADMIN_EMAIL || 'superadmin@neurocycle.id';
    const superAdminPass = import.meta.env.VITE_SUPER_ADMIN_PASS || 'SuperAdmin123!';

    if (
      (idTrim === adminUser && passTrim === adminPass) ||
      (idTrim.toLowerCase() === superAdminEmail.toLowerCase() && passTrim === superAdminPass)
    ) {
      setState('admin_dashboard');
      return true;
    }

    // 2. Cek Partner (Bank Sampah)
    try {
      const qPartner = query(collection(db, 'partners'), where('email', '==', idTrim));
      const snapPartner = await getDocs(qPartner);
      if (!snapPartner.empty) {
        const partnerDoc = snapPartner.docs[0];
        const partnerData = partnerDoc.data();
        if (!partnerData.password) {
          alert('Akun partner ini belum memiliki password. Silakan gunakan opsi "Atur Password".');
          return false;
        }
        if (partnerData.password !== passTrim) {
          alert('Password partner salah!');
          return false;
        }
        if (partnerData.status !== 'approved') {
          alert('Akun partner belum disetujui oleh admin institusi/admin pusat.');
          return false;
        }
        setPartnerData({ id: partnerDoc.id, ...partnerData });
        setState('partner_dashboard');
        return true;
      }
    } catch (err) {
      console.warn('Check partner login error:', err);
    }

    // 3. Cek Institution Admin
    try {
      const usersRef = collection(db, 'users');
      const qInst = query(usersRef, where('email', '==', idTrim));
      const snapInst = await getDocs(qInst);
      if (!snapInst.empty) {
        const userDoc = snapInst.docs.find((d) => d.data().role === 'institution_admin');
        if (userDoc) {
          const uData = userDoc.data() as any;
          if (uData.password !== passTrim) {
            alert('Password institution admin salah!');
            return false;
          }
          const instId = uData.institutionId;
          if (instId) {
            const instRef = doc(db, 'institutions', instId);
            const instSnap = await getDoc(instRef);
            if (instSnap.exists()) {
              const instData = instSnap.data() as any;
              if (instData.approvalStatus === 'pending') {
                alert('Institusi Anda belum disetujui oleh Admin. Silakan tunggu proses verifikasi.');
                return false;
              }
              if (instData.approvalStatus === 'rejected') {
                alert('Institusi Anda telah ditolak oleh Admin.');
                return false;
              }
            }
          }
          setInstAdminId(userDoc.id);
          setUserData(uData);
          setState('institution_admin_dashboard');
          return true;
        }
      }
    } catch (err) {
      console.warn('Check institution admin login error:', err);
    }

    alert('Email/Username atau password tidak cocok, atau akun belum terdaftar sebagai pengelola!');
    return false;
  };

  const handleAdminLogin = async (u: string, p: string) => {
    const adminUser = import.meta.env.VITE_ADMIN_USER || 'adminNeuroCycle';
    const adminPass = import.meta.env.VITE_ADMIN_PASS || 'DaurUlangSampahmu';

    if (u !== adminUser || p !== adminPass) {
      alert('Username atau password salah!');
      return;
    }

    setState('admin_dashboard');
  };

  const handleSuperAdminLogin = async (email: string, password: string) => {
    const superAdminEmail = import.meta.env.VITE_SUPER_ADMIN_EMAIL || 'superadmin@neurocycle.id';
    const superAdminPass = import.meta.env.VITE_SUPER_ADMIN_PASS || 'SuperAdmin123!';

    if (email !== superAdminEmail || password !== superAdminPass) {
      alert('Email atau password super admin salah!');
      return;
    }

    setState('super_admin_dashboard');
  };

  const handleInstAdminLogin = async (email: string, password: string) => {
    try {
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('email', '==', email));
      const snap = await getDocs(q);

      if (snap.empty) {
        alert('Akun institution admin tidak ditemukan.');
        return;
      }

      const userDoc = snap.docs.find((d) => d.data().role === 'institution_admin');
      if (!userDoc) {
        alert('Akun ini bukan institution admin.');
        return;
      }

      const userData = userDoc.data() as any;

      if (userData.password !== password) {
        alert('Password salah!');
        return;
      }

      const instId = userData.institutionId;
      if (instId) {
        const instRef = doc(db, 'institutions', instId);
        const instSnap = await getDoc(instRef);
        if (instSnap.exists()) {
          const instData = instSnap.data() as any;
          if (instData.approvalStatus === 'pending') {
            alert('Institusi Anda belum disetujui oleh Super Admin. Silakan tunggu proses verifikasi.');
            return;
          }
          if (instData.approvalStatus === 'rejected') {
            alert('Institusi Anda telah ditolak oleh Super Admin. Silakan hubungi Super Admin untuk informasi lebih lanjut.');
            return;
          }
        }
      }

      setInstAdminId(userDoc.id);
      setUserData(userData);
      setState('institution_admin_dashboard');
    } catch (e) {
      console.error('Login institution admin failed:', e);
      alert('Gagal login sebagai institution admin.');
    }
  };

  const handleInstAdminRegister = async (email: string, password: string, name: string, type: string, address: string, phone: string): Promise<boolean> => {
    try {
      if (!email || !password || !name || !address) {
        alert('Semua field wajib harus diisi!');
        return false;
      }

      const adminUid = auth.currentUser?.uid || '';

      const usersRef = collection(db, 'users');
      const existingQuery = query(usersRef, where('email', '==', email));
      const existingSnap = await getDocs(existingQuery);

      if (!existingSnap.empty) {
        const existingData = existingSnap.docs[0].data() as any;
        if (existingData.role === 'institution_admin') {
          alert('Email ini sudah terdaftar sebagai institution admin!');
          return false;
        }
        await deleteDoc(existingSnap.docs[0].ref);
      }

      const newInstRef = doc(collection(db, 'institutions'));
      await setDoc(newInstRef, {
        name: name.trim(),
        type,
        email,
        phone,
        address,
        code: '',
        status: 'pending',
        approvalStatus: 'pending',
        createdAt: new Date().toISOString(),
        createdBy: adminUid,
        adminUid: ''
      });

      const newUserRef = doc(collection(db, 'users'));
      await setDoc(newUserRef, {
        email,
        password,
        role: 'institution_admin',
        institutionId: newInstRef.id,
        institutionName: name.trim(),
        displayName: email.split('@')[0],
        points: 0,
        scans: 0,
        level: 'Pemula',
        streak: 0,
        lastLogin: new Date().toDateString(),
        mascotName: 'Eco',
        qrToken: Math.random().toString(36).substr(2, 9),
        isBanned: false,
        notifications: [],
        scanHistory: [],
        claimHistory: [],
        depositHistory: [],
        history: []
      });

      await updateDoc(newInstRef, { adminUid: newUserRef.id });

      const superAdminUsers = (await getDocs(query(usersRef, where('role', '==', 'super_admin')))).docs;
      const notifPromises = superAdminUsers.map(async (adminDoc) => {
        const adminData = adminDoc.data() as UserData;
        const notifs = [...(adminData.notifications || [])];
        notifs.unshift({
          id: Math.random().toString(36).substr(2, 9),
          title: 'Institusi Baru Mendaftar',
          message: `Institusi "${name.trim()}" (${type}) mendaftar sebagai Institution Admin. Email: ${email}. Harap verifikasi di dashboard Super Admin.`,
          date: new Date().toLocaleString('id-ID'),
          type: 'info',
          isRead: false
        });
        await updateDoc(doc(db, 'users', adminDoc.id), { notifications: notifs });
      });
      await Promise.all(notifPromises);

      alert('Pendaftaran institusi berhasil! Data Anda akan diverifikasi oleh Super Admin. Setelah disetujui, Anda bisa login.');
      return true;
    } catch (e) {
      console.error('Register institution admin failed:', e);
      alert('Gagal mendaftar sebagai institution admin.');
      return false;
    }
  };

  const handlePartnerLogin = async (email: string, password: string) => {
    try {
      const q = query(collection(db, 'partners'), where('email', '==', email));
      const snap = await getDocs(q);

      if (snap.empty) {
        alert('Akun partner tidak ditemukan.');
        return;
      }

      const partnerDoc = snap.docs[0];
      const partnerData = partnerDoc.data();

      if (!partnerData.password) {
        alert('Akun partner ini belum memiliki password. Akun ini dibuat sebelum sistem password diaktifkan. Silakan klik "Atur Password" di bawah form login untuk membuat password baru.');
        return;
      }

      if (partnerData.password !== password) {
        alert('Password salah!');
        return;
      }

      if (partnerData.status !== 'approved') {
        alert('Akun partner belum disetujui oleh admin institusi.');
        return;
      }

      setPartnerData({ id: partnerDoc.id, ...partnerData });
      setState('partner_dashboard');
    } catch (e) {
      console.error('Partner login failed:', e);
      alert('Gagal login sebagai partner.');
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.error("Sign out error", e);
    }
    setUser(null);
    authHandledRef.current = false;
    setInstAdminId(null);
    setState('login');
  };


  useEffect(() => {
    syncMissionStatuses();
  }, []);

  useEffect(() => {
    let unsubscribeSnapshot: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);

      if (currentUser) {
        if (unsubscribeSnapshot) {
          unsubscribeSnapshot();
          unsubscribeSnapshot = null;
        }

        if (stateRef.current === 'login' || !authHandledRef.current) {
          await initUserData(currentUser);
        }

        const userRef = doc(db, 'users', currentUser.uid);
        unsubscribeSnapshot = onSnapshot(userRef, (docSnap) => {
          if (!docSnap.exists()) return;
          
          const data = docSnap.data() as UserData;
          let updatedData = { ...data };
          let hasChanges = false;

          if (!data.qrToken) {
            updatedData.qrToken = Math.random().toString(36).substr(2, 9);
            hasChanges = true;
          }

          if (hasChanges) {
            setDoc(userRef, updatedData, { merge: true });
          }

          setUserData({
            ...updatedData,
            email: currentUser.email || updatedData.email || '',
            uid: currentUser.uid,
            displayName: currentUser.displayName || updatedData.displayName || currentUser.email?.split('@')[0] || 'User',
            notifications: updatedData.notifications || []
          });

          const todayStr = new Date().toDateString();
          const lastLoginStr = updatedData.lastLogin || '';
          const yesterdayStr = new Date(Date.now() - 86400000).toDateString();
          if (lastLoginStr !== todayStr) {
            const newStreak = lastLoginStr === yesterdayStr ? (updatedData.streak || 1) + 1 : 1;
            const userRefStreak = doc(db, 'users', currentUser.uid);
            setDoc(userRefStreak, { streak: newStreak, lastLogin: todayStr }, { merge: true });
          }
        }, (error) => {
          console.error("Firestore snapshot error:", error);
        });
      } else {
        if (unsubscribeSnapshot) unsubscribeSnapshot();
        unsubscribeSnapshot = null;
        authHandledRef.current = false;
        setUser(null);
        setState('login');
        setIsInitializing(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeSnapshot) unsubscribeSnapshot();
    };
  }, []);

  const saveUserData = async (newData: UserData) => {
    const authUser = auth.currentUser || user;
    const persistedData: UserData = {
      ...newData,
      uid: authUser?.uid || newData.uid,
      email: authUser?.email || newData.email || '',
      displayName: authUser?.displayName || newData.displayName || authUser?.email?.split('@')[0] || 'User',
      notifications: newData.notifications || [],
      scanHistory: newData.scanHistory || [],
      depositHistory: newData.depositHistory || [],
      claimHistory: newData.claimHistory || [],
      history: newData.history || []
    };

    setUserData(persistedData);
    if (authUser?.uid) {
      try {
        const userRef = doc(db, 'users', authUser.uid);
        await setDoc(userRef, persistedData, { merge: true });
      } catch (error: any) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        console.error("Error saving data to Firestore:", error);
        await logError({
          severity: 'ERROR',
          type: 'firebase_user_data_save_failed',
          message: `Failed to save user data: ${errorMsg}`,
          context: 'user_data_sync',
          userId: authUser.uid,
          userEmail: authUser.email || undefined,
          functionName: 'saveUserData',
          stack: error instanceof Error ? error.stack : undefined,
          metadata: { dataSize: JSON.stringify(persistedData).length }
        });
      }
    }
    return persistedData;
  };

  const compressImage = (base64Str: string): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = base64Str;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 640;
        const MAX_HEIGHT = 640;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = Math.round(width);
        canvas.height = Math.round(height);
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.80));
      };
    });
  };

  const createThumbnail = (base64Str: string): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = base64Str;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const SIZE = 160;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > SIZE) {
            height = Math.round((height * SIZE) / width);
            width = SIZE;
          }
        } else {
          if (height > SIZE) {
            width = Math.round((width * SIZE) / height);
            height = SIZE;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.70));
      };
      img.onerror = () => resolve(base64Str);
    });
  };

  const handleImageInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setState('scanning');

    try {
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const originalBase64 = await base64Promise;
      setProgressMsg('Mengoptimalkan gambar...');
      const compressedBase64 = await compressImage(originalBase64);
      setScannedImage(compressedBase64);
      const thumbnailBase64 = await createThumbnail(compressedBase64);

      const pureBase64 = compressedBase64.split(',')[1];

      setProgressMsg('Menganalisis jenis sampah dengan AI...');
      let analysis: WasteAnalysis;
      try {
        analysis = await analyzeWaste(pureBase64, user?.uid || userData.uid);
        } catch (e: any) {
          if (e?.message?.includes('BUKAN_SAMPAH')) throw e;
          analysis = {
            name: 'Sampah Campuran',
            category: 'Anorganik',
            composition: [{ material: 'mixed', percentage: 100, description: 'Tidak dapat mengidentifikasi jenis sampah secara pasti.' }],
            disposalGuide: 'Pisahkan sampah berdasarkan jenis: organik, anorganik, plastik, kertas, logam, atau kaca.',
            recyclable: true,
            accuracy: 0.3,
            tips: 'Pastikan gambar sampah terlihat jelas dan pencahayaan cukup.',
            environmentalImpact: 'Mengurangi limbah di TPA.',
            creativeIdeas: ['Daur ulang', 'Kompos'],
            impactStats: { co2Saved: 0.1, waterSaved: 1, energySaved: 0.05 },
          };
        }
       setResult(analysis);

      // Handle non-waste items - don't award points
      if (analysis.isNotWaste || analysis.category === 'Bukan Sampah') {
        alert(`🚫 Item ini bukan sampah: ${analysis.name}. Tidak mendapatkan poin.`);
        setState('main');
        return;
      }

      // Award points & update history
      const newPoints = userData.points + 25;
      const newScans = userData.scans + 1;

      const todayDate = new Date();
      const todayFormatted = todayDate.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit' });
      const fullDate = todayDate.toLocaleString('id-ID');

      // Add to Scan History
      const newScanItem: ScanHistoryItem = {
        id: Math.random().toString(36).substr(2, 9),
        name: analysis.name,
        category: analysis.category,
        date: fullDate,
        timestamp: todayDate.getTime(),
        impact: {
          co2: analysis.impactStats.co2Saved,
          water: analysis.impactStats.waterSaved,
          energy: analysis.impactStats.energySaved,
        },
        image: thumbnailBase64 || compressedBase64,
        photoUrl: thumbnailBase64 || compressedBase64
      };

      const existingRecordIdx = userData.history.findIndex(h => h.date === todayFormatted);

      let newHistory = [...userData.history];
      const newImpact = analysis.impactStats;

      if (existingRecordIdx >= 0) {
        newHistory[existingRecordIdx] = {
          ...newHistory[existingRecordIdx],
          co2: newHistory[existingRecordIdx].co2 + newImpact.co2Saved,
          water: newHistory[existingRecordIdx].water + newImpact.waterSaved,
          energy: newHistory[existingRecordIdx].energy + newImpact.energySaved,
        };
      } else {
        newHistory.push({
          date: todayFormatted,
          co2: newImpact.co2Saved,
          water: newImpact.waterSaved,
          energy: newImpact.energySaved,
        });
      }

      if (newHistory.length > 7) newHistory = newHistory.slice(-7);

      let newLevel = userData.level;
      const totalDeposits = userData.depositHistory?.length || 0;
      const totalKg = userData.depositHistory?.reduce((a, d) => a + (d.totalWeight || 0), 0) || 0;
      const score = newScans + (totalDeposits * 3) + Math.floor(totalKg * 0.5);
      if (score >= 1000) newLevel = 'NeuroHero';
      else if (score >= 750) newLevel = 'Eco Legend';
      else if (score >= 500) newLevel = 'Green Master';
      else if (score >= 350) newLevel = 'Eco Warrior';
      else if (score >= 200) newLevel = 'Pahlawan Bumi';
      else if (score >= 100) newLevel = 'Penjaga Alam';
      else if (score >= 50) newLevel = 'Pemilah Aktif';
      else if (score >= 25) newLevel = 'Pecinta Hijau';
      else if (score >= 10) newLevel = 'Penjelajah';
      else newLevel = 'Pemula';

      // Hitung streak harian otomatis
      const today = new Date().toDateString();
      const lastLogin = userData.lastLogin;
      const yesterday = new Date(Date.now() - 86400000).toDateString();
      let newStreak = userData.streak || 1;
      if (lastLogin !== today) {
        newStreak = lastLogin === yesterday ? newStreak + 1 : 1;
      }

      await saveUserData({
        ...userData,
        points: newPoints,
        scans: newScans,
        level: newLevel,
        streak: newStreak,
        lastLogin: today,
        history: newHistory,
        scanHistory: [newScanItem, ...(userData.scanHistory || [])].slice(0, 30)
      });

      setState('result');
    } catch (err: any) {
      console.error("Detail Error Pemindaian:", err);
      const errorMsg = err.message || 'Gagal memproses gambar.';

      if (errorMsg.includes('BUKAN_SAMPAH')) {
        const cleanMsg = errorMsg.replace('BUKAN_SAMPAH:', '').trim();
        alert(`🚫 ${cleanMsg}`);
        setState('main');
        return;
      }
      
      // Log error with context
      let errorType = 'scan_analysis_failed';
      if (errorMsg.toLowerCase().includes('timeout')) {
        errorType = 'scan_timeout';
      } else if (errorMsg.toLowerCase().includes('api')) {
        errorType = 'scan_api_error';
      } else if (errorMsg.toLowerCase().includes('image')) {
        errorType = 'scan_invalid_image';
      }
      
      await logError({
        severity: 'ERROR',
        type: errorType,
        message: errorMsg,
        context: 'waste_scan',
        userId: user?.uid || userData.uid,
        userEmail: user?.email || userData.email || '',
        functionName: 'handleImageInput',
        stack: err instanceof Error ? err.stack : undefined,
        metadata: { fileName: (e.target.files?.[0])?.name }
      });
      
      const userFriendlyError = errorMsg.toLowerCase().includes('image input')
        ? 'Model gambar sedang tidak dapat digunakan. Coba ambil foto ulang atau pilih gambar lain.'
        : errorMsg;
      alert(`Gagal memindai gambar: ${userFriendlyError}`);
      setState('main');
    } finally {
      setLoading(false);
      // Reset input values so the same image can be picked again if needed
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (galleryInputRef.current) galleryInputRef.current.value = '';
    }
  };

  const deleteHistory = (id: string) => {
    const newHistory = (userData.scanHistory || []).filter(item => item.id !== id);
    saveUserData({ ...userData, scanHistory: newHistory });
  };

  const clearAllScanHistory = () => {
    if (!window.confirm("Apakah Anda yakin ingin menghapus semua riwayat scan sampah? Tindakan ini tidak dapat dibatalkan.")) return;
    saveUserData({ ...userData, scanHistory: [] });
  };

  const resetScanner = () => {
    setResult(null);
    setScannedImage(null);
    const backTo = prevState || 'main';
    setPrevState(null);
    setState(backTo);
  };

  const handleClaimReward = async (offer: any) => {
    if (userData.points < offer.points) return;

    const newPoints = userData.points - offer.points;
    const today = new Date().toLocaleString('id-ID');

    const newClaim: ClaimHistoryItem = {
      id: Math.random().toString(36).substr(2, 9),
      title: offer.title,
      points: offer.points,
      date: today,
      status: 'Pending',
      userEmail: userData.email || user?.email || '',
      userUid: user?.uid || userData.uid || ''
    };

    const updatedData = {
      ...userData,
      points: newPoints,
      claimHistory: [newClaim, ...(userData.claimHistory || [])]
    };

    try {
      await saveUserData(updatedData);
    } catch (e: any) {
      await logError({
        severity: 'ERROR',
        type: 'claim_reward_failed',
        message: e?.message || 'Gagal mengajukan klaim hadiah',
        context: 'claim_reward',
        userId: user?.uid || userData.uid,
        userEmail: userData.email || user?.email || '',
        functionName: 'handleClaimReward',
        stack: e instanceof Error ? e.stack : undefined,
        metadata: { rewardTitle: offer.title, points: offer.points }
      });
      alert('Gagal mengajukan klaim: ' + e.message);
      return;
    }

    const adminIG = 'neurocycle.id';
    const dmMessage = encodeURIComponent(
      `Halo Admin NeuroCycle! 👋\n\nSaya ingin menukarkan poin saya:\n\n🎁 Hadiah: ${offer.title}\n💰 Poin: ${offer.points} NP\n🆔 ID Klaim: ${newClaim.id}\n📧 Email: ${userData.email}\n\nMohon konfirmasi dan instruksi selanjutnya. Terima kasih!`
    );
    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    const instagramUrl = isMobile
      ? `instagram://user?username=${adminIG}`
      : `https://ig.me/m/${adminIG}`;
    window.open(instagramUrl, '_blank');
    const plainMessage = `Halo Admin NeuroCycle! Saya ingin menukarkan poin saya. Hadiah: ${offer.title} | Poin: ${offer.points} NP | ID Klaim: ${newClaim.id} | Email: ${userData.email}. Mohon konfirmasi. Terima kasih!`;
    navigator.clipboard.writeText(plainMessage).then(() => {
      alert(`✅ Klaim berhasil diajukan!\n\nPesan sudah disalin ke clipboard.\nInstagram DM admin sudah terbuka — paste pesan tersebut untuk konfirmasi klaim kamu.\n\nID Klaim: ${newClaim.id}`);
    }).catch(() => {
      alert(`✅ Klaim berhasil diajukan!\n\nSilakan DM Instagram @neurocycle.id dengan menyebutkan:\n- Hadiah: ${offer.title}\n- ID Klaim: ${newClaim.id}\n- Email: ${userData.email}`);
    });
  };

  const chartData = useMemo(() => userData.history, [userData.history]);

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-stone-900 flex items-center justify-center">
        <Loader2 className="animate-spin text-emerald-500" size={48} />
      </div>
    );
  }

  const isUserDesktopScreen = isDesktop &&
    state !== 'login' &&
    state !== 'welcome' &&
    state !== 'admin_dashboard' &&
    state !== 'super_admin_dashboard' &&
    state !== 'institution_admin_dashboard' &&
    state !== 'partner_dashboard';

  // Main UI Render
  return (
    <div
      className={`min-h-screen transition-all duration-300 ${
        state === 'login' ? 'bg-stone-900' : 'bg-[#F9FAF9]'
      } ${
        isDesktop
          ? 'w-full flex'
          : 'max-w-md mx-auto pb-32 shadow-2xl relative border-x border-stone-200/60'
      }`}
    >
      {/* Global View Mode Switcher: hanya tampil sebagai floating pill di Mobile Mode atau halaman login/welcome */}
      {(!isDesktop || state === 'login' || state === 'welcome') && (
        <ViewModeSwitcher currentMode={viewMode} onToggle={handleToggleViewMode} />
      )}

      {/* Desktop Left Sidebar (Hanya tampil di Mode Desktop & Layar Pengguna) */}
      {isUserDesktopScreen && (
        <DesktopSidebar
          activeState={state}
          onNavigate={(nextState) => setState(nextState)}
          onScan={() => setState('scan_options')}
          onShowQR={() => setShowUserQR(true)}
          onShowNotifications={() => setShowNotifications(true)}
          onLogout={async () => {
            if (window.confirm("Apakah anda yakin ingin keluar dari aplikasi?")) {
              await handleLogout();
            }
          }}
          userData={userData}
          unreadCount={userData.notifications.filter(n => !n.isRead).length}
          viewMode={viewMode}
          onToggleViewMode={handleToggleViewMode}
        />
      )}

      {/* Main Content Area */}
      <div className={isUserDesktopScreen ? "flex-1 min-w-0 min-h-screen flex flex-col overflow-x-hidden" : "w-full"}>
        <AnimatePresence mode="wait">
        {state === 'login' && (
          <LoginScreen
            onGoogleLogin={handleGoogleLogin}
            onStaffLogin={handleStaffLogin}
            onOpenPartnerRegister={() => setShowPartnerSelfSubmit(true)}
            onOpenInstRegister={() => setShowInstRegisterModal(true)}
          />
        )}
        {state === 'admin_dashboard' && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-50">
            <AdminDashboard
              onLogout={async () => {
                if (window.confirm("Apakah anda yakin ingin logout dari panel Admin?")) {
                  await handleLogout();
                }
              }}
            />
          </div>
        )}
        {state === 'super_admin_dashboard' && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-50">
            <AdminDashboard
              onLogout={async () => {
                if (window.confirm("Apakah anda yakin ingin logout dari Dashboard Admin?")) {
                  await handleLogout();
                }
              }}
            />
          </div>
        )}
        {state === 'institution_admin_dashboard' && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-50">
            <InstitutionAdminDashboard
              adminUserId={instAdminId}
              onLogout={async () => {
                if (window.confirm("Apakah anda yakin ingin logout dari panel Institution Admin?")) {
                  await handleLogout();
                }
              }}
            />
          </div>
        )}
        {state === 'partner_dashboard' && partnerData && (
          <div className="fixed inset-0 z-[100] overflow-y-auto bg-stone-50">
            <PartnerDashboard
              partnerId={partnerData.id}
              onClose={() => {
                setPartnerData(null);
                setState('login');
              }}
            />
          </div>
        )}
        {state === 'scan_options' && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-stone-900/90 backdrop-blur-sm z-70 flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -20, opacity: 0 }}
              className="w-full max-w-sm bg-white rounded-4xl p-6 shadow-2xl"
            >
              <h2 className="text-2xl font-display font-bold text-stone-900 mb-3">Scan Sampah</h2>
              <p className="text-sm text-stone-500 mb-6">Pilih foto dari kamera atau galeri untuk menganalisis sampahmu.</p>
              <div className="grid gap-4">
                <button
                  type="button"
                  onClick={() => { setState('main'); setTimeout(() => fileInputRef.current?.click(), 100); }}
                  className="w-full py-4 rounded-3xl bg-emerald-600 text-white font-bold shadow-lg shadow-emerald-200/50 hover:bg-emerald-700 transition-all flex items-center justify-center gap-2.5 cursor-pointer active:scale-95"
                >
                  <Camera size={19} />
                  <span>Ambil Foto Kamera</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setState('main'); setTimeout(() => galleryInputRef.current?.click(), 100); }}
                  className="w-full py-4 rounded-3xl bg-stone-900 text-white font-bold shadow-lg shadow-stone-300/30 hover:bg-stone-800 transition-all flex items-center justify-center gap-2.5 cursor-pointer active:scale-95"
                >
                  <ImageIcon size={19} />
                  <span>Unggah dari Galeri</span>
                </button>
                <button
                  type="button"
                  onClick={() => setState('main')}
                  className="w-full py-3.5 rounded-3xl bg-stone-100 text-stone-700 font-semibold hover:bg-stone-200 transition-all cursor-pointer active:scale-95"
                >
                  Batal
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
        {state === 'welcome' && <WelcomeScreen onStart={() => setState('main')} />}
        {state === 'about' && <AboutScreen onBack={() => setState('main')} />}
        {state === 'redemption' && (
          <RedemptionCenter
            points={userData.points}
            onBack={() => setState('main')}
            onClaim={handleClaimReward}
          />
        )}

        {state === 'scanning' && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-white/90 backdrop-blur-sm z-60 flex flex-col items-center justify-center p-8 text-center"
          >
            <div className="relative w-48 h-48 mb-8">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                className="absolute inset-0 border-4 border-emerald-500 border-t-transparent rounded-full"
              />
              <div className="absolute inset-4 rounded-full bg-emerald-100 flex items-center justify-center">
                <Loader2 size={48} className="text-emerald-600 animate-pulse" />
              </div>
            </div>
            <h2 className="text-2xl font-display font-bold text-emerald-800 mb-2">Sedang Memindai...</h2>
            <p className="text-stone-500">{progressMsg}</p>
          </motion.div>
        )}

        {state === 'main' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={isDesktop ? "max-w-7xl mx-auto px-6 py-8 pb-32 w-full" : "p-6"}
          >
            {/* Top Greeting & Header */}
            {isDesktop ? (
              <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-800 rounded-4xl p-8 mb-8 text-white relative overflow-hidden shadow-xl shadow-emerald-950/15">
                <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-400/20 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute -bottom-10 left-1/3 w-64 h-64 bg-teal-300/15 rounded-full blur-3xl pointer-events-none" />

                <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-500/30 text-emerald-200 border border-emerald-400/30 px-3 py-1 rounded-full">
                        🌿 Portal Pengguna
                      </span>
                      <span className="text-[10px] font-bold text-emerald-200">
                        Level {userData.level || 'Pemilah'}
                      </span>
                    </div>
                    <h2 className="text-3xl font-display font-black tracking-tight text-white">
                      Selamat Datang Kembali, {userData.displayName || 'Pemilah'}!
                    </h2>
                    <p className="text-xs text-emerald-100/90 max-w-xl mt-1">
                      Setiap sampah yang kamu pilah dan setorkan membawa dampak nyata bagi kelestarian lingkungan dan memberikan bonus NeuroPoints melimpah.
                    </p>
                  </div>

                  {/* Dual Stat Cards: NeuroFlame & NeuroPoints */}
                  <div className="flex items-center gap-3 shrink-0 flex-wrap lg:flex-nowrap">
                    {/* NeuroFlame Streak Card */}
                    <div
                      onClick={() => setState('daily_missions')}
                      className="flex items-center gap-3.5 bg-gradient-to-br from-orange-500/20 via-amber-500/15 to-transparent hover:from-orange-500/30 hover:via-amber-500/25 backdrop-blur-md border border-orange-300/30 hover:border-orange-300/50 rounded-3xl p-4 sm:p-5 cursor-pointer transition-all hover:scale-102 group shadow-lg"
                      title="Klik untuk melihat Misi Harian & menjaga NeuroFlame tetap menyala!"
                    >
                      <div className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-tr from-orange-600 via-amber-500 to-yellow-400 text-white flex items-center justify-center shadow-md shadow-orange-950/20 group-hover:scale-105 transition-transform overflow-hidden">
                        <Flame size={28} className="text-white drop-shadow-md animate-pulse" />
                        <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-black uppercase tracking-widest text-orange-300">
                            NeuroFlame
                          </span>
                          <span className="w-1.5 h-1.5 rounded-full bg-orange-400 animate-ping" />
                        </div>
                        <h3 className="text-2xl sm:text-3xl font-display font-black text-white tracking-tight flex items-baseline gap-1">
                          {userData.streak || 1}
                          <span className="text-xs sm:text-sm text-orange-200 font-bold">Hari</span>
                        </h3>
                        <span className="text-[10px] text-orange-200/90 font-semibold group-hover:underline flex items-center gap-1">
                          {userData.mascotName || 'Api Menyala'} 🔥
                        </span>
                      </div>
                    </div>

                    {/* NeuroPoints Showcase Card */}
                    <div
                      onClick={() => setState('redemption')}
                      className="flex items-center gap-3.5 bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/25 hover:border-white/40 rounded-3xl p-4 sm:p-5 cursor-pointer transition-all hover:scale-102 group shrink-0 shadow-lg"
                      title="Klik untuk menukar NeuroPoints"
                    >
                      <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-tr from-amber-400 to-yellow-300 text-amber-950 flex items-center justify-center shadow-md group-hover:rotate-6 transition-transform">
                        <Coins size={28} className="text-amber-950" />
                      </div>
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                          Saldo NeuroPoints
                        </p>
                        <h3 className="text-2xl sm:text-3xl font-display font-black text-white tracking-tight">
                          {(userData.points || 0).toLocaleString('id-ID')}
                          <span className="text-xs sm:text-sm text-amber-300 ml-1 font-bold">NP</span>
                        </h3>
                        <span className="text-[10px] text-emerald-200 font-semibold group-hover:underline">
                          Tukar Hadiah Menarik →
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* Mobile Header */
              <div className="flex items-center justify-between mb-8 relative">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 flex items-center justify-center shrink-0">
                    <img src="/logo_NeuroCycle.png" alt="NeuroCycle" className="w-full h-full object-contain drop-shadow-[0_8px_16px_rgba(0,0,0,0.18)]" />
                  </div>
                  <div>
                    <h1 className="text-xl font-display font-bold text-emerald-900 leading-tight">Halo!</h1>
                    <p className="mt-2 text-sm font-sans font-semibold text-stone-700 leading-tight">{userData.email || user?.email || 'Email belum tersedia'}</p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => setShowNotifications(true)}
                    className="relative p-3 bg-white rounded-2xl border border-stone-100 shadow-sm active:scale-95 transition-transform"
                  >
                    <Bell size={18} className="text-stone-400" />
                    {userData.notifications.filter(n => !n.isRead).length > 0 && (
                      <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white" />
                    )}
                  </button>
                  <button
                    onClick={() => {
                      if (window.confirm("Apakah anda yakin ingin keluar dari aplikasi?")) {
                        handleLogout();
                      }
                    }}
                    className="flex items-center gap-2 px-3 py-2 bg-red-50 rounded-2xl border border-red-100 shadow-sm active:scale-95 transition-transform"
                  >
                    <div className="w-5 h-5 bg-red-100 rounded-lg flex items-center justify-center text-red-600">
                      <LogOut size={12} />
                    </div>
                  </button>
                  <button
                    onClick={() => setState('about')}
                    className="flex items-center gap-2 px-3 py-2 bg-white rounded-2xl border border-stone-100 shadow-sm active:scale-95 transition-transform"
                  >
                    <div className="w-5 h-5 bg-emerald-100 rounded-lg flex items-center justify-center text-emerald-600">
                      <Info size={12} />
                    </div>
                    <span className="text-[10px] font-black text-stone-500 uppercase tracking-widest hidden sm:inline">Tentang</span>
                  </button>
                </div>
              </div>
            )}

            {/* Auto-Slide Information Banner (NeuroCycle Intro, Bank Sampah, Reward Marketplace, & Kemitraan) */}
            <HomeInfoBanner
              onScan={() => setState('scan_options')}
              onGoToDeposit={() => setState('waste_bank_list')}
              onGoToRedemption={() => setState('redemption')}
              onGoToEducation={() => setState('education_list')}
              onOpenPartnerRegister={() => setShowPartnerSelfSubmit(true)}
              onOpenInstRegister={() => setShowInstRegisterModal(true)}
              userPoints={userData.points || 0}
              isDesktop={isDesktop}
            />

            {/* Quick Actions Row (3-Column Action Grid on Desktop, 1-Column on Mobile) */}
            <div className={isDesktop ? "grid grid-cols-3 gap-4 mb-8" : "grid grid-cols-1 gap-3 mb-6"}>
              {/* Card 1: Bank Sampah */}
              <motion.div
                whileHover={{ y: -3, scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setState('waste_bank_list')}
                className="bg-white p-5 rounded-3xl border border-stone-200/80 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all cursor-pointer flex items-center gap-4 group"
              >
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-110 group-hover:bg-emerald-600 group-hover:text-white transition-all shrink-0">
                  <Recycle size={24} />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-display font-black text-sm text-stone-900 group-hover:text-emerald-700 transition-colors">
                    Bank Sampah
                  </h4>
                  <p className="text-[11px] text-stone-500 font-medium truncate mt-0.5">
                    Setor sampah & raih poin
                  </p>
                </div>
                <div className="w-7 h-7 rounded-full bg-stone-100 flex items-center justify-center text-stone-400 group-hover:bg-emerald-100 group-hover:text-emerald-700 transition-colors">
                  <ChevronRight size={14} />
                </div>
              </motion.div>

              {/* Card 2: Misi Harian & Quiz */}
              <motion.div
                whileHover={{ y: -3, scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setState('daily_missions')}
                className="bg-white p-5 rounded-3xl border border-stone-200/80 shadow-xs hover:border-amber-300 hover:shadow-md transition-all cursor-pointer flex items-center gap-4 group"
              >
                <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:scale-110 group-hover:bg-amber-500 group-hover:text-white transition-all shrink-0">
                  <Award size={24} />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-display font-black text-sm text-stone-900 group-hover:text-amber-700 transition-colors">
                    Misi & Quiz
                  </h4>
                  <p className="text-[11px] text-stone-500 font-medium truncate mt-0.5">
                    Tantangan harian & bonus
                  </p>
                </div>
                <div className="w-7 h-7 rounded-full bg-stone-100 flex items-center justify-center text-stone-400 group-hover:bg-amber-100 group-hover:text-amber-700 transition-colors">
                  <ChevronRight size={14} />
                </div>
              </motion.div>

              {/* Card 3: Papan Peringkat Top 3 */}
              <motion.div
                whileHover={{ y: -3, scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setState('leaderboard')}
                className="bg-white p-5 rounded-3xl border border-stone-200/80 shadow-xs hover:border-yellow-300 hover:shadow-md transition-all cursor-pointer flex items-center gap-4 group"
              >
                <div className="w-12 h-12 rounded-2xl bg-yellow-50 text-yellow-600 flex items-center justify-center group-hover:scale-110 group-hover:bg-yellow-500 group-hover:text-white transition-all shrink-0">
                  <Trophy size={24} />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-display font-black text-sm text-stone-900 group-hover:text-yellow-700 transition-colors">
                    Peringkat Juara
                  </h4>
                  <p className="text-[11px] text-stone-500 font-medium truncate mt-0.5">
                    Top 3 medali & reward
                  </p>
                </div>
                <div className="w-7 h-7 rounded-full bg-stone-100 flex items-center justify-center text-stone-400 group-hover:bg-yellow-100 group-hover:text-yellow-700 transition-colors">
                  <ChevronRight size={14} />
                </div>
              </motion.div>
            </div>


            {/* Level Timeline */}
            <LevelTimeline
              currentScans={userData.scans}
              currentDeposits={userData.depositHistory?.length || 0}
              totalDepositKg={userData.depositHistory?.reduce((a, d) => a + (d.totalWeight || 0), 0) || 0}
            />

            {/* Points & Level Card */}
            <div className="bg-emerald-600 rounded-4xl p-8 text-white mb-8 shadow-xl shadow-emerald-200 relative overflow-hidden">
              <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-white/10 rounded-full blur-2xl" />
              <div className="flex justify-between items-start mb-6">
                <div>
                  <p className="text-emerald-100 text-xs uppercase tracking-widest font-bold mb-1 opacity-80">NeuroPoints</p>
                  <h2 className="text-5xl font-display font-bold">{userData.points}</h2>
                </div>
                <div className="p-4 bg-white/10 rounded-2xl backdrop-blur-md">
                  <Award size={32} />
                </div>
              </div>
              <div className="space-y-4">
                {(() => {
                  const totalDeposits = userData.depositHistory?.length || 0;
                  const totalKg = userData.depositHistory?.reduce((a, d) => a + (d.totalWeight || 0), 0) || 0;
                  const score = userData.scans + (totalDeposits * 3) + Math.floor(totalKg * 0.5);
                  const levels = [
                    { score: 0,    label: 'Pemula' },
                    { score: 10,   label: 'Penjelajah' },
                    { score: 25,   label: 'Pecinta Hijau' },
                    { score: 50,   label: 'Pemilah Aktif' },
                    { score: 100,  label: 'Penjaga Alam' },
                    { score: 200,  label: 'Pahlawan Bumi' },
                    { score: 350,  label: 'Eco Warrior' },
                    { score: 500,  label: 'Green Master' },
                    { score: 750,  label: 'Eco Legend' },
                    { score: 1000, label: 'NeuroHero' },
                  ];
                  const currentIdx = levels.filter(l => score >= l.score).length - 1;
                  const current = levels[currentIdx];
                  const next = levels[currentIdx + 1];
                  const progress = next
                    ? ((score - current.score) / (next.score - current.score)) * 100
                    : 100;
                  return (
                    <>
                      <div className="flex justify-between text-[10px] text-emerald-100 font-bold uppercase tracking-widest">
                        <span>Level: {current.label}</span>
                        <span>{next ? `${next.score - score} pts menuju ${next.label}` : 'MAX LEVEL 🌟'}</span>
                      </div>
                      <div className="h-2 bg-white/20 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${progress}%` }}
                          className="h-full bg-white shadow-[0_0_15px_rgba(255,255,255,0.6)]"
                        />
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-emerald-100 bg-white/10 p-2 rounded-xl">
                        <Info size={12} />
                        <span>Skor: {score} pts · Scan {userData.scans}x · Setor {totalDeposits}x · {totalKg.toFixed(1)}kg</span>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>

            {/* Deposit Status Summary */}
            <div className="bg-white rounded-4xl p-6 shadow-sm border border-stone-100 mb-8">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-display font-bold text-stone-800">Riwayat Setoran</h3>
                  <p className="text-xs text-stone-400">Lihat status pengajuan setoran sampahmu.</p>
                </div>
                <button
                  onClick={() => setState('user_dashboard')}
                  className="text-emerald-600 text-xs font-bold uppercase tracking-widest"
                >
                  Lihat Semua
                </button>
              </div>
              {userData.depositHistory && userData.depositHistory.length > 0 ? (
                <div className="space-y-3">
                  {userData.depositHistory.slice(0, 2).map((deposit) => (
                    <div key={deposit.id} className="rounded-3xl border border-stone-100 p-4 bg-stone-50">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="text-sm font-bold text-stone-800">{deposit.date}</p>
                          <p className="text-[11px] text-stone-500 mt-1">{deposit.totalWeight.toFixed(1)} kg — {deposit.items.length} jenis</p>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-[10px] font-black ${deposit.status === 'Pending' ? 'bg-amber-100 text-amber-700' : deposit.status === 'Approved' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'}`}>
                          {deposit.status}
                        </span>
                      </div>
                    </div>
                  ))}
                  {userData.depositHistory.length > 2 && (
                    <p className="text-[10px] text-stone-400 text-right">Menampilkan 2 entri terbaru.</p>
                  )}
                </div>
              ) : (
                <div className="text-center py-10 rounded-3xl border border-dashed border-stone-200 bg-stone-50">
                  <p className="text-sm text-stone-400">Belum ada pengajuan setoran. Ayo mulai setor sampah!</p>
                </div>
              )}
            </div>

            {/* Jejak Hijau Chart */}
            <div className="bg-white rounded-4xl p-6 shadow-sm border border-stone-100 mb-8 overflow-hidden">
              <div className="flex items-center justify-between mb-6 px-2">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-emerald-50 rounded-xl text-emerald-600">
                    <BarChart3 size={18} />
                  </div>
                  <h3 className="text-lg font-display font-bold text-stone-800">Jejak Hijau</h3>
                </div>
                <TrendingDown size={18} className="text-emerald-500" />
              </div>

              <div className="h-40 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="colorCo2" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="date" hide />
                    <YAxis hide />
                    <RechartsTooltip
                      contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 4px 20px -5px rgba(0,0,0,0.1)' }}
                      itemStyle={{ color: '#047857', fontWeight: 'bold' }}
                    />
                    <Area
                      type="monotone"
                      dataKey="co2"
                      stroke="#10b981"
                      strokeWidth={3}
                      fillOpacity={1}
                      fill="url(#colorCo2)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-3 gap-2 mt-4 text-center">
                <div className="p-3 bg-emerald-50 rounded-2xl">
                  <p className="text-[10px] text-stone-400 uppercase font-bold mb-1">CO2 Reduksi</p>
                  <p className="font-display font-bold text-emerald-700">
                    {(() => {
                      const total = userData.history.reduce((a, b) => a + b.co2, 0);
                      return total >= 1000 
                        ? `${(total / 1000).toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 2 })} kg` 
                        : `${Number(total.toFixed(1)).toLocaleString('id-ID')} g`;
                    })()}
                  </p>
                </div>
                <div className="p-3 bg-blue-50 rounded-2xl">
                  <p className="text-[10px] text-stone-400 uppercase font-bold mb-1">Air Bersih</p>
                  <p className="font-display font-bold text-blue-700">
                    {Number(userData.history.reduce((a, b) => a + b.water, 0).toFixed(1)).toLocaleString('id-ID')} L
                  </p>
                </div>
                <div className="p-3 bg-amber-50 rounded-2xl">
                  <p className="text-[10px] text-stone-400 uppercase font-bold mb-1">Energi Terkonservasi</p>
                  <p className="font-display font-bold text-amber-700">
                    {Number(userData.history.reduce((a, b) => a + b.energy, 0).toFixed(1)).toLocaleString('id-ID')} kWh
                  </p>
                </div>
              </div>
            </div>

            {/* Featured Articles */}
            <div className="flex items-center justify-between mb-4 px-2">
              <h3 className="text-lg font-display font-bold text-stone-800">Edukasi Hari Ini</h3>
              <button
                className="text-emerald-600 text-xs font-bold uppercase tracking-wider"
                onClick={() => setState('education_list')}
              >
                Lainnya
              </button>
            </div>
            <div className="grid gap-3">
              {EDUCATIONAL_ARTICLES.slice(0, 3).map((article) => (
                <div
                  key={article.id}
                  className="bg-white p-4 rounded-3xl shadow-sm border border-stone-100 flex items-center gap-4 cursor-pointer hover:bg-stone-50 transition-colors"
                  onClick={() => {
                    setSelectedArticle(article);
                    setState('education_detail');
                  }}
                >
                  <div className={`w-12 h-12 bg-stone-50 rounded-2xl flex items-center justify-center shrink-0`}>
                    {IconMap[article.icon] && React.createElement(IconMap[article.icon], { className: `text-${article.color}-500` })}
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-stone-800 text-sm mb-0.5">{article.title}</h4>
                    <p className="text-[10px] text-stone-400 line-clamp-1">{article.excerpt}</p>
                  </div>
                  <ChevronRight size={16} className="text-stone-300" />
                </div>
              ))}
            </div>

            {/* Modern App Footer */}
            <AppFooter
              onNavigate={(nextState) => setState(nextState)}
              onScan={() => setState('scan_options')}
              isDesktop={isDesktop}
            />

          </motion.div>
        )}

        {state === 'map' && <MapContainer onClose={() => setState('main')} />}

        {state === 'education_list' && (
          <EducationList
            isDesktop={isDesktop}
            onBack={() => {
              // Jika dari misi, kembali ke misi
              if (missionArticleContext) {
                setState('daily_missions');
              } else {
                setState('main');
              }
            }}
            onSelectArticle={(article) => {
              setSelectedArticle(article);
              setState('education_detail');
            }}
          />
        )}

        {state === 'education_detail' && selectedArticle && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="fixed inset-0 bg-stone-50 z-70 overflow-y-auto"
          >
            <div className="bg-white/80 backdrop-blur-md sticky top-0 z-10 border-b border-stone-100">
              <div className="max-w-4xl mx-auto p-4 sm:p-6 flex items-center justify-between">
                <button
                  onClick={() => {
                    setState('education_list');
                  }}
                  className="p-3 bg-stone-100 rounded-2xl text-stone-600 hover:bg-stone-200 transition-colors cursor-pointer"
                >
                  <ArrowLeft size={20} />
                </button>
                <h2 className="text-lg font-display font-bold text-stone-800">Detail Edukasi</h2>
                {/* Badge misi jika dari misi */}
                {missionArticleContext ? (
                  <div className="px-3 py-1.5 bg-purple-100 rounded-xl">
                    <p className="text-[9px] font-black text-purple-600 uppercase tracking-widest">Misi Aktif</p>
                  </div>
                ) : <div className="w-10" />}
              </div>
            </div>

            <div className="max-w-4xl mx-auto p-4 sm:p-6 pb-32">
              <div className="flex items-center gap-4 mb-8">
                <div className="w-16 h-16 bg-white rounded-3xl shadow-sm flex items-center justify-center border border-stone-100">
                  {IconMap[selectedArticle.icon] && React.createElement(IconMap[selectedArticle.icon], { size: 32, className: `text-${selectedArticle.color}-500` })}
                </div>
                <div>
                  <h1 className="text-2xl font-display font-bold text-stone-800 leading-tight">{selectedArticle.title}</h1>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">{selectedArticle.author}</span>
                    <span className="w-1 h-1 bg-stone-300 rounded-full" />
                    <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">{selectedArticle.readTime} Baca</span>
                  </div>
                </div>
              </div>

              {/* PDF viewer atau konten teks */}
              {selectedArticle.contentType === 'pdf' && selectedArticle.pdfUrl ? (
                <div className="space-y-4">
                  {selectedArticle.thumbnailUrl && (
                    <div className="rounded-4xl overflow-hidden border border-stone-100 shadow-sm">
                      <img src={selectedArticle.thumbnailUrl} alt={selectedArticle.title} className="w-full object-cover max-h-48" />
                    </div>
                  )}
                  {selectedArticle.excerpt && (
                    <div className="bg-white rounded-3xl p-5 border border-stone-100 shadow-sm">
                      <p className="text-stone-600 text-sm leading-relaxed italic">{selectedArticle.excerpt}</p>
                    </div>
                  )}
                  <div className="bg-white rounded-4xl border border-stone-100 shadow-sm overflow-hidden">
                    <div className="p-4 border-b border-stone-100 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-red-100 rounded-xl flex items-center justify-center">
                          <BookOpen size={16} className="text-red-600" />
                        </div>
                        <span className="text-sm font-bold text-stone-700">Dokumen PDF</span>
                      </div>
                      <a href={selectedArticle.pdfUrl} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-colors">
                        <ChevronRight size={14} /> Buka PDF
                      </a>
                    </div>
                    <iframe src={`${selectedArticle.pdfUrl}#toolbar=0`} className="w-full"
                      style={{ height: '60vh' }} title={selectedArticle.title} />
                  </div>
                </div>
              ) : (
                <>
                  <div className="bg-white rounded-4xl p-8 shadow-sm border border-stone-100 mb-8">
                    <div className="prose prose-stone max-w-none">
                      {(selectedArticle.content || '').split('\n').map((para: string, i: number) => (
                        <p key={i} className="text-stone-600 leading-relaxed mb-4">
                          {para.startsWith('**') ? <strong>{para.replace(/\*\*/g, '')}</strong> : para}
                        </p>
                      ))}
                    </div>
                  </div>
                  <div className="bg-emerald-600 rounded-4xl p-6 text-white shadow-xl shadow-emerald-200 flex items-start gap-4 mb-4">
                    <div className="p-3 bg-white/20 rounded-2xl"><BookOpen size={24} /></div>
                    <div>
                      <h4 className="font-bold mb-1">Aksi Nyata</h4>
                      <p className="text-xs text-emerald-100 leading-relaxed">Bagikan informasi ini ke teman-temanmu untuk memberikan dampak yang lebih luas!</p>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Tombol Selesai Baca — muncul jika dari misi, dengan countdown timer */}
            {missionArticleContext && (
              <ReadingTimer
                minReadMinutes={missionArticleContext.mission.minReadMinutes || 2}
                missionTitle={missionArticleContext.mission.title}
                progressCurrent={missionArticleContext.progress.current}
                progressTarget={missionArticleContext.progress.target}
                onFinish={async () => {
                  const { updateMissionProgress } = await import('./services/missionService');
                  const p = missionArticleContext.progress;
                  const m = missionArticleContext.mission;
                  const newCurrent = Math.min(p.current + 1, m.target);
                  const completed = newCurrent >= m.target;
                  if (user) {
                    await updateMissionProgress(user.uid, m.id, {
                      current: newCurrent,
                      completed,
                      articlesRead: [...(p.articlesRead || []), selectedArticle.id],
                    });
                  }
                  setMissionArticleContext(null);
                  setState('daily_missions');
                }}
              />
            )}
          </motion.div>
        )}

        {state === 'user_dashboard' && (
          <UserDashboard
            userData={userData}
            onDeleteHistory={deleteHistory}
            onClearAllHistory={clearAllScanHistory}
            onPointsClick={() => setState('redemption')}
            onBack={() => setState('main')}
            saveUserData={saveUserData}
            onShowQR={() => setShowUserQR(true)}
            onShowPartner={() => {
              if (userData.role === 'partner') setShowPartnerDashboard(true);
              else setShowPartnerOnboard(true);
            }}
            onShowPartnerTx={() => setShowPartnerTx(true)}
            onShowUserDeposit={() => setShowUserDeposit(true)}
            onOpenLeaderboard={() => setState('leaderboard')}
            onOpenAchievements={() => setShowAchievementModal(true)}
            isDesktop={isDesktop}
          />
        )}
        {state === 'leaderboard' && (
          <LeaderboardView
            currentUser={userData}
            onBack={() => setState('main')}
            onOpenAchievements={() => setShowAchievementModal(true)}
            onUpdateUserData={(updated) => saveUserData(updated)}
          />
        )}
        {state === 'result' && result && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className={`w-full pb-20 ${isDesktop ? 'max-w-6xl mx-auto px-6 py-6' : 'max-w-md mx-auto px-4 pb-24'}`}
          >
            {/* Header Bar */}
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-stone-200/70">
              <button
                onClick={resetScanner}
                className="inline-flex items-center gap-2 px-3.5 py-2 bg-white rounded-2xl text-stone-700 hover:bg-stone-100 border border-stone-200 text-xs sm:text-sm font-bold shadow-xs transition-all active:scale-95 cursor-pointer"
              >
                <ArrowLeft size={16} />
                <span>Kembali</span>
              </button>
              <div className="text-center">
                <span className="text-[10px] font-black tracking-wider uppercase text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  AI Computer Vision
                </span>
                <h2 className="text-base sm:text-xl font-display font-bold text-stone-900">Hasil Analisis Sampah</h2>
              </div>
              <div className="w-16 flex justify-end">
                <span className="text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-200 flex items-center gap-1 shadow-xs">
                  <Sparkles size={12} />
                  {Math.round(result.accuracy * 100)}%
                </span>
              </div>
            </div>

            {/* Layout Grid: 2 Kolom pada Desktop, 1 Kolom pada Mobile */}
            <div className={`grid gap-6 ${isDesktop ? 'grid-cols-1 lg:grid-cols-12 items-start' : 'grid-cols-1'}`}>
              
              {/* Kolom Kiri: Visual Sampah, Kategori, Dampak, & Tombol Selesai */}
              <div className={isDesktop ? 'lg:col-span-5 space-y-5 lg:sticky lg:top-6' : 'space-y-4'}>
                {/* Photo Display dengan ukuran proporsional terkontrol */}
                <div className="relative rounded-3xl overflow-hidden shadow-xl border-4 border-white bg-stone-950 aspect-[4/3] sm:aspect-square max-h-[380px] w-full">
                  <img src={scannedImage!} alt="Scanned" className="w-full h-full object-cover" />
                  
                  {/* Badge Confidence di pojok kanan atas foto */}
                  <div className="absolute top-3 right-3 bg-stone-900/80 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-bold text-emerald-300 border border-emerald-500/30 flex items-center gap-1.5 shadow-sm">
                    <Sparkles size={12} className="text-emerald-400" />
                    <span>Akurasi: {Math.round(result.accuracy * 100)}%</span>
                  </div>

                  {/* Glassmorphic Caption Terdeteksi di bagian bawah foto */}
                  <div className="absolute inset-x-3 bottom-3 bg-stone-950/85 backdrop-blur-md rounded-2xl p-3 border border-white/15 text-white">
                    <p className="text-[9px] font-black uppercase tracking-widest text-emerald-400 mb-0.5">Objek Terdeteksi</p>
                    <p className="text-base sm:text-lg font-display font-bold text-white leading-tight drop-shadow-sm">{result.name}</p>
                  </div>
                </div>

                {/* Identity & Badges */}
                <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-stone-500">Kategori:</span>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                      result.category === 'Organik' ? 'bg-green-100 text-green-700' :
                      result.category === 'Residu' ? 'bg-amber-100 text-amber-700' :
                      result.category === 'Anorganik' ? 'bg-blue-100 text-blue-700' :
                      result.category === 'B3' ? 'bg-red-100 text-red-700' :
                      result.category === 'Kaca' ? 'bg-cyan-100 text-cyan-700' :
                      result.category === 'Plastik' ? 'bg-purple-100 text-purple-700' :
                      result.category === 'Kertas' ? 'bg-amber-50 text-amber-900' :
                      result.category === 'Logam' ? 'bg-gray-200 text-gray-800' :
                      'bg-stone-100 text-stone-700'
                    }`}>
                      {result.category}
                    </span>
                  </div>
                  {result.recyclable && (
                    <span className="bg-emerald-600 text-white px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 shadow-xs">
                      <Recycle size={12} /> Bisa Didaur Ulang
                    </span>
                  )}
                </div>

                {/* Estimasi Dampak Positif */}
                <div className="p-4 bg-emerald-50/90 rounded-2xl border border-emerald-200/80">
                  <p className="text-[11px] font-black text-emerald-800 uppercase tracking-wider mb-3">Estimasi Dampak Positif Lingkungan</p>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-white/80 rounded-xl p-2.5 border border-emerald-100">
                      <p className="text-base sm:text-lg font-display font-bold text-emerald-700">-{result.impactStats.co2Saved}g</p>
                      <p className="text-[10px] text-stone-500 font-medium">Emisi CO2</p>
                    </div>
                    <div className="bg-white/80 rounded-xl p-2.5 border border-emerald-100">
                      <p className="text-base sm:text-lg font-display font-bold text-blue-700">{result.impactStats.waterSaved}L</p>
                      <p className="text-[10px] text-stone-500 font-medium">Air Hemat</p>
                    </div>
                    <div className="bg-white/80 rounded-xl p-2.5 border border-emerald-100">
                      <p className="text-base sm:text-lg font-display font-bold text-amber-700">{result.impactStats.energySaved}kW</p>
                      <p className="text-[10px] text-stone-500 font-medium">Energi Hemat</p>
                    </div>
                  </div>
                </div>

                {/* Action Selesai Button */}
                <button
                  onClick={resetScanner}
                  className="w-full py-4 bg-emerald-700 hover:bg-emerald-800 text-white rounded-2xl font-bold text-base shadow-lg shadow-emerald-700/20 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <CheckCircle size={18} />
                  <span>Selesai & Dapatkan +25 NP</span>
                </button>
              </div>

              {/* Kolom Kanan: Detail Analisis, Ide Kreasi, & Panduan Pembuangan */}
              <div className={isDesktop ? 'lg:col-span-7 space-y-5' : 'space-y-4'}>
                {/* Komposisi Detail */}
                <div className="bg-white rounded-3xl p-6 shadow-xs border border-stone-200/80">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xs font-black uppercase tracking-wider text-stone-500 flex items-center gap-2">
                      <Layers size={15} className="text-emerald-600" />
                      Komposisi Detail Material
                    </h3>
                    <span className="text-[10px] font-bold text-stone-400">Total 100%</span>
                  </div>
                  <div className="space-y-4">
                    {result.composition.map((item, idx) => (
                      <div key={idx}>
                        <div className="flex justify-between items-center mb-1.5">
                          <span className="font-bold text-stone-800 text-sm">{item.material}</span>
                          <span className="text-emerald-700 font-display font-bold text-sm">{item.percentage}%</span>
                        </div>
                        <div className="h-2.5 bg-stone-100 rounded-full overflow-hidden p-0.5">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${item.percentage}%` }}
                            transition={{ delay: 0.2 + idx * 0.1, duration: 0.8 }}
                            className="h-full bg-emerald-500 rounded-full"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Ide Kreasi (Upcycle) */}
                <div className="bg-amber-50/70 rounded-3xl p-6 border border-amber-200/80">
                  <h3 className="text-xs font-black uppercase tracking-wider text-amber-900 mb-4 flex items-center gap-2">
                    <Lightbulb size={16} className="text-amber-600" />
                    Ide Kreasi & Nilai Tambah (Upcycle)
                  </h3>
                  <div className="space-y-3">
                    {result.creativeIdeas.map((idea, idx) => (
                      <div key={idx} className="flex gap-3 bg-white/70 rounded-2xl p-3.5 border border-amber-100/80">
                        <div className="w-6 h-6 bg-amber-500 text-white rounded-lg flex items-center justify-center font-bold shrink-0 text-xs">
                          {idx + 1}
                        </div>
                        <p className="text-stone-800 text-xs sm:text-sm font-medium leading-relaxed">
                          {idea}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Instruksi Pembuangan & Setor ke Mitra Bank Sampah */}
                <div className="bg-emerald-50/60 rounded-3xl p-6 border border-emerald-200/80">
                  <h3 className="text-xs font-black uppercase tracking-wider text-emerald-900 mb-3 flex items-center gap-2">
                    <BookOpen size={16} className="text-emerald-600" />
                    Instruksi Pembuangan yang Tepat
                  </h3>
                  <p className="text-stone-700 text-xs sm:text-sm leading-relaxed mb-5 bg-white/70 p-3.5 rounded-2xl border border-emerald-100">
                    {result.disposalGuide}
                  </p>

                  <div className="p-4 bg-white rounded-2xl border border-emerald-200/90 shadow-xs flex flex-col sm:flex-row items-start sm:items-center gap-4">
                    <div className="w-10 h-10 bg-emerald-100 text-emerald-700 rounded-xl flex items-center justify-center shrink-0">
                      <MapPin size={20} />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-stone-700 font-medium leading-snug">
                        Setorkan sampah ini ke <b>Bank Sampah Mitra NeuroCycle</b> melalui NeuroMap untuk mendapatkan <b>BONUS ekstra (+50 NP)</b>!
                      </p>
                    </div>
                    <button
                      onClick={() => setState('map')}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap active:scale-95"
                    >
                      <MapPin size={13} />
                      <span>Cari Lokasi</span>
                      <ChevronRight size={13} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
        {state === 'waste_bank_list' && (
          <WasteBankList
            onNext={() => setState('waste_bank_calculate')}
            onBack={() => setState('main')}
            selectedItems={selectedWaste}
            onToggleItem={handleWasteToggle}
            onUpdateWeight={handleUpdateWeight}
          />
        )}

        {state === 'waste_bank_calculate' && (
          <WasteBankCalculate
            selectedItems={selectedWaste}
            onNext={() => {
              window.open('https://www.google.com/maps/search/bank+sampah+terdekat/', '_blank');
              setState('waste_bank_verify');
            }}
            onCancel={() => setState('waste_bank_list')}
          />
        )}

        {state === 'waste_bank_verify' && (
          <WasteBankVerify
            qrToken={userData.qrToken}
            selectedItems={selectedWaste}
            userUid={user?.uid || userData.uid}
            userData={userData}
            onSuccess={handleVerificationSuccess}
            onCancel={() => setState('waste_bank_calculate')}
          />
        )}

        {state === 'daily_missions' && user && (
          <DailyMissions
            userId={user.uid}
            userEmail={userData.email || user.email || ''}
            displayName={userData.displayName || user.displayName || 'User'}
            userPoints={userData.points}
            scanCountToday={(() => {
              const now = new Date();
              const day = now.getDate();
              const month = now.getMonth() + 1;
              const year = now.getFullYear();
              return userData.scanHistory?.filter(s => {
                // format date: "D/M/YYYY" atau "DD/MM/YYYY"
                const parts = s.date.split(' ')[0].replace(',','').split('/');
                return parseInt(parts[0]) === day &&
                       parseInt(parts[1]) === month &&
                       parseInt(parts[2]) === year;
              }).length || 0;
            })()}
            hasLoggedInToday={userData.lastLogin === new Date().toDateString()}
            depositApprovedToday={(() => {
              const now = new Date();
              const day = now.getDate();
              const month = now.getMonth() + 1;
              const year = now.getFullYear();
              return userData.depositHistory?.some(d => {
                if (d.status !== 'Approved') return false;
                // format date: "D/M/YYYY, HH.MM.SS" atau "DD/MM/YYYY HH.MM.SS"
                const parts = d.date.split(' ')[0].replace(',', '').split('/');
                return parseInt(parts[0]) === day &&
                       parseInt(parts[1]) === month &&
                       parseInt(parts[2]) === year;
              }) || false;
            })()}
            onBack={() => setState('main')}
            onGoToArticles={(mission, progress) => {
              setMissionArticleContext({ mission, progress });
              setState('education_list');
            }}
            onGoToDeposit={() => setState('waste_bank_list')}
            onGoToQuiz={(mission) => {
              setQuizMissionContext(mission);
              setState('quiz');
            }}
            onScanCamera={() => {
              setPrevState('daily_missions');
              fileInputRef.current?.click();
            }}
            onScanGallery={() => {
              setPrevState('daily_missions');
              galleryInputRef.current?.click();
            }}
            onPointsUpdated={(newPoints) => saveUserData({ ...userData, points: newPoints })}
            isDesktop={isDesktop}
          />
        )}

        {state === 'quiz' && quizMissionContext && user && (
          <QuizScreen
            mission={quizMissionContext}
            userId={user.uid}
            userPoints={userData.points}
            onBack={() => setState('daily_missions')}
            onHome={() => setState('main')}
            onPointsUpdated={(newPoints) => saveUserData({ ...userData, points: newPoints })}
          />
        )}
      </AnimatePresence>

      <input
        type="file"
        accept="image/*"
        capture="environment"
        ref={fileInputRef}
        className="hidden"
        onChange={handleImageInput}
      />
      <input
        type="file"
        accept="image/*"
        ref={galleryInputRef}
        className="hidden"
        onChange={handleImageInput}
      />

      {/* BottomNav hanya aktif di mobile mode dan halaman yang sesuai */}
      {!isDesktop && (state !== 'login' && 
        state !== 'welcome' && 
        state !== 'admin_dashboard' && 
        state !== 'super_admin_dashboard' && 
        state !== 'institution_admin_dashboard' && 
        state !== 'partner_dashboard' && 
        state !== 'education_detail' && 
        state !== 'scan_options' && 
        state !== 'waste_bank_list' && 
        state !== 'waste_bank_calculate' && 
        state !== 'waste_bank_verify' && 
        state !== 'daily_missions' && 
        state !== 'quiz' && 
        state !== 'leaderboard' &&
        !showPartnerDashboard && 
        !showPartnerOnboard && 
        !showPartnerTx && 
        !partnerData && 
        userData?.role !== 'partner') && (
        <BottomNav
          active={state}
          onChange={(nextState) => setState(nextState)}
          onScan={() => setState('scan_options')}
        />
      )}
      </div> {/* Penutup Main Content Area dari line 6920 */}

      <AnimatePresence>
        {isRenaming && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-100 flex items-center justify-center p-6">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-[40px] p-8 w-full max-w-sm shadow-2xl"
            >
              <div className="w-16 h-16 bg-emerald-100 rounded-3xl flex items-center justify-center text-emerald-600 mb-6 mx-auto">
                <Sparkles size={32} />
              </div>
              <h3 className="text-xl font-display font-bold text-center text-stone-800 mb-2">Beri Nama Temanmu</h3>
              <p className="text-center text-stone-500 text-sm mb-8">Pilih nama keren untuk mascot NeuroFlame milikmu!</p>

              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="cth: Pyro / Vulcan"
                className="w-full p-5 bg-stone-100 rounded-3xl font-bold text-lg mb-6 focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                autoFocus
              />

              <div className="flex gap-4">
                <button
                  onClick={() => setIsRenaming(false)}
                  className="flex-1 py-4 bg-stone-100 text-stone-600 rounded-2xl font-bold"
                >
                  Batal
                </button>
                <button
                  onClick={() => {
                    saveUserData({ ...userData, mascotName: newName });
                    setIsRenaming(false);
                  }}
                  className="flex-1 py-4 bg-emerald-500 text-white rounded-2xl font-bold shadow-lg shadow-emerald-200"
                >
                  Simpan
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Reward Success Modal */}
      <AnimatePresence>
        {showRewardModal && (
          <div className="fixed inset-0 z-110 flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-stone-900/90 backdrop-blur-md"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-sm bg-white rounded-[48px] p-10 text-center shadow-2xl overflow-hidden"
            >
              {/* Confetti Background Simulation */}
              <div className="absolute top-0 left-0 right-0 h-2 bg-linear-to-r from-emerald-400 via-amber-400 to-emerald-400" />

              <div className="w-24 h-24 bg-emerald-100 rounded-[36px] flex items-center justify-center text-emerald-600 mb-8 mx-auto relative">
                <motion.div
                  animate={{ scale: [1, 1.2, 1], rotate: [0, 10, -10, 0] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  <Award size={56} />
                </motion.div>
                <div className="absolute -top-2 -right-2 w-8 h-8 bg-amber-400 rounded-full flex items-center justify-center text-white shadow-lg">
                  <Sparkles size={16} />
                </div>
              </div>

              <h2 className="text-3xl font-display font-bold text-stone-800 mb-2">Luar Biasa!</h2>
              <p className="text-stone-500 text-sm mb-10">Terima kasih telah berkontribusi langsung ke Bank Sampah.</p>

              <div className="bg-stone-50 rounded-4xl p-6 mb-10 border border-stone-100">
                <div className="flex justify-between items-center mb-4 pb-4 border-b border-stone-200/50">
                  <span className="text-xs font-bold text-stone-400 uppercase tracking-widest">Poin Setoran</span>
                  <span className="font-display font-bold text-stone-800">+{showRewardModal.total - showRewardModal.bonus}</span>
                </div>
                <div className="flex justify-between items-center mb-6">
                  <span className="text-xs font-bold text-emerald-600 uppercase tracking-widest">Bonus TPA/Map</span>
                  <span className="font-display font-bold text-emerald-600">+{showRewardModal.bonus}</span>
                </div>
                <div className="pt-4 flex justify-between items-center">
                  <span className="text-sm font-black text-stone-800 uppercase tracking-widest">Total Diterima</span>
                  <div className="flex items-center gap-2">
                    <Coins size={20} className="text-amber-500" />
                    <span className="text-3xl font-display font-bold text-emerald-600">{showRewardModal.total}</span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setShowRewardModal(null)}
                className="w-full py-5 bg-stone-900 text-white rounded-[28px] font-bold text-lg shadow-xl shadow-black/20 active:scale-95 transition-all"
              >
                Mantap!
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showUserQR && (
          <UserQR
            uid={user?.uid}
            qrToken={userData.qrToken}
            onClose={() => setShowUserQR(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showPartnerOnboard && (
          <PartnerOnboarding
            uid={user?.uid}
            onClose={() => setShowPartnerOnboard(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showPartnerDashboard && (
          <PartnerDashboard
            uid={user?.uid}
            onClose={() => setShowPartnerDashboard(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showPartnerTx && (
          <PartnerTransactionSubmit
            partnerUid={user?.uid}
            onClose={() => setShowPartnerTx(false)}
            onDone={() => { setShowPartnerTx(false); setState('user_dashboard'); }}
          />
        )}
        {showUserDeposit && (
          <UserDepositSubmit
            currentUserQr={userData.qrToken}
            userUid={user?.uid}
            userData={userData}
            onClose={() => setShowUserDeposit(false)}
          />
        )}
      </AnimatePresence>

      {/* Partner Self-Submit Modal */}
      <AnimatePresence>
        {showPartnerSelfSubmit && (
          <PartnerSelfSubmit
            onClose={() => setShowPartnerSelfSubmit(false)}
            onSuccess={() => setShowPartnerSelfSubmit(false)}
          />
        )}
      </AnimatePresence>

      {/* Institution Register Modal */}
      <AnimatePresence>
        {showInstRegisterModal && (
          <InstitutionRegisterModal
            onClose={() => setShowInstRegisterModal(false)}
            onRegister={handleInstAdminRegister}
            onSuccess={() => setShowInstRegisterModal(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showNotifications && (
          <NotificationModal
            notifications={deduplicateNotifications(userData.notifications || [])}
            onClose={() => setShowNotifications(false)}
            onMarkAsRead={handleMarkAsRead}
            onDeleteNotification={handleDeleteNotification}
            onClearAllNotifications={handleClearAllNotifications}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {depositApprovalAlert && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-stone-900/60 backdrop-blur-md z-200 flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.92, opacity: 0, y: 20 }}
              className="bg-white w-full max-w-sm rounded-[40px] p-8 shadow-2xl relative overflow-hidden text-center"
            >
              <button
                onClick={() => setDepositApprovalAlert(null)}
                className="absolute top-4 right-4 p-2 bg-stone-50 text-stone-400 rounded-2xl hover:text-stone-600"
              >
                <X size={18} />
              </button>
              <div className="absolute top-0 left-0 right-0 h-2 bg-linear-to-r from-emerald-500 to-teal-500" />
              <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-5">
                <CheckCircle2 size={42} />
              </div>
              <h3 className="text-2xl font-display font-black text-stone-900 mb-2">Selamat!</h3>
              <p className="text-stone-500 text-sm leading-relaxed mb-5">
                {depositApprovalAlert.message}
              </p>

              {depositApprovalAlert.depositItems && depositApprovalAlert.depositItems.length > 0 && (
                <div className="bg-stone-50 border border-stone-100 rounded-3xl p-4 mb-5 text-left space-y-2">
                  {depositApprovalAlert.depositItems.map((item, index) => (
                    <div key={index} className="flex justify-between items-center">
                      <div>
                        <p className="text-sm font-bold text-stone-800 capitalize">{item.category || item.name}</p>
                        <p className="text-[10px] text-stone-400 font-medium">{item.weight} kg</p>
                      </div>
                      <span className="text-sm font-black text-amber-600">+{item.points.toLocaleString()} NP</span>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-stone-200 flex justify-between items-center">
                    <span className="text-xs font-black text-stone-500 uppercase tracking-wide">Total Berat</span>
                    <span className="text-sm font-black text-stone-800">{depositApprovalAlert.totalWeight?.toFixed(1) || '0'} kg</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-black text-stone-500 uppercase tracking-wide">Total NeuroPoints</span>
                    <span className="text-lg font-black text-emerald-600">{(depositApprovalAlert.totalPoints || 0).toLocaleString()} NP</span>
                  </div>
                </div>
              )}

              <button
                onClick={() => {
                  handleMarkAsRead(depositApprovalAlert.id);
                  setDepositApprovalAlert(null);
                }}
                className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-black text-base hover:bg-emerald-700 active:scale-95 transition-all shadow-lg shadow-emerald-100"
              >
                Selesai
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Leaderboard Achievement Showcase Modal */}
      <AchievementModal
        isOpen={showAchievementModal}
        onClose={() => setShowAchievementModal(false)}
        userBadges={userData.badges || []}
        userName={userData.displayName || 'Pemilah'}
        onOpenLeaderboard={() => {
          setShowAchievementModal(false);
          setState('leaderboard');
        }}
      />

      {/* NeuroBot Chatbot */}
      {state !== 'login' && 
       state !== 'welcome' && 
       state !== 'admin_dashboard' && 
       state !== 'super_admin_dashboard' && 
       state !== 'institution_admin_dashboard' && 
       state !== 'partner_dashboard' && 
       state !== 'quiz' && 
       !showPartnerDashboard && 
       !showPartnerOnboard && 
       !showPartnerTx && 
       !partnerData && 
       userData?.role !== 'partner' && (
        <NeuroBot userData={userData} />
      )}
    </div>
  );
}