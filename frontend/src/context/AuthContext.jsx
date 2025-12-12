import React, { createContext, useState, useContext, useEffect } from 'react';
import { authAPI } from '../utils/api';
import { toast } from 'react-toastify';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isLocked, setIsLocked] = useState(false);

  useEffect(() => {
    // Check if user is already logged in
    const token = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    
    if (token && savedUser) {
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    try {
      const response = await authAPI.login({ email, password });
      const { user, token } = response.data;
      
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      setUser(user);
      setIsLocked(false);
      
      toast.success('Login successful!');
      return user;
    } catch (error) {
      const message = error.response?.data?.message || 'Login failed';
      toast.error(message);
      throw error;
    }
  };

  const register = async (userData) => {
    try {
      const response = await authAPI.register(userData);
      const { user, token } = response.data;
      
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      setUser(user);
      
      toast.success('Registration successful!');
      return user;
    } catch (error) {
      const message = error.response?.data?.message || 'Registration failed';
      toast.error(message);
      throw error;
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setIsLocked(false);
    toast.info('Logged out successfully');
  };

  const lockProfile = async () => {
    try {
      await authAPI.manageProfileLock({ action: 'lock' });
      setIsLocked(true);
      toast.success('Profile locked');
    } catch (error) {
      toast.error('Failed to lock profile');
      throw error;
    }
  };

  const unlockProfile = async () => {
    try {
      await authAPI.manageProfileLock({ action: 'unlock' });
      setIsLocked(false);
      toast.success('Profile unlocked');
      return true;
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to unlock profile';
      toast.error(message);
      return false;
    }
  };

  const setProfileLockSettings = async (pin, lockDuration) => {
    try {
      await authAPI.manageProfileLock({ 
        action: 'set', 
        pin, 
        lockDuration 
      });
      toast.success('Lock settings updated');
    } catch (error) {
      toast.error('Failed to update lock settings');
      throw error;
    }
  };

  const value = {
    user,
    loading,
    isLocked,
    login,
    register,
    logout,
    lockProfile,
    unlockProfile,
    setProfileLockSettings,
    isAuthenticated: !!user,
    isPatient: user?.role === 'patient',
    isDoctor: user?.role === 'doctor'
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthContext;