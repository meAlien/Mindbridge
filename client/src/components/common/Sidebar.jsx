import { Link, useLocation } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import {
  LayoutDashboard,
  Smile,
  ClipboardList,
  BookOpen,
  MessageCircle,
  Calendar,
  FileText,
  Users,
  Settings,
  Heart,
  Activity,
  BookMarked,
  Lightbulb,
  AlertTriangle,
  UserCheck,
  Shield,
  Megaphone,
  Home,
  X,
  Menu,
  Moon,
  CheckCircle,
  Eye,
  Clock,
  Download,
} from "lucide-react";
import { useState } from "react";

export default function Sidebar() {
  const { user, isStudent, isCounsellor, isAdmin } = useApp();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!user) return null;

  const studentLinks = [
    { path: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
    { path: "/mood", icon: Smile, label: "Mood Tracker" },
    { path: "/checkin", icon: CheckCircle, label: "Daily Check-In" },
    { path: "/quiz", icon: ClipboardList, label: "Quizzes" },
    { path: "/chat", icon: MessageCircle, label: "MindBot" },
    { path: "/journal", icon: BookOpen, label: "Journal" },
    { path: "/appointments", icon: Calendar, label: "Appointments" },
    { path: "/messages", icon: MessageCircle, label: "Counsellor Chat" },
    { path: "/resources", icon: FileText, label: "Resources" },
    { path: "/forum", icon: Users, label: "Forum" },
    { path: "/wellness", icon: Heart, label: "Wellness" },
    { path: "/progress", icon: Activity, label: "Progress" },
    { path: "/export", icon: Download, label: "Export Data" },
    { path: "/profile", icon: Settings, label: "Profile" },
  ];

  const studentBottomNav = [
    { path: "/dashboard", icon: Home, label: "Home" },
    { path: "/mood", icon: Smile, label: "Mood" },
    { path: "/chat", icon: MessageCircle, label: "Chat" },
    { path: "/profile", icon: Settings, label: "Profile" },
  ];

  const counsellorLinks = [
    { path: "/counsellor", icon: LayoutDashboard, label: "Dashboard" },
    { path: "/counsellor/students", icon: Eye, label: "Student History" },
    { path: "/appointments", icon: Calendar, label: "Appointments" },
    { path: "/counsellor/availability", icon: Clock, label: "Availability" },
    { path: "/messages", icon: MessageCircle, label: "Messages" },
    { path: "/resources", icon: FileText, label: "Resources" },
    { path: "/forum", icon: Users, label: "Forum" },
    { path: "/profile", icon: Settings, label: "Profile" },
  ];

  const adminLinks = [
    { path: "/admin", icon: LayoutDashboard, label: "Dashboard" },
    { path: "/admin/users", icon: Users, label: "Users" },
    { path: "/admin/alerts", icon: AlertTriangle, label: "At-Risk" },
    { path: "/admin/resources", icon: FileText, label: "Resources" },
    { path: "/admin/moderation", icon: Shield, label: "Moderation" },
    { path: "/admin/announcements", icon: Megaphone, label: "Announcements" },
    { path: "/settings", icon: Settings, label: "Settings" },
  ];

  const links = isStudent
    ? studentLinks
    : isCounsellor
      ? counsellorLinks
      : adminLinks;
  const bottomNav = isStudent ? studentBottomNav : [];

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="w-64 bg-card-light dark:bg-card-dark shadow-lg h-[calc(100vh-4rem)] overflow-y-auto p-4 transition-colors duration-300 hidden lg:block fixed left-0 top-16 z-30 scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-600">
        <nav className="space-y-1">
          {links.map((link) => {
            const Icon = link.icon;
            const isActive = location.pathname === link.path;

            return (
              <Link
                key={link.path}
                to={link.path}
                className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                  isActive
                    ? "bg-primary-light dark:bg-primary-dark text-white shadow-md"
                    : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{link.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-8 p-4 bg-gradient-to-br from-primary-light/10 to-accent/10 dark:from-primary-dark/10 dark:to-accent/10 rounded-xl">
          <Lightbulb className="w-6 h-6 text-primary-light dark:text-primary-dark mb-2" />
          <p className="text-sm text-gray-600 dark:text-gray-300">
            Remember: It's okay to not be okay. Taking care of your mental
            health is just as important as your physical health.
          </p>
        </div>
      </aside>

      {/* Mobile Bottom Navigation */}
      {isStudent && (
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-card-light dark:bg-card-dark border-t border-gray-200 dark:border-gray-700 shadow-lg">
          <div className="flex justify-around items-center h-16">
            {studentBottomNav.map((link) => {
              const Icon = link.icon;
              const isActive = location.pathname === link.path;

              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`flex flex-col items-center justify-center flex-1 py-2 transition-colors ${
                    isActive
                      ? "text-primary-light dark:text-primary-dark"
                      : "text-gray-500 dark:text-gray-400"
                  }`}
                >
                  <Icon className="w-5 h-5 mb-1" />
                  <span className="text-xs">{link.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}

      {/* Mobile Menu Button - shown on small screens to access full menu */}
      <button
        onClick={() => setMobileOpen(true)}
        className="flex lg:hidden fixed bottom-24 right-6 z-50 p-3 bg-primary-light dark:bg-primary-dark text-white rounded-full shadow-lg hover:opacity-90 transition-opacity"
        title="Open Menu"
      >
        <Menu className="w-6 h-6" />
      </button>

      {/* Mobile Full Menu Overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute left-0 top-0 bottom-0 w-72 bg-card-light dark:bg-card-dark shadow-2xl">
            <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
              <span className="text-xl font-bold text-gray-800 dark:text-white">
                Menu
              </span>
              <button
                onClick={() => setMobileOpen(false)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <nav className="p-4 space-y-1 overflow-y-auto max-h-[calc(100vh-80px)]">
              {links.map((link) => {
                const Icon = link.icon;
                const isActive = location.pathname === link.path;

                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-all ${
                      isActive
                        ? "bg-primary-light dark:bg-primary-dark text-white"
                        : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="font-medium">{link.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
