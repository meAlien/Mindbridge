import { Brain, Heart, Phone } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function Footer() {
  const { user } = useApp();

  // If user is logged in, the sidebar takes up 64 (16rem) width on large screens.
  // We need the footer to align with the main content area.
  const marginClass = user ? 'lg:ml-64' : '';

  return (
    <footer className={`py-8 px-4 border-t border-gray-200 dark:border-gray-800 bg-white/50 dark:bg-gray-900/50 backdrop-blur-lg ${marginClass} transition-all duration-300 z-20 relative`}>
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center space-x-2 opacity-80">
          <Brain className="w-6 h-6 text-primary-light dark:text-primary-dark" />
          <span className="font-semibold text-gray-600 dark:text-gray-400">MindBridge © {new Date().getFullYear()}</span>
        </div>
        
        <div className="flex items-center space-x-6 text-sm text-gray-500 dark:text-gray-400">
          <span className="hidden sm:inline">Built with <Heart className="w-4 h-4 inline text-red-500 mx-1" /> for Students</span>
          <span className="hidden sm:inline">|</span>
          <a href="tel:18005990019" className="flex items-center text-red-500 hover:text-red-600 font-medium transition-colors">
            <Phone className="w-4 h-4 mr-1" /> Crisis: 1800-599-0019
          </a>
        </div>
      </div>
    </footer>
  );
}
