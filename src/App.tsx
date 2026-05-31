import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  MapPin,
  Search,
  Navigation,
  Clock,
  Info,
  User,
  LogOut,
  ChevronRight,
  Filter,
  Star,
  ShieldCheck,
  LayoutDashboard,
  Plus,
  Trash2,
  Edit2,
  X,
  Heart,
  History,
  Lock,
  Mail,
  Eye,
  EyeOff,
  IndianRupee,
  Sun,
  Moon,
  Check,
  Zap,
  Video,
  Accessibility,
  Footprints,
  Layers,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet.markercluster';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { GoogleGenAI } from "@google/genai";

// Nagpur location data type from JSON
interface NagpurLocation {
  name: string;
  lat: number;
  lng: number;
  type: string;
  access: 'public' | 'private';
  city: string;
  state: string;
  score: number;
}

// Utility for tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Types
interface ParkingSpot {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  totalSlots: number;
  availableSlots: number;
  pricePerHour: number;
  status: 'available' | 'limited' | 'full';
  operatingHours: string;
  description: string;
  rating?: number;
  amenities?: {
    hasEV?: boolean;
    hasCCTV?: boolean;
    isCovered?: boolean;
    hasWheelchair?: boolean;
  };
  walkingDistance?: number;
  isCommunityMember?: boolean;
}

interface Booking {
  id: string;
  userId: string;
  spotId: string;
  spotName: string;
  startTime: string;
  endTime: string;
  totalPrice: number;
  status: 'active' | 'completed' | 'cancelled';
}

interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  role: 'user' | 'admin';
  savedLocations: string[];
}

// Constants
const MAP_CONTAINER_STYLE = {
  width: '100%',
  height: '100%'
};

const DEFAULT_CENTER = {
  lat: 21.1458,
  lng: 79.0882
};

// Fix Leaflet marker icons
const defaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});
L.Marker.prototype.options.icon = defaultIcon;

// Helper to center map
function ChangeView({ center }: { center: { lat: number, lng: number } }) {
  const map = useMap();
  map.setView([center.lat, center.lng], 13);
  return null;
}

// Marker Cluster component using leaflet.markercluster
function MarkerClusterGroup({ markers }: { markers: { lat: number; lng: number; popupContent: string; icon: L.DivIcon }[] }) {
  const map = useMap();
  const clusterRef = useRef<L.MarkerClusterGroup | null>(null);

  useEffect(() => {
    if (!map) return;

    if (clusterRef.current) {
      map.removeLayer(clusterRef.current);
    }

    const cluster = (L as any).markerClusterGroup({
      maxClusterRadius: 50,
      spiderfyOnMaxZoom: true,
      showCoverageOnHover: false,
      zoomToBoundsOnClick: true,
      disableClusteringAtZoom: 16,
      animate: true,
    });

    markers.forEach(m => {
      const marker = L.marker([m.lat, m.lng], { icon: m.icon });
      marker.bindPopup(m.popupContent, { maxWidth: 280, className: 'custom-popup' });
      cluster.addLayer(marker);
    });

    map.addLayer(cluster);
    clusterRef.current = cluster;

    return () => {
      if (clusterRef.current) {
        map.removeLayer(clusterRef.current);
      }
    };
  }, [map, markers]);

  return null;
}

// Type icons/colors map
const TYPE_CONFIG: Record<string, { color: string; label: string; emoji: string }> = {
  parking: { color: '#22c55e', label: 'Parking', emoji: '🅿️' },
  railway: { color: '#3b82f6', label: 'Railway', emoji: '🚆' },
  metro: { color: '#8b5cf6', label: 'Metro', emoji: '🚇' },
  bus_station: { color: '#06b6d4', label: 'Bus Station', emoji: '🚌' },
  airport: { color: '#6366f1', label: 'Airport', emoji: '✈️' },
  mall: { color: '#f59e0b', label: 'Mall', emoji: '🏬' },
  hospital: { color: '#ef4444', label: 'Hospital', emoji: '🏥' },
  commercial: { color: '#f97316', label: 'Commercial', emoji: '🏢' },
  school: { color: '#10b981', label: 'School', emoji: '🏫' },
  college: { color: '#14b8a6', label: 'College', emoji: '🎓' },
};

// Components
const Navbar = ({ user, onLogout, currentPage, setPage, onOpenAuth, onOpenJoin, theme, toggleTheme }: any) => {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <nav className={cn(
      "fixed top-0 inset-x-0 z-50 transition-all duration-300 flex items-center justify-between px-6",
      isScrolled
        ? "bg-[var(--bg-primary)]/40 backdrop-blur-md border-b border-[var(--border-color)]/50 py-3 shadow-sm"
        : "bg-transparent border-transparent py-5"
    )}>
      <div
        className="flex items-center gap-3 cursor-pointer group"
        onClick={() => setPage('home')}
        aria-label="Go to home"
      >
        <div className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg shadow-[var(--accent-primary)]/20 group-hover:scale-110 transition-transform bg-gradient-to-br from-[var(--accent-primary)] to-[var(--accent-secondary)]">
          <MapPin className="text-white w-6 h-6" />
        </div>
        <span className="text-xl font-display font-bold tracking-tight text-[var(--text-primary)]">SmartParking</span>
      </div>

      <div className="hidden md:flex items-center gap-2 bg-[var(--card-bg)] border border-[var(--card-border)] rounded-full px-2 py-1 backdrop-blur-md">
        <button
          onClick={() => setPage('home')}
          className={cn(
            "relative px-4 py-2 text-sm font-sans font-medium transition-all duration-300 rounded-full group",
            currentPage === 'home' ? "text-[var(--text-primary)]" : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          )}
        >
          {currentPage === 'home' && (
            <motion.div
              layoutId="nav-pill"
              className="absolute inset-0 bg-gradient-to-r from-[var(--accent-primary)]/10 to-[var(--accent-secondary)]/10 rounded-full -z-10"
              transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
            />
          )}
          <span>Home</span>
        </button>
        <button
          onClick={() => setPage('map')}
          className={cn(
            "relative px-4 py-2 text-sm font-sans font-medium transition-all duration-300 rounded-full group",
            currentPage === 'map' ? "text-[var(--text-primary)]" : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          )}
        >
          {currentPage === 'map' && (
            <motion.div
              layoutId="nav-pill"
              className="absolute inset-0 bg-gradient-to-r from-[var(--accent-primary)]/10 to-[var(--accent-secondary)]/10 rounded-full -z-10"
              transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
            />
          )}
          <span>Find Parking</span>
        </button>
        <button className="relative px-4 py-2 text-sm font-sans font-medium transition-all duration-300 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
          <span>How it Works</span>
        </button>
        <button
          onClick={onOpenJoin}
          className="relative px-4 py-2 text-sm font-sans font-medium transition-all duration-300 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <span>Join Us</span>
        </button>
      </div>

      <div className="flex items-center gap-4">
        <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--card-bg)] border border-[var(--card-border)]">
          <MapPin className="w-4 h-4 text-[var(--accent-primary)]" />
          <span className="text-xs font-sans font-medium text-[var(--text-secondary)]">Nagpur, MH</span>
        </div>

        <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--card-bg)] border border-[var(--card-border)]">
          <div className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </div>
          <span className="text-xs font-sans font-medium text-[var(--text-secondary)]">1,200+ spots live</span>
        </div>

        <button
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="p-2.5 rounded-full bg-[var(--card-bg)] border border-[var(--card-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent-primary)]/50 transition-all hover:scale-110 active:scale-95"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        <button className="p-2.5 rounded-full bg-[var(--card-bg)] border border-[var(--card-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent-primary)]/50 transition-all hover:scale-110 active:scale-95 relative">
          <div className="absolute top-2 right-2.5 w-1.5 h-1.5 bg-red-500 rounded-full"></div>
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-bell"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
        </button>

        {user?.role === 'admin' && (
          <button
            onClick={() => setPage('admin')}
            className="p-2.5 rounded-full bg-[var(--card-bg)] border border-[var(--card-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent-primary)]/50 transition-all hover:scale-110 active:scale-95"
            title="Admin Dashboard"
          >
            <LayoutDashboard className="w-4 h-4" />
          </button>
        )}

        {user ? (
          <div className="flex items-center gap-3 pl-2 border-l border-[var(--border-color)]">
            <div className="flex flex-col items-end hidden sm:flex">
              <span className="text-sm font-sans font-semibold text-[var(--text-primary)]">{user.displayName}</span>
              <span className="text-[10px] text-[var(--text-tertiary)] font-mono uppercase tracking-wider">{user.role}</span>
            </div>
            <div className="relative group cursor-pointer" onClick={() => setPage('dashboard')}>
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[var(--accent-primary)] to-[var(--accent-secondary)] flex items-center justify-center text-white font-bold text-sm shadow-md border-2 border-[var(--bg-primary)]">
                {user.displayName.charAt(0).toUpperCase()}
              </div>
              <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 border-2 border-[var(--bg-primary)] rounded-full"></div>
            </div>
            <button
              onClick={onLogout}
              aria-label="Logout"
              className="ml-2 p-2 rounded-full text-[var(--text-tertiary)] hover:text-red-500 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 ml-2 bg-[var(--card-bg)] p-1 rounded-full border border-[var(--border-color)]">
            <button
              onClick={onOpenAuth}
              className="px-4 py-1.5 text-xs sm:text-sm font-sans font-medium rounded-full text-[var(--text)] hover:bg-[var(--surface)] transition-colors"
            >
              User Login
            </button>
            <button
              onClick={onOpenAuth}
              className="px-4 py-1.5 text-xs sm:text-sm font-sans font-medium rounded-full bg-[var(--accent)] text-white hover:bg-[var(--accent)]/90 transition-colors shadow-sm"
            >
              Partner/Admin Login
            </button>
          </div>
        )}
      </div>
    </nav>
  );
};

const AuthModal = ({ isOpen, onClose, onAuthSuccess }: any) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/signup';
    const body = isLogin ? { email, password } : { email, password, displayName };

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await response.json();
      if (response.ok) {
        localStorage.setItem('parking_token', data.token);
        onAuthSuccess(data.user);
        onClose();
      } else {
        setError(data.error || 'Authentication failed');
      }
    } catch (err) {
      setError('Something went wrong. Please try again.');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center px-6">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/80 backdrop-blur-md"
      />
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        className="relative w-full max-w-md premium-card card-glow p-8 shadow-2xl"
      >
        <button
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-6 right-6 text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors"
        >
          <X className="w-6 h-6" />
        </button>

        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-[var(--accent)]/20" style={{ background: 'var(--accent-gradient)' }}>
            <Lock className="text-white w-7 h-7" />
          </div>
          <h2 className="text-3xl font-sans font-bold text-[var(--text)] mb-2">{isLogin ? 'Welcome Back' : 'Create Account'}</h2>
          <p className="text-[var(--text-secondary)] text-sm font-body">
            {isLogin ? 'Enter your credentials to access your account' : 'Join SmartParking to start booking spots'}
          </p>
        </div>

        {error && (
          <motion.div
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-center gap-3"
          >
            <Info className="w-5 h-5 shrink-0" />
            {error}
          </motion.div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {!isLogin && (
            <div className="space-y-2">
              <label htmlFor="fullName" className="text-xs font-sans font-bold text-[var(--text-secondary)] uppercase tracking-widest ml-1">Full Name</label>
              <div className="relative group">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] group-focus-within:text-[var(--accent)] w-5 h-5 transition-colors" />
                <input
                  id="fullName"
                  type="text"
                  required
                  placeholder="John Doe"
                  className="input-premium pl-12"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                />
              </div>
            </div>
          )}
          <div className="space-y-2">
            <label htmlFor="email" className="text-xs font-sans font-bold text-[var(--text-secondary)] uppercase tracking-widest ml-1">Email Address</label>
            <div className="relative group">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] group-focus-within:text-[var(--accent)] w-5 h-5 transition-colors" />
              <input
                id="email"
                type="email"
                required
                placeholder="name@example.com"
                className="input-premium pl-12"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <label htmlFor="password" className="text-xs font-sans font-bold text-[var(--text-secondary)] uppercase tracking-widest ml-1">Password</label>
            <div className="relative group">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] group-focus-within:text-[var(--accent)] w-5 h-5 transition-colors" />
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                required
                placeholder="••••••••"
                className="input-premium pl-12 pr-12"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn-primary w-full py-4 text-lg mt-4 shadow-xl shadow-[var(--accent)]/20"
          >
            {isLogin ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div className="mt-8 text-center pt-6 border-t border-[var(--border)]">
          <p className="text-[var(--text-secondary)] text-sm font-body">
            {isLogin ? "Don't have an account?" : "Already have an account?"}
            <button
              onClick={() => setIsLogin(!isLogin)}
              className="ml-2 text-[var(--accent)] font-bold hover:underline transition-all"
            >
              {isLogin ? 'Sign Up' : 'Sign In'}
            </button>
          </p>
        </div>
      </motion.div>
    </div>
  );
};

const ListSpaceModal = ({ isOpen, onClose }: { isOpen: boolean, onClose: () => void }) => {
  const [isSubmitted, setIsSubmitted] = useState(false);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative w-full max-w-2xl bg-[var(--card-bg)] border border-[var(--card-border)] rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="p-6 sm:p-8 border-b border-[var(--border)] flex justify-between items-center bg-[var(--bg-primary)] sticky top-0 z-10">
          <div>
            <h2 className="text-2xl font-sans font-black text-[var(--text)]">Join Us As a Partner</h2>
            {!isSubmitted && <p className="text-[var(--text-secondary)] text-sm mt-1 font-body">Professional enrollment for parking owners.</p>}
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8 overflow-y-auto custom-scrollbar">
          {isSubmitted ? (
            <div className="flex flex-col items-center justify-center text-center py-12">
              <div className="w-16 h-16 bg-green-500/10 text-green-500 rounded-full flex items-center justify-center mb-6">
                <Check className="w-8 h-8 font-bold" />
              </div>
              <h3 className="text-2xl font-bold text-[var(--text)] mb-2">Application Submitted!</h3>
              <p className="text-[var(--text-secondary)]">Our Nagpur verification team will contact you within 24 hours.</p>
            </div>
          ) : (
            <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); setIsSubmitted(true); }}>
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-[var(--text)] border-b border-[var(--border)] pb-2">Personal Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-widest ml-1">Full Name</label>
                    <input type="text" required placeholder="John Doe" className="input-premium w-full" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-widest ml-1">Contact Number</label>
                    <input type="tel" required placeholder="+91" className="input-premium w-full" />
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-lg font-bold text-[var(--text)] border-b border-[var(--border)] pb-2">Property Details</h3>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-widest ml-1">Full Property Address</label>
                  <textarea required placeholder="Enter full address" className="input-premium w-full resize-none h-24"></textarea>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-widest ml-1">Pin Code</label>
                    <input type="number" required placeholder="440001" className="input-premium w-full" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-widest ml-1">Vehicle Capacity</label>
                    <input type="number" required placeholder="10" className="input-premium w-full" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-widest ml-1">Layout Size (Sq.Ft)</label>
                    <input type="text" required placeholder="1000" className="input-premium w-full" />
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-lg font-bold text-[var(--text)] border-b border-[var(--border)] pb-2">Security Features</h3>
                <div className="grid grid-cols-2 gap-4">
                  <label className="flex items-center gap-3 p-3 rounded-xl border border-[var(--border)] cursor-pointer hover:border-[var(--accent)] transition-colors">
                    <input type="checkbox" className="w-4 h-4 rounded border-[var(--border)] text-[var(--accent)] focus:ring-[var(--accent)]" />
                    <span className="text-sm font-medium text-[var(--text)]">CCTV Security</span>
                  </label>
                  <label className="flex items-center gap-3 p-3 rounded-xl border border-[var(--border)] cursor-pointer hover:border-[var(--accent)] transition-colors">
                    <input type="checkbox" className="w-4 h-4 rounded border-[var(--border)] text-[var(--accent)] focus:ring-[var(--accent)]" />
                    <span className="text-sm font-medium text-[var(--text)]">Gated</span>
                  </label>
                  <label className="flex items-center gap-3 p-3 rounded-xl border border-[var(--border)] cursor-pointer hover:border-[var(--accent)] transition-colors">
                    <input type="checkbox" className="w-4 h-4 rounded border-[var(--border)] text-[var(--accent)] focus:ring-[var(--accent)]" />
                    <span className="text-sm font-medium text-[var(--text)]">Security Guard</span>
                  </label>
                </div>
              </div>

              <div className="pt-4">
                <button type="submit" className="w-full py-4 bg-[var(--accent)] text-white font-bold rounded-xl transition-colors shadow-lg">
                  Submit Application
                </button>
              </div>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default function App() {
  const [currentPage, setPage] = useState('home');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [parkingSpots, setParkingSpots] = useState<ParkingSpot[]>([]);
  const [selectedSpot, setSelectedSpot] = useState<ParkingSpot | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [userLocation, setUserLocation] = useState(DEFAULT_CENTER);
  const [prediction, setPrediction] = useState<{
    trend: string;
    suggestion: string;
    status: 'success' | 'warning' | 'danger';
    insight_icon: string;
    density_label: string;
  } | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isAuthModalOpen, setAuthModalOpen] = useState(false);
  const [showListSpaceForm, setShowListSpaceForm] = useState(false);
  const [toast, setToast] = useState<{ message: string, type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const [userBookings, setUserBookings] = useState<Booking[]>([]);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem('theme') as 'light' | 'dark') || 'dark';
  });
  const [priceFilter, setPriceFilter] = useState<number>(100);
  const [availabilityFilter, setAvailabilityFilter] = useState<boolean>(false);
  const [isPredictiveAvailabilityEnabled, setIsPredictiveAvailabilityEnabled] = useState(false);
  const [filterEV, setFilterEV] = useState(false);
  const [filterCCTV, setFilterCCTV] = useState(false);
  const [filterCovered, setFilterCovered] = useState(false);
  const [hoveredSpotId, setHoveredSpotId] = useState<string | null>(null);
  const [isSatelliteView, setIsSatelliteView] = useState(false);

  // Nagpur JSON data state
  const [nagpurLocations, setNagpurLocations] = useState<NagpurLocation[]>([]);
  const [nagpurDataLoading, setNagpurDataLoading] = useState(true);
  const [activeAccessFilter, setActiveAccessFilter] = useState<'all' | 'public' | 'private'>('all');
  const [activeTypeFilters, setActiveTypeFilters] = useState<Set<string>>(new Set());

  // Toggle type filter
  const toggleTypeFilter = (type: string) => {
    setActiveTypeFilters(prev => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  };

  // Fetch Nagpur JSON data
  useEffect(() => {
    const fetchNagpurData = async () => {
      try {
        setNagpurDataLoading(true);
        const response = await fetch('/api/nagpur-data');
        const data = await response.json();
        setNagpurLocations(data);
      } catch (error) {
        console.error("Failed to fetch Nagpur data:", error);
      } finally {
        setNagpurDataLoading(false);
      }
    };
    fetchNagpurData();
  }, []);

  // Get unique types from loaded data
  const availableTypes = useMemo(() => {
    const types = new Set(nagpurLocations.map(l => l.type));
    return Array.from(types).sort();
  }, [nagpurLocations]);

  // Filtered nagpur locations
  const filteredNagpurLocations = useMemo(() => {
    return nagpurLocations.filter(loc => {
      const matchesAccess = activeAccessFilter === 'all' || loc.access === activeAccessFilter;
      const matchesType = activeTypeFilters.size === 0 || activeTypeFilters.has(loc.type);
      const matchesSearch = !searchQuery || loc.name.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesAccess && matchesType && matchesSearch;
    });
  }, [nagpurLocations, activeAccessFilter, activeTypeFilters, searchQuery]);

  // Prepare cluster markers from nagpur data
  const nagpurClusterMarkers = useMemo(() => {
    return filteredNagpurLocations.map(loc => {
      const config = TYPE_CONFIG[loc.type] || { color: '#6b7280', label: loc.type, emoji: '📍' };
      const isPublic = loc.access === 'public';
      const markerColor = isPublic ? '#22c55e' : '#f97316';

      const icon = L.divIcon({
        className: 'custom-div-icon',
        html: `<div style="
          background: ${markerColor};
          color: white;
          width: 28px;
          height: 28px;
          border-radius: 50%;
          border: 2px solid white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 14px;
          box-shadow: 0 3px 10px ${markerColor}66;
          transition: transform 0.2s;
        " title="${loc.name}">${config.emoji}</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      const scoreStars = '★'.repeat(Math.round(loc.score * 5)) + '☆'.repeat(5 - Math.round(loc.score * 5));

      const popupContent = `
        <div style="padding: 14px; font-family: 'Inter', sans-serif;">
          <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px;">
            <span style="font-size: 18px;">${config.emoji}</span>
            <h3 style="font-weight: 800; font-size: 14px; margin: 0; color: var(--text-primary);">${loc.name}</h3>
          </div>
          <div style="display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px;">
            <span style="background: ${config.color}18; color: ${config.color}; padding: 2px 8px; border-radius: 20px; font-size: 11px; font-weight: 700; border: 1px solid ${config.color}30;">${config.label}</span>
            <span style="background: ${isPublic ? '#22c55e18' : '#f9731618'}; color: ${isPublic ? '#22c55e' : '#f97316'}; padding: 2px 8px; border-radius: 20px; font-size: 11px; font-weight: 700; border: 1px solid ${isPublic ? '#22c55e30' : '#f9731630'};">${isPublic ? '🔓 Public' : '🔒 Private'}</span>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 8px; border-top: 1px solid var(--card-border);">
            <span style="font-size: 13px; color: #eab308; letter-spacing: 1px;">${scoreStars}</span>
            <span style="font-size: 11px; color: var(--text-tertiary); font-weight: 600;">${loc.score.toFixed(1)} Score</span>
          </div>
        </div>
      `;

      return { lat: loc.lat, lng: loc.lng, popupContent, icon };
    });
  }, [filteredNagpurLocations]);

  // Theme effect
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme(prev => prev === 'light' ? 'dark' : 'light');

  // Auth Check
  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('parking_token');
      if (token) {
        try {
          const response = await fetch('/api/auth/me', {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          if (response.ok) {
            const userData = await response.json();
            setUser(userData);
          } else {
            localStorage.removeItem('parking_token');
          }
        } catch (err) {
          console.error("Auth check failed");
        }
      }
      setLoading(false);
    };
    checkAuth();
  }, []);

  // Fetch Parking Spots
  const fetchParkingSpots = async () => {
    try {
      const response = await fetch('/api/parking');
      const data = await response.json();
      setParkingSpots(data);
    } catch (error) {
      console.error("Failed to fetch parking spots", error);
    }
  };

  // Fetch User Bookings
  const fetchUserBookings = async () => {
    const token = localStorage.getItem('parking_token');
    if (!token) return;
    try {
      const response = await fetch('/api/user/bookings', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      setUserBookings(data);
    } catch (error) {
      console.error("Failed to fetch bookings");
    }
  };

  useEffect(() => {
    fetchParkingSpots();
    const interval = setInterval(fetchParkingSpots, 10000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (currentPage === 'dashboard') {
      fetchUserBookings();
    }
  }, [currentPage]);

  // Get User Location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        () => console.log("Location access denied")
      );
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('parking_token');
    setUser(null);
    setPage('home');
  };

  const handleBooking = async (spot: ParkingSpot) => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }

    const token = localStorage.getItem('parking_token');
    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          spotId: spot.id,
          spotName: spot.name,
          startTime: new Date().toISOString(),
          endTime: new Date(Date.now() + 3600000).toISOString(),
          totalPrice: spot.pricePerHour
        })
      });

      if (response.ok) {
        setToast({ message: "Booking successful!", type: 'success' });
        fetchParkingSpots();
        fetchUserBookings();
      } else {
        const err = await response.json();
        setToast({ message: err.error || "Booking failed", type: 'error' });
      }
    } catch (error) {
      console.error("Booking failed", error);
    }
  };

  const toggleSaveLocation = async (spotId: string) => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    const token = localStorage.getItem('parking_token');
    try {
      const response = await fetch('/api/user/saved-locations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ spotId })
      });
      if (response.ok) {
        const saved = await response.json();
        setUser({ ...user, savedLocations: saved });
      }
    } catch (err) {
      console.error("Failed to save location");
    }
  };

  const getSmartPrediction = async (spot: ParkingSpot) => {
    setIsAnalyzing(true);
    setPrediction(null);
    try {
      const response = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          spotName: spot.name,
          totalSlots: spot.totalSlots,
          availableSlots: spot.availableSlots
        })
      });
      const data = await response.json();
      if (data.prediction) {
        setPrediction(data.prediction);
      } else {
        throw new Error("No prediction returned");
      }
    } catch (error) {
      console.error("Prediction failed", error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Filtered Spots
  const filteredSpots = useMemo(() => {
    return parkingSpots.filter(spot => {
      const matchesSearch = spot.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        spot.address.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesPrice = spot.pricePerHour <= priceFilter;
      const matchesAvailability = availabilityFilter ? spot.availableSlots > 0 : true;
      const matchesEV = filterEV ? spot.amenities?.hasEV : true;
      const matchesCCTV = filterCCTV ? spot.amenities?.hasCCTV : true;
      const matchesCovered = filterCovered ? spot.amenities?.isCovered : true;
      return matchesSearch && matchesPrice && matchesAvailability && matchesEV && matchesCCTV && matchesCovered;
    });
  }, [parkingSpots, searchQuery, priceFilter, availabilityFilter, filterEV, filterCCTV, filterCovered]);

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-zinc-400 font-medium">Initializing SmartParking...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text)] font-sans selection:bg-[var(--accent)]/30 transition-colors duration-300 global-grid-bg">
      <Navbar
        user={user}
        onLogout={handleLogout}
        currentPage={currentPage}
        setPage={setPage}
        onOpenAuth={() => setAuthModalOpen(true)}
        onOpenJoin={() => setShowListSpaceForm(true)}
        theme={theme}
        toggleTheme={toggleTheme}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={(userData: UserProfile) => setUser(userData)}
      />

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className={cn(
              "fixed bottom-8 left-1/2 -translate-x-1/2 z-[200] px-8 py-4 rounded-2xl glass shadow-2xl flex items-center gap-4 border-2",
              toast.type === 'success' ? "border-green-500/50 text-green-400" : "border-red-500/50 text-red-400"
            )}
          >
            {toast.type === 'success' ? <ShieldCheck className="w-6 h-6" /> : <Info className="w-6 h-6" />}
            <span className="font-sans font-bold text-lg">{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="pt-20">
        <AnimatePresence mode="wait">
          {currentPage === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="px-6 min-h-[calc(100vh-80px)] flex flex-col items-center justify-center relative overflow-hidden"
            >
              {/* Background Glows */}
              <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[var(--accent)]/10 blur-[120px] rounded-full -z-10 animate-pulse" />
              <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[var(--accent)]/5 blur-[120px] rounded-full -z-10 animate-pulse delay-1000" />

              {/* Hero Section */}
              <section className="max-w-7xl mx-auto py-24 flex flex-col items-center text-center">
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full glass text-[var(--accent)] text-xs font-sans font-bold uppercase tracking-widest mb-10 shadow-xl shadow-[var(--accent)]/5"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Real-time Availability Tracking
                </motion.div>

                <motion.h1
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.6, delay: 0.1, ease: "easeOut" }}
                  className="text-4xl md:text-7xl font-sans font-black tracking-tighter mb-8 leading-[0.9] text-[var(--text-primary)]"
                >
                  FIND YOUR <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--accent-primary)] to-[var(--accent-secondary)]">SPOT</span> <br />
                  IN SECONDS.
                </motion.h1>

                <motion.p
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.6, delay: 0.2, ease: "easeOut" }}
                  className="text-[var(--text-secondary)] text-lg md:text-xl max-w-2xl mb-12 leading-relaxed font-body"
                >
                  Stop circling the block. Use our AI-powered platform to discover, book, and navigate to the best parking spaces near you.
                </motion.p>

                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.6, delay: 0.3, ease: "easeOut" }}
                  className="flex flex-col sm:flex-row gap-5 w-full max-w-3xl group"
                >
                  <div className="relative flex-1">
                    <label htmlFor="heroSearch" className="sr-only">Search parking in Nagpur</label>
                    <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] w-6 h-6 group-focus-within:text-[var(--accent)] transition-colors" />
                    <input
                      id="heroSearch"
                      type="text"
                      placeholder="Search parking in Nagpur..."
                      className="w-full glass rounded-3xl py-6 pl-16 pr-8 text-[var(--text)] text-xl placeholder:text-[var(--text-secondary)]/50 focus:outline-none focus:ring-4 focus:ring-[var(--accent)]/20 focus:border-[var(--accent)]/50 transition-all shadow-2xl"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      autoFocus
                    />
                  </div>
                  <button
                    onClick={() => setPage('map')}
                    className="btn-primary px-12 py-6 text-xl flex items-center justify-center gap-3 group"
                  >
                    <span>Find Parking</span>
                    <ChevronRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
                  </button>
                  <button
                    onClick={() => {
                      document.getElementById('community-section')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="btn-primary px-12 py-6 text-xl flex items-center justify-center gap-3 group bg-blue-600 hover:bg-blue-700"
                  >
                    <span>Join Our Community</span>
                  </button>
                </motion.div>

                <div className="mt-24 w-full max-w-6xl">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                    {[
                      { title: 'Phase 1', desc: 'Nagpur Metro (Current Focus)' },
                      { title: 'Phase 2', desc: 'Maharashtra Expansion' },
                      { title: 'Phase 3', desc: 'National Smart City Network' },
                      { title: 'Phase 4', desc: 'Global Urban Mobility' }
                    ].map((stat, i) => (
                      <motion.div
                        key={i}
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ duration: 0.6, delay: 0.4 + (i * 0.1), ease: "easeOut" }}
                        className="relative group"
                      >
                        <div className="absolute -inset-0.5 bg-gradient-to-r from-[var(--accent-primary)] to-[var(--accent-secondary)] rounded-3xl blur opacity-20 group-hover:opacity-40 transition duration-500" />
                        <div className="relative bento-card p-8 text-center h-full flex flex-col justify-center">
                          <div className="text-2xl font-sans font-black text-[var(--text-primary)] mb-2">{stat.title}</div>
                          <div className="text-xs font-sans font-bold text-[var(--text-secondary)] uppercase tracking-widest">{stat.desc}</div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>

                {/* Dashboard Preview */}
                <motion.div
                  initial={{ y: 40, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.8, delay: 0.6, ease: "easeOut" }}
                  className="mt-32 w-full max-w-6xl relative"
                >
                  <div className="absolute -inset-1 bg-gradient-to-r from-[var(--accent)] to-[var(--accent-secondary)] rounded-[2.5rem] blur-2xl opacity-20" />
                  <div className="relative rounded-[2.5rem] bg-[var(--surface)] border border-[var(--border)] shadow-2xl overflow-hidden flex flex-col transform scale-[0.85] sm:scale-95 md:scale-100 origin-top">
                    {/* MacOS Frame Header */}
                    <div className="h-12 bg-[var(--background)] border-b border-[var(--border)] flex items-center px-6 gap-2">
                      <div className="w-3 h-3 rounded-full bg-red-500/80" />
                      <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
                      <div className="w-3 h-3 rounded-full bg-green-500/80" />
                      <div className="flex-1 text-center text-xs font-mono text-[var(--text-secondary)] tracking-widest">smartparking.app/dashboard</div>
                    </div>
                    {/* Dashboard Content */}
                    <div className="p-8 grid grid-cols-1 md:grid-cols-3 gap-8 bg-[var(--background)]/50">
                      {/* Left Column */}
                      <div className="col-span-2 space-y-6">
                        <div className="flex justify-between items-center mb-4">
                          <h3 className="text-2xl font-sans font-bold text-[var(--text)]">Live City Status</h3>
                          <div className="flex gap-2">
                            <span className="px-3 py-1 rounded-full bg-green-500/10 text-green-500 text-xs font-bold border border-green-500/20">System Normal</span>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="premium-card p-6">
                            <div className="text-sm text-[var(--text-secondary)] mb-2">Total Capacity</div>
                            <div className="text-3xl font-black text-[var(--text)]">8,450</div>
                          </div>
                          <div className="premium-card p-6">
                            <div className="text-sm text-[var(--text-secondary)] mb-2">Currently Available</div>
                            <div className="text-3xl font-black text-[var(--accent)]">1,243</div>
                          </div>
                        </div>
                        <div className="premium-card p-6 h-64 flex items-center justify-center border-dashed">
                          <span className="text-[var(--text-secondary)] font-mono text-sm">Real-time Occupancy Chart Placeholder</span>
                        </div>
                      </div>
                      {/* Right Column */}
                      <div className="space-y-6">
                        <h3 className="text-xl font-sans font-bold text-[var(--text)] mb-4">Recent Alerts</h3>
                        <div className="space-y-4">
                          {[
                            { title: 'High Demand', desc: 'Sitabuldi Zone is at 95% capacity.', time: '2m ago', color: 'text-yellow-500', bg: 'bg-yellow-500/10' },
                            { title: 'Maintenance', desc: 'Camera 4 offline in Sadar.', time: '15m ago', color: 'text-red-500', bg: 'bg-red-500/10' },
                            { title: 'New Zone', desc: 'Dharampeth VIP now active.', time: '1h ago', color: 'text-green-500', bg: 'bg-green-500/10' }
                          ].map((alert, i) => (
                            <div key={i} className="premium-card p-4 flex gap-4 items-start">
                              <div className={cn("w-8 h-8 rounded-full flex items-center justify-center shrink-0", alert.bg)}>
                                <Info className={cn("w-4 h-4", alert.color)} />
                              </div>
                              <div>
                                <div className="text-sm font-bold text-[var(--text)]">{alert.title}</div>
                                <div className="text-xs text-[var(--text-secondary)] mt-1">{alert.desc}</div>
                                <div className="text-[10px] text-[var(--text-tertiary)] mt-2 font-mono">{alert.time}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
                {/* Community Section */}
                <motion.div
                  id="community-section"
                  initial={{ y: 40, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.8, delay: 0.7, ease: "easeOut" }}
                  className="mt-32 w-full max-w-6xl"
                >
                  <div className="text-center mb-12">
                    <h2 className="text-4xl font-sans font-black text-[var(--text-primary)] mb-4">Join Our Smart City Program</h2>
                    <p className="text-[var(--text-secondary)] text-lg max-w-2xl mx-auto">We invite committees, student groups, and local organizations to partner with us in building a smarter, more connected parking ecosystem.</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div className="premium-card p-8 text-center relative overflow-hidden">
                      <div className="absolute top-4 right-4 bg-[var(--accent)]/10 text-[var(--accent)] text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-widest">AI-powered</div>
                      <div className="w-16 h-16 rounded-2xl bg-[var(--accent)]/10 flex items-center justify-center mx-auto mb-6">
                        <User className="w-8 h-8 text-[var(--accent)]" />
                      </div>
                      <h3 className="text-2xl font-bold mb-4">Student Groups</h3>
                      <p className="text-[var(--text-secondary)] mb-6">Collaborate on research, get access to our API, and help shape the future of urban mobility.</p>
                      <button className="btn-secondary w-full">Partner With Us</button>
                    </div>
                    <div className="premium-card p-8 text-center relative overflow-hidden">
                      <div className="absolute top-4 right-4 bg-[var(--accent)]/10 text-[var(--accent)] text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-widest">AI-powered</div>
                      <div className="w-16 h-16 rounded-2xl bg-[var(--accent)]/10 flex items-center justify-center mx-auto mb-6">
                        <Layers className="w-8 h-8 text-[var(--accent)]" />
                      </div>
                      <h3 className="text-2xl font-bold mb-4">Local Committees</h3>
                      <p className="text-[var(--text-secondary)] mb-6">Integrate your neighborhood parking into our network and manage it efficiently.</p>
                      <button className="btn-secondary w-full">Join Network</button>
                    </div>
                    <div className="premium-card p-8 text-center relative overflow-hidden">
                      <div className="absolute top-4 right-4 bg-[var(--accent)]/10 text-[var(--accent)] text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-widest">AI-powered</div>
                      <div className="w-16 h-16 rounded-2xl bg-[var(--accent)]/10 flex items-center justify-center mx-auto mb-6">
                        <Zap className="w-8 h-8 text-[var(--accent)]" />
                      </div>
                      <h3 className="text-2xl font-bold mb-4">Tech Innovators</h3>
                      <p className="text-[var(--text-secondary)] mb-6">Build on top of our platform and create new solutions for smart city infrastructure.</p>
                      <button className="btn-secondary w-full">Explore API</button>
                    </div>
                  </div>
                </motion.div>

                {/* List Your Space Feature */}
                <motion.div
                  initial={{ y: 40, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.8, delay: 0.8, ease: "easeOut" }}
                  className="mt-32 w-full max-w-6xl relative"
                >
                  <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-emerald-500 rounded-[2.5rem] blur-xl opacity-30" />
                  <div className="relative rounded-[2.5rem] bg-[var(--surface)] border border-[var(--border)] shadow-2xl overflow-hidden p-12 flex flex-col md:flex-row items-center justify-between gap-8">
                    <div className="flex-1">
                      <h2 className="text-4xl font-sans font-black text-[var(--text-primary)] mb-4">Earn with your Space</h2>
                      <p className="text-[var(--text-secondary)] text-xl mb-8">Have a parking spot available? Join our network and start earning.</p>
                      <button
                        onClick={() => setShowListSpaceForm(true)}
                        className="btn-primary px-8 py-4 text-lg bg-blue-600 hover:bg-blue-700"
                      >
                        List Your Space
                      </button>
                    </div>
                    <div className="flex-1 flex justify-center">
                      <div className="w-64 h-64 rounded-full bg-gradient-to-br from-blue-600/20 to-emerald-500/20 flex items-center justify-center border-4 border-[var(--surface)] shadow-2xl">
                        <IndianRupee className="w-32 h-32 text-blue-600" />
                      </div>
                    </div>
                  </div>
                </motion.div>
              </section>
            </motion.div>
          )}

          {currentPage === 'map' && (
            <motion.div
              key="map"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="h-[calc(100vh-80px)] flex flex-col md:flex-row overflow-hidden"
            >
              {/* Sidebar */}
              <div className="w-full md:w-[400px] bg-[var(--surface)] border-r border-[var(--border)] flex flex-col transition-colors duration-300 relative z-20 h-[calc(100vh-80px)] sticky top-0 overflow-hidden">
                <div className="max-h-[50%] h-auto p-4 border-b border-[var(--border)] space-y-3 shrink-0 overflow-y-auto custom-scrollbar">
                  <div className="relative group">
                    <label htmlFor="sidebarSearch" className="sr-only">Search Nagpur locations</label>
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] group-focus-within:text-[var(--accent)] w-5 h-5 transition-colors" />
                    <input
                      id="sidebarSearch"
                      type="text"
                      placeholder="Search Nagpur locations..."
                      className="input-premium pl-12 pr-12 py-3.5 text-base"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    <button
                      onClick={() => {
                        if (navigator.geolocation) {
                          navigator.geolocation.getCurrentPosition(
                            (position) => {
                              setUserLocation({
                                lat: position.coords.latitude,
                                lng: position.coords.longitude
                              });
                            }
                          );
                        }
                      }}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors"
                      title="Locate Me"
                    >
                      <Navigation className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Smart Location Filters */}
                  <div className="space-y-3">
                    {/* Access filter */}
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <Filter className="w-3.5 h-3.5 text-[var(--accent)]" />
                        <span className="text-[10px] font-sans font-bold text-[var(--text-secondary)] uppercase tracking-widest">Parking Access</span>
                      </div>
                      <div className="flex gap-2">
                        {(['all', 'public', 'private'] as const).map(val => (
                          <button
                            key={val}
                            onClick={() => setActiveAccessFilter(val)}
                            className={cn(
                              "filter-chip",
                              activeAccessFilter === val ? "filter-chip-active" : "filter-chip-inactive"
                            )}
                          >
                            {val === 'all' ? '🌐 All' : val === 'public' ? '🔓 Public' : '🔒 Private'}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Type filter */}
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <Layers className="w-3.5 h-3.5 text-[var(--accent)]" />
                        <span className="text-[10px] font-sans font-bold text-[var(--text-secondary)] uppercase tracking-widest">Location Type</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {availableTypes.map(type => {
                          const config = TYPE_CONFIG[type] || { color: '#6b7280', label: type, emoji: '📍' };
                          return (
                            <button
                              key={type}
                              onClick={() => toggleTypeFilter(type)}
                              className={cn(
                                "filter-chip text-[11px]",
                                activeTypeFilters.has(type) ? "filter-chip-active" : "filter-chip-inactive"
                              )}
                            >
                              {config.emoji} {config.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Data stats */}
                    <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--background)] border border-[var(--border)]">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-[var(--accent)]" />
                        <span className="text-[10px] font-sans font-bold text-[var(--text-secondary)] uppercase tracking-widest">
                          {nagpurDataLoading ? 'Loading...' : `${filteredNagpurLocations.length} locations`}
                        </span>
                      </div>
                      {nagpurDataLoading && <Loader2 className="w-4 h-4 text-[var(--accent)] animate-spin" />}
                      {!nagpurDataLoading && activeTypeFilters.size > 0 && (
                        <button
                          onClick={() => setActiveTypeFilters(new Set())}
                          className="text-[10px] font-bold text-[var(--accent)] hover:underline"
                        >
                          Clear filters
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--background)] border border-[var(--border)]">
                    <div className="flex items-center gap-2">
                      <Star className="w-3.5 h-3.5 text-[var(--accent)]" />
                      <span className="text-[10px] font-sans font-bold text-[var(--text)] uppercase tracking-widest">Predictive Availability</span>
                    </div>
                    <button
                      onClick={() => setIsPredictiveAvailabilityEnabled(!isPredictiveAvailabilityEnabled)}
                      aria-label="Toggle predictive availability"
                      className={cn(
                        "w-12 h-6 rounded-full transition-all relative",
                        isPredictiveAvailabilityEnabled ? "bg-[var(--accent)]" : "bg-zinc-700"
                      )}
                    >
                      <div className={cn(
                        "absolute top-1 w-4 h-4 bg-white rounded-full transition-all shadow-md",
                        isPredictiveAvailabilityEnabled ? "right-1" : "left-1"
                      )} />
                    </button>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <label htmlFor="priceFilter" className="text-[10px] font-sans font-bold text-[var(--text-secondary)] uppercase tracking-widest">Max Price: ₹{priceFilter}</label>
                    </div>
                    <input
                      id="priceFilter"
                      type="range"
                      min="20"
                      max="100"
                      step="10"
                      value={priceFilter}
                      onChange={(e) => setPriceFilter(parseInt(e.target.value))}
                      className="w-full h-2 bg-[var(--border)] rounded-lg appearance-none cursor-pointer accent-[var(--accent)]"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="flex items-center gap-3 cursor-pointer group">
                      <div className={cn("w-5 h-5 rounded border flex items-center justify-center transition-colors", filterEV ? "bg-[var(--accent)] border-[var(--accent)]" : "border-[var(--border)] group-hover:border-[var(--accent)]/50")}>
                        {filterEV && <Check className="w-3 h-3 text-white" />}
                      </div>
                      <span className="text-sm font-body text-[var(--text-secondary)] group-hover:text-[var(--text)] transition-colors">EV Charging</span>
                      <input type="checkbox" className="hidden" checked={filterEV} onChange={(e) => setFilterEV(e.target.checked)} />
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer group">
                      <div className={cn("w-5 h-5 rounded border flex items-center justify-center transition-colors", filterCCTV ? "bg-[var(--accent)] border-[var(--accent)]" : "border-[var(--border)] group-hover:border-[var(--accent)]/50")}>
                        {filterCCTV && <Check className="w-3 h-3 text-white" />}
                      </div>
                      <span className="text-sm font-body text-[var(--text-secondary)] group-hover:text-[var(--text)] transition-colors">CCTV Secured</span>
                      <input type="checkbox" className="hidden" checked={filterCCTV} onChange={(e) => setFilterCCTV(e.target.checked)} />
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer group">
                      <div className={cn("w-5 h-5 rounded border flex items-center justify-center transition-colors", filterCovered ? "bg-[var(--accent)] border-[var(--accent)]" : "border-[var(--border)] group-hover:border-[var(--accent)]/50")}>
                        {filterCovered && <Check className="w-3 h-3 text-white" />}
                      </div>
                      <span className="text-sm font-body text-[var(--text-secondary)] group-hover:text-[var(--text)] transition-colors">Covered Parking</span>
                      <input type="checkbox" className="hidden" checked={filterCovered} onChange={(e) => setFilterCovered(e.target.checked)} />
                    </label>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar bg-[var(--background)]">
                  {filteredSpots.map((spot, i) => (
                    <motion.div
                      key={spot.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                      onClick={() => setSelectedSpot(spot)}
                      onMouseEnter={() => setHoveredSpotId(spot.id)}
                      onMouseLeave={() => setHoveredSpotId(null)}
                      className={cn(
                        "premium-card card-glow p-6 cursor-pointer group relative overflow-hidden",
                        selectedSpot?.id === spot.id
                          ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/20"
                          : "hover:border-[var(--accent)]/50"
                      )}
                    >
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleSaveLocation(spot.id);
                        }}
                        aria-label={user?.savedLocations.includes(spot.id) ? "Remove from favorites" : "Add to favorites"}
                        className="absolute top-6 right-6 z-10 p-2 rounded-xl glass text-[var(--text-secondary)] hover:text-red-500 transition-colors"
                      >
                        <Heart className={cn("w-5 h-5", user?.savedLocations.includes(spot.id) && "fill-red-500 text-red-500")} />
                      </button>

                      <div className="flex flex-col items-start mb-3 pr-10 gap-2">
                        <h4 className="text-xl font-sans font-bold text-[var(--text)] group-hover:text-[var(--accent)] transition-colors">{spot.name}</h4>
                        {spot.isCommunityMember && (
                          <span className="px-2 py-1 bg-blue-600/10 text-blue-600 border border-blue-600/20 text-[10px] font-bold uppercase tracking-widest rounded-md">
                            Community Member
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-[var(--text-secondary)] mb-4 line-clamp-1 font-body">{spot.address}</p>

                      <div className="flex flex-wrap gap-2 mb-6">
                        {spot.amenities?.hasEV && <div className="p-1.5 rounded-lg bg-[var(--background)] border border-[var(--border)] text-[var(--text-secondary)]" title="EV Charging"><Zap className="w-3.5 h-3.5" /></div>}
                        {spot.amenities?.hasCCTV && <div className="p-1.5 rounded-lg bg-[var(--background)] border border-[var(--border)] text-[var(--text-secondary)]" title="CCTV Secured"><Video className="w-3.5 h-3.5" /></div>}
                        {spot.amenities?.hasWheelchair && <div className="p-1.5 rounded-lg bg-[var(--background)] border border-[var(--border)] text-[var(--text-secondary)]" title="Wheelchair Accessible"><Accessibility className="w-3.5 h-3.5" /></div>}
                        {spot.walkingDistance && (
                          <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[var(--background)] border border-[var(--border)] text-[var(--text-secondary)] text-xs font-sans font-bold">
                            <Footprints className="w-3.5 h-3.5" />
                            {spot.walkingDistance} min walk
                          </div>
                        )}
                        {isPredictiveAvailabilityEnabled && (
                          <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[var(--accent)]/10 border border-[var(--accent)]/20 text-[var(--accent)] text-xs font-sans font-bold w-full mt-2">
                            <Star className="w-3.5 h-3.5" />
                            {spot.status === 'available' ? 'Likely to remain available for 2+ hours' : spot.status === 'limited' ? 'Expected to fill in 30 mins' : 'Spots may open up in 1 hour'}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className={cn(
                            "flex items-center gap-1.5 text-xs font-sans font-bold px-3 py-1 rounded-full",
                            spot.status === 'available' ? "bg-green-500/10 text-green-500 border border-green-500/20" :
                              spot.status === 'limited' ? "bg-yellow-500/10 text-yellow-500 border border-yellow-500/20" :
                                "bg-red-500/10 text-red-500 border border-red-500/20"
                          )}>
                            <div className={cn("w-2 h-2 rounded-full",
                              spot.status === 'available' ? "bg-green-500" :
                                spot.status === 'limited' ? "bg-yellow-500" :
                                  "bg-red-500"
                            )} />
                            {spot.availableSlots} Slots Available
                          </div>
                          <div className="text-lg font-sans font-black text-[var(--text)]">₹{spot.pricePerHour}<span className="text-xs text-[var(--text-secondary)] font-body font-normal">/hr</span></div>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedSpot(spot);
                            setPage('details');
                          }}
                          aria-label="View details"
                          className="p-2.5 rounded-xl bg-[var(--background)] text-[var(--text-secondary)] hover:text-[var(--accent)] hover:border-[var(--accent)]/50 border border-[var(--border)] transition-all hover:scale-110"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* Map Area */}
              <div className="flex-1 relative bg-[var(--background)] overflow-hidden">
                <div className="absolute top-6 right-6 z-[1000] flex flex-col gap-3">
                  <button
                    onClick={() => setIsSatelliteView(!isSatelliteView)}
                    className="p-3 rounded-2xl glass bg-[var(--surface)]/80 text-[var(--text)] hover:text-[var(--accent)] shadow-xl shadow-black/10 transition-all hover:scale-110 border border-[var(--border)]"
                    title="Toggle Satellite View"
                  >
                    <Layers className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => {
                      if (navigator.geolocation) {
                        navigator.geolocation.getCurrentPosition(
                          (position) => {
                            setUserLocation({
                              lat: position.coords.latitude,
                              lng: position.coords.longitude
                            });
                          }
                        );
                      }
                    }}
                    className="p-3 rounded-2xl glass bg-[var(--surface)]/80 text-[var(--text)] hover:text-[var(--accent)] shadow-xl shadow-black/10 transition-all hover:scale-110 border border-[var(--border)]"
                    title="Center GPS"
                  >
                    <Navigation className="w-5 h-5" />
                  </button>
                </div>
                <MapContainer
                  center={[userLocation.lat, userLocation.lng]}
                  zoom={13}
                  style={{ height: '100%', width: '100%' }}
                  className="z-0"
                >
                  <ChangeView center={userLocation} />
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url={isSatelliteView
                      ? "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                      : theme === 'dark'
                        ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                        : "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"}
                  />
                  {filteredSpots.map(spot => {
                    const markerColor = spot.status === 'available' ? '#22c55e' :
                      spot.status === 'limited' ? '#eab308' : '#ef4444';

                    const isHovered = hoveredSpotId === spot.id;
                    const customIcon = L.divIcon({
                      className: 'custom-div-icon',
                      html: `<div style="
                        background-color: ${markerColor}; 
                        color: white;
                        font-family: 'Inter', sans-serif;
                        font-weight: 800;
                        font-size: 12px;
                        padding: 4px 8px;
                        border-radius: 20px;
                        border: 2px solid white; 
                        box-shadow: 0 4px 12px ${markerColor}66;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        white-space: nowrap;
                        transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
                        transform: ${isHovered ? 'scale(1.15) translateY(-8px)' : 'scale(1)'};
                      ">₹${spot.pricePerHour}</div>`,
                      iconSize: [40, 24],
                      iconAnchor: [20, 12]
                    });

                    return (
                      <Marker
                        key={spot.id}
                        position={[spot.lat, spot.lng]}
                        icon={customIcon}
                        eventHandlers={{
                          click: () => setSelectedSpot(spot),
                        }}
                      >
                        <Popup>
                          <div className="p-2 min-w-[150px]">
                            <h3 className="font-bold text-sm mb-1">{spot.name}</h3>
                            <div className="flex justify-between items-center mb-2">
                              <span className="text-xs text-zinc-600">₹{spot.pricePerHour}/hr</span>
                              <span className={cn(
                                "text-[10px] font-bold px-1.5 py-0.5 rounded",
                                spot.status === 'available' ? "bg-green-100 text-green-700" :
                                  spot.status === 'limited' ? "bg-yellow-100 text-yellow-700" :
                                    "bg-red-100 text-red-700"
                              )}>{spot.availableSlots} left</span>
                            </div>
                            <button
                              onClick={() => setPage('details')}
                              className="w-full py-1.5 bg-[var(--accent)] text-white text-[10px] font-bold rounded hover:opacity-90 transition-all"
                            >
                              View Details
                            </button>
                          </div>
                        </Popup>
                      </Marker>
                    );
                  })}
                  {/* Nagpur JSON data markers with clustering */}
                  <MarkerClusterGroup markers={nagpurClusterMarkers} />
                </MapContainer>
              </div>
            </motion.div>
          )}

          {currentPage === 'dashboard' && user && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-7xl mx-auto px-6 py-24"
            >
              <div className="flex items-center gap-8 mb-16">
                <div className="w-24 h-24 rounded-[2rem] bg-[var(--accent)] flex items-center justify-center text-4xl font-sans font-black text-white shadow-2xl shadow-[var(--accent)]/20">
                  {user.displayName.charAt(0)}
                </div>
                <div>
                  <h1 className="text-5xl font-sans font-black mb-2 text-[var(--text)] tracking-tight">{user.displayName}</h1>
                  <p className="text-[var(--text-secondary)] font-body text-lg">{user.email} • <span className="font-mono text-sm uppercase tracking-widest text-[var(--accent)]">{user.role}</span></p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-16">
                <div className="lg:col-span-2 space-y-16">
                  {/* Recent Bookings */}
                  <section>
                    <div className="flex items-center gap-4 mb-8">
                      <div className="w-10 h-10 rounded-xl bg-[var(--accent)]/10 flex items-center justify-center">
                        <History className="text-[var(--accent)] w-6 h-6" />
                      </div>
                      <h2 className="text-3xl font-sans font-bold text-[var(--text)]">Recent Bookings</h2>
                    </div>
                    <div className="space-y-6">
                      {userBookings.length > 0 ? userBookings.map((booking, i) => (
                        <motion.div
                          key={booking.id}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: i * 0.1 }}
                          className="premium-card p-8 flex items-center justify-between"
                        >
                          <div>
                            <h4 className="font-sans font-bold text-xl mb-2 text-[var(--text)]">{booking.spotName}</h4>
                            <p className="text-sm text-[var(--text-secondary)] font-body">
                              {new Date(booking.startTime).toLocaleDateString()} • {new Date(booking.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </p>
                          </div>
                          <div className="text-right">
                            <div className="text-2xl font-sans font-black text-[var(--text)] mb-2">₹{booking.totalPrice}</div>
                            <span className={cn(
                              "px-3 py-1 rounded-full text-[10px] font-sans font-black uppercase tracking-widest border",
                              booking.status === 'active' ? "bg-green-500/10 text-green-500 border-green-500/20" :
                                booking.status === 'completed' ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" :
                                  "bg-red-500/10 text-red-500 border-red-500/20"
                            )}>
                              {booking.status}
                            </span>
                          </div>
                        </motion.div>
                      )) : (
                        <div className="p-16 rounded-[2.5rem] bg-[var(--surface)] border-2 border-[var(--border)] border-dashed text-center">
                          <p className="text-[var(--text-secondary)] text-lg font-body">No bookings yet. Find a spot to get started!</p>
                        </div>
                      )}
                    </div>
                  </section>

                  {/* Saved Locations */}
                  <section>
                    <div className="flex items-center gap-4 mb-8">
                      <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">
                        <Heart className="text-red-500 w-6 h-6" />
                      </div>
                      <h2 className="text-3xl font-sans font-bold text-[var(--text)]">Saved Locations</h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {user.savedLocations.map((id, i) => {
                        const spot = parkingSpots.find(s => s.id === id);
                        if (!spot) return null;
                        return (
                          <motion.div
                            key={id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.1 }}
                            className="premium-card p-8 cursor-pointer group"
                            onClick={() => { setSelectedSpot(spot); setPage('details'); }}
                          >
                            <h4 className="text-xl font-sans font-bold mb-2 text-[var(--text)] group-hover:text-[var(--accent)] transition-colors">{spot.name}</h4>
                            <p className="text-sm text-[var(--text-secondary)] mb-6 font-body line-clamp-1">{spot.address}</p>
                            <div className="flex items-center justify-between pt-4 border-t border-[var(--border)]">
                              <span className="text-lg font-sans font-black text-[var(--accent)]">₹{spot.pricePerHour}/hr</span>
                              <ChevronRight className="w-5 h-5 text-[var(--text-secondary)] group-hover:translate-x-1 transition-transform" />
                            </div>
                          </motion.div>
                        );
                      })}
                      {user.savedLocations.length === 0 && (
                        <div className="col-span-2 p-16 rounded-[2.5rem] bg-[var(--surface)] border-2 border-[var(--border)] border-dashed text-center">
                          <p className="text-[var(--text-secondary)] text-lg font-body">No saved locations. Heart a spot to save it here.</p>
                        </div>
                      )}
                    </div>
                  </section>
                </div>

                <div className="space-y-8">
                  <div className="premium-card p-10 bg-[var(--accent)]/5 border-[var(--accent)]/20">
                    <h3 className="text-2xl font-sans font-bold mb-8 text-[var(--text)]">Account Stats</h3>
                    <div className="space-y-6">
                      <div className="flex justify-between items-center">
                        <span className="text-[var(--text-secondary)] font-body">Total Bookings</span>
                        <span className="text-xl font-sans font-black text-[var(--text)]">{userBookings.length}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-[var(--text-secondary)] font-body">Saved Spots</span>
                        <span className="text-xl font-sans font-black text-[var(--text)]">{user.savedLocations.length}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-[var(--text-secondary)] font-body">Member Since</span>
                        <span className="text-xl font-sans font-black text-[var(--text)]">Mar 2026</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {currentPage === 'details' && selectedSpot && (
            <motion.div
              key="details"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="max-w-7xl mx-auto px-6 py-24"
            >
              <button
                onClick={() => setPage('map')}
                aria-label="Back to map"
                className="flex items-center gap-3 px-6 py-3 rounded-2xl glass text-[var(--text-secondary)] hover:text-[var(--text)] mb-12 transition-all hover:scale-105 active:scale-95"
              >
                <ChevronRight className="w-5 h-5 rotate-180" />
                <span className="font-sans font-bold">Back to Map</span>
              </button>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-16">
                <div className="lg:col-span-2 space-y-12">
                  <div className="relative h-[500px] rounded-[2.5rem] overflow-hidden bg-[var(--surface)] shadow-2xl group">
                    <img
                      src={`https://picsum.photos/seed/${selectedSpot.id}/1200/800`}
                      alt={selectedSpot.name}
                      className="w-full h-full object-cover opacity-80 group-hover:scale-110 transition-transform duration-700"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
                    <div className="absolute bottom-12 left-12 right-12">
                      <h1 className="text-6xl font-sans font-black mb-4 text-white tracking-tight leading-none">{selectedSpot.name}</h1>
                      <div className="flex items-center gap-6">
                        <div className="flex items-center gap-2 text-[var(--accent)] bg-[var(--accent)]/10 px-4 py-2 rounded-xl backdrop-blur-md">
                          <Star className="w-5 h-5 fill-[var(--accent)]" />
                          <span className="text-lg font-sans font-black">{selectedSpot.rating || '4.5'}</span>
                        </div>
                        <div className="flex items-center gap-2 text-white/80 bg-white/5 px-4 py-2 rounded-xl backdrop-blur-md">
                          <MapPin className="w-5 h-5" />
                          <span className="text-lg font-sans font-bold">{selectedSpot.address}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                    {[
                      { label: 'Price', value: `₹${selectedSpot.pricePerHour}/hr`, icon: IndianRupee },
                      { label: 'Available', value: `${selectedSpot.availableSlots} / ${selectedSpot.totalSlots}`, icon: ShieldCheck },
                      { label: 'Hours', value: selectedSpot.operatingHours, icon: Clock },
                      { label: 'Security', value: 'CCTV 24/7', icon: ShieldCheck }
                    ].map((item, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 + (i * 0.1) }}
                        className="premium-card p-8 flex flex-col items-center text-center"
                      >
                        <div className="w-10 h-10 rounded-xl bg-[var(--accent)]/10 flex items-center justify-center mb-4">
                          <item.icon className="w-5 h-5 text-[var(--accent)]" />
                        </div>
                        <div className="text-[var(--text-secondary)] text-[10px] font-sans font-black uppercase tracking-widest mb-2">{item.label}</div>
                        <div className="text-xl font-sans font-black text-[var(--text)]">{item.value}</div>
                      </motion.div>
                    ))}
                  </div>

                  <div className="flex gap-6">
                    <button
                      onClick={() => window.open(`https://www.google.com/maps/dir/?api=1&destination=${selectedSpot.lat},${selectedSpot.lng}`, '_blank')}
                      className="btn-primary flex-1 py-5 text-xl flex items-center justify-center gap-3"
                    >
                      <Navigation className="w-6 h-6" />
                      Navigate to Spot
                    </button>
                  </div>

                  <div className="space-y-6">
                    <h3 className="text-3xl font-sans font-bold text-[var(--text)]">About this location</h3>
                    <p className="text-[var(--text-secondary)] leading-relaxed text-xl font-body">
                      {selectedSpot.description}
                    </p>
                  </div>

                  {/* AI Prediction Card */}
                  <div className="p-8 rounded-3xl bg-emerald-500/5 border border-emerald-500/20 relative overflow-hidden group">
                    <div className="relative z-10">
                      <div className="flex items-center justify-between mb-8">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-2xl bg-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                            <ShieldCheck className="text-black w-6 h-6" />
                          </div>
                          <div>
                            <h4 className="text-xl font-black text-emerald-400">AI Parking Analyzer</h4>
                            <p className="text-zinc-500 text-xs uppercase tracking-widest">Real-time Smart Insights</p>
                          </div>
                        </div>
                        {prediction && (
                          <div className={cn(
                            "px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest border",
                            prediction.status === 'success' ? "bg-green-500/10 text-green-500 border-green-500/20" :
                              prediction.status === 'warning' ? "bg-yellow-500/10 text-yellow-500 border-yellow-500/20" :
                                "bg-red-500/10 text-red-500 border-red-500/20"
                          )}>
                            {prediction.density_label}
                          </div>
                        )}
                      </div>

                      <AnimatePresence mode="wait">
                        {isAnalyzing ? (
                          <motion.div
                            key="analyzing"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="flex flex-col items-center py-12 gap-4"
                          >
                            <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                            <p className="text-zinc-400 font-bold animate-pulse">Analyzing Nagpur traffic trends...</p>
                          </motion.div>
                        ) : prediction ? (
                          <motion.div
                            key="result"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="space-y-8"
                          >
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              <div className="p-6 rounded-2xl bg-zinc-900/50 border border-zinc-800">
                                <div className="text-zinc-500 text-[10px] uppercase tracking-widest mb-3 flex items-center gap-2">
                                  <Clock className="w-3 h-3" />
                                  Availability Trend
                                </div>
                                <p className="text-xl font-bold text-white leading-tight">
                                  {prediction.trend}
                                </p>
                              </div>
                              <div className="p-6 rounded-2xl bg-zinc-900/50 border border-zinc-800">
                                <div className="text-zinc-500 text-[10px] uppercase tracking-widest mb-3 flex items-center gap-2">
                                  <span>{prediction.insight_icon}</span>
                                  Smart Suggestion
                                </div>
                                <p className={cn(
                                  "text-xl font-bold leading-tight",
                                  prediction.status === 'success' ? "text-green-400" :
                                    prediction.status === 'warning' ? "text-yellow-400" :
                                      "text-red-400"
                                )}>
                                  {prediction.suggestion}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-4 pt-4 border-t border-zinc-800/50">
                              <button
                                onClick={() => getSmartPrediction(selectedSpot)}
                                className="text-xs font-bold text-emerald-500 hover:text-emerald-400 transition-colors flex items-center gap-2"
                              >
                                <History className="w-4 h-4" />
                                Refresh Analysis
                              </button>
                            </div>
                          </motion.div>
                        ) : (
                          <div className="text-center py-8">
                            <p className="text-zinc-400 mb-8 max-w-md mx-auto">
                              Our AI can predict availability for your arrival time by analyzing historical trends and real-time density.
                            </p>
                            <button
                              onClick={() => getSmartPrediction(selectedSpot)}
                              className="px-10 py-4 bg-emerald-500 text-black font-black rounded-2xl hover:bg-emerald-400 transition-all shadow-xl shadow-emerald-500/20 group-hover:scale-105"
                            >
                              Analyze with AI
                            </button>
                          </div>
                        )}
                      </AnimatePresence>
                    </div>
                    <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/5 blur-[120px] -mr-48 -mt-48" />
                  </div>
                </div>

                <div className="space-y-8">
                  <div className="premium-card p-10 sticky top-32 shadow-2xl shadow-black/20">
                    <h3 className="text-2xl font-sans font-bold mb-8 text-[var(--text)]">Reserve your spot</h3>
                    <div className="space-y-6 mb-10">
                      <div className="flex justify-between text-base">
                        <span className="text-[var(--text-secondary)] font-body">Hourly Rate</span>
                        <span className="text-[var(--text)] font-sans font-bold">₹{selectedSpot.pricePerHour}.00</span>
                      </div>
                      <div className="flex justify-between text-base">
                        <span className="text-[var(--text-secondary)] font-body">Service Fee</span>
                        <span className="text-[var(--text)] font-sans font-bold">₹5.00</span>
                      </div>
                      <div className="pt-6 border-t border-[var(--border)] flex justify-between items-center">
                        <span className="font-sans font-bold text-lg text-[var(--text)]">Total (1hr)</span>
                        <span className="text-4xl font-sans font-black text-[var(--accent)]">₹{selectedSpot.pricePerHour + 5}</span>
                      </div>
                    </div>
                    <button
                      onClick={() => getSmartPrediction(selectedSpot)}
                      className={cn(
                        "w-full py-5 rounded-2xl font-sans font-black text-xl transition-all shadow-xl bg-[var(--accent)] text-white hover:scale-[1.02] active:scale-95 shadow-[var(--accent)]/20"
                      )}
                    >
                      Check Live Status
                    </button>
                    <p className="mt-6 text-center text-xs text-[var(--text-secondary)] font-body">
                      Secure payment processed via SmartParking Pay
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
          {currentPage === 'admin' && user?.role === 'admin' && (
            <motion.div
              key="admin"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-7xl mx-auto px-6 py-24"
            >
              <div className="flex items-center gap-4 mb-12">
                <div className="w-12 h-12 rounded-xl bg-[var(--accent)]/10 flex items-center justify-center">
                  <LayoutDashboard className="text-[var(--accent)] w-6 h-6" />
                </div>
                <h1 className="text-4xl font-sans font-black text-[var(--text)]">Admin Dashboard</h1>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
                <div className="premium-card p-6">
                  <div className="text-sm text-[var(--text-secondary)] mb-2 font-body">Total Revenue</div>
                  <div className="text-3xl font-black text-[var(--text)]">₹1,24,500</div>
                  <div className="text-xs text-green-500 mt-2 font-bold">+12% from last month</div>
                </div>
                <div className="premium-card p-6">
                  <div className="text-sm text-[var(--text-secondary)] mb-2 font-body">Active Users</div>
                  <div className="text-3xl font-black text-[var(--text)]">45,231</div>
                  <div className="text-xs text-green-500 mt-2 font-bold">+5% from last month</div>
                </div>
                <div className="premium-card p-6">
                  <div className="text-sm text-[var(--text-secondary)] mb-2 font-body">Occupancy Rate</div>
                  <div className="text-3xl font-black text-[var(--text)]">82%</div>
                  <div className="text-xs text-yellow-500 mt-2 font-bold">Live Chart</div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-8">
                  <div className="premium-card p-8">
                    <h3 className="text-2xl font-sans font-bold mb-6 text-[var(--text)]">Space Management</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-[var(--border)] text-[var(--text-secondary)] text-sm font-body">
                            <th className="pb-4 font-medium">Location</th>
                            <th className="pb-4 font-medium">Owner</th>
                            <th className="pb-4 font-medium">Capacity</th>
                            <th className="pb-4 font-medium">Status</th>
                            <th className="pb-4 font-medium text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="text-sm">
                          <tr className="border-b border-[var(--border)]">
                            <td className="py-4 font-bold text-[var(--text)]">Dharampeth VIP</td>
                            <td className="py-4 text-[var(--text-secondary)]">Rahul S.</td>
                            <td className="py-4 text-[var(--text-secondary)]">50 spots</td>
                            <td className="py-4"><span className="px-2 py-1 bg-yellow-500/10 text-yellow-500 rounded text-xs font-bold">Pending</span></td>
                            <td className="py-4 text-right">
                              <button className="text-green-500 hover:underline mr-3 font-bold">Approve</button>
                              <button className="text-red-500 hover:underline font-bold">Reject</button>
                            </td>
                          </tr>
                          <tr className="border-b border-[var(--border)]">
                            <td className="py-4 font-bold text-[var(--text)]">Sadar Main</td>
                            <td className="py-4 text-[var(--text-secondary)]">Amit K.</td>
                            <td className="py-4 text-[var(--text-secondary)]">120 spots</td>
                            <td className="py-4"><span className="px-2 py-1 bg-green-500/10 text-green-500 rounded text-xs font-bold">Active</span></td>
                            <td className="py-4 text-right">
                              <button className="text-[var(--text-secondary)] hover:text-[var(--text)] font-bold">Edit</button>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                <div className="space-y-8">
                  <div className="premium-card p-8">
                    <h3 className="text-xl font-sans font-bold mb-6 text-[var(--text)]">Inquiries & Messages</h3>
                    <div className="space-y-4">
                      <div className="p-4 rounded-xl bg-[var(--background)] border border-[var(--border)]">
                        <div className="flex justify-between items-start mb-2">
                          <span className="font-bold text-[var(--text)]">Priya M.</span>
                          <span className="text-xs text-[var(--text-tertiary)]">2h ago</span>
                        </div>
                        <p className="text-sm text-[var(--text-secondary)] line-clamp-2">I have a vacant plot in IT Park, how can I list it?</p>
                        <button className="text-[var(--accent)] text-xs font-bold mt-2 hover:underline">Reply</button>
                      </div>
                      <div className="p-4 rounded-xl bg-[var(--background)] border border-[var(--border)]">
                        <div className="flex justify-between items-start mb-2">
                          <span className="font-bold text-[var(--text)]">Local Committee</span>
                          <span className="text-xs text-[var(--text-tertiary)]">1d ago</span>
                        </div>
                        <p className="text-sm text-[var(--text-secondary)] line-clamp-2">We want to integrate our society parking into the network.</p>
                        <button className="text-[var(--accent)] text-xs font-bold mt-2 hover:underline">Reply</button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showListSpaceForm && (
            <ListSpaceModal isOpen={showListSpaceForm} onClose={() => setShowListSpaceForm(false)} />
          )}
        </AnimatePresence>
      </main>
      <footer className="text-center py-6 text-[var(--text-secondary)] border-t border-[var(--border)] bg-[var(--surface)] mt-auto min-h-[4rem] flex items-center justify-center">
        <p className="font-bold uppercase tracking-widest text-[10px]">Currently in Development Phase - Exclusive to Nagpur, MH.</p>
      </footer>
    </div>
  );
}
