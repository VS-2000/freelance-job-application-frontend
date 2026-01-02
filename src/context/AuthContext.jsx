import { createContext, useContext, useState, useEffect } from "react";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("userInfo");
    if (!saved) return null;
    const parsed = JSON.parse(saved);
    // If it's the old nested format { success, message, data: {...} }
    return parsed.data && parsed.success ? parsed.data : parsed;
  });

  useEffect(() => {
    if (user) {
      // Ensure we only store the clean user object, not the wrapper
      const dataToStore = user.data && user.success ? user.data : user;
      localStorage.setItem("userInfo", JSON.stringify(dataToStore));
    } else {
      localStorage.removeItem("userInfo");
    }
  }, [user]);

  const logout = () => {
    setUser(null);
    localStorage.removeItem("userInfo");
  };

  return (
    <AuthContext.Provider value={{ user, setUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
