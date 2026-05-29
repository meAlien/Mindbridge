import { createContext, useContext, useState, useEffect } from 'react';

const AppContext = createContext();

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
};

export const AppProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState('light');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedUser = localStorage.getItem('mindbridge_user');
    const savedTheme = localStorage.getItem('mindbridge_theme') || 'light';
    
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
    
    setTheme(savedTheme);
    if (savedTheme === 'dark') {
      document.body.classList.add('dark');
    } else {
      document.body.classList.remove('dark');
    }
    
    setLoading(false);
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('mindbridge_theme', newTheme);
    
    if (newTheme === 'dark') {
      document.body.classList.add('dark');
    } else {
      document.body.classList.remove('dark');
    }
  };

  const login = (userData) => {
    setUser(userData);
    localStorage.setItem('mindbridge_user', JSON.stringify(userData));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('mindbridge_user');
  };

  const updateUser = (userData) => {
    setUser(userData);
    localStorage.setItem('mindbridge_user', JSON.stringify(userData));
  };

  const value = {
    user,
    theme,
    loading,
    toggleTheme,
    login,
    logout,
    updateUser,
    isStudent: user?.role === 'student',
    isCounsellor: user?.role === 'counsellor',
    isAdmin: user?.role === 'admin'
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
};