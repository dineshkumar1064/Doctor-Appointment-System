import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api, { apiErrorMessage } from '../api/axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [doctorProfile, setDoctorProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const hydrateFromStorage = useCallback(async () => {
    const token = localStorage.getItem('mb_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      setDoctorProfile(data.doctorProfile || null);
    } catch {
      localStorage.removeItem('mb_token');
      localStorage.removeItem('mb_user');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    hydrateFromStorage();
  }, [hydrateFromStorage]);

  const applySession = ({ user, doctorProfile, token }) => {
    localStorage.setItem('mb_token', token);
    localStorage.setItem('mb_user', JSON.stringify(user));
    setUser(user);
    setDoctorProfile(doctorProfile || null);
  };

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    applySession(data);
    return data.user;
  };

  const registerPatient = async (payload) => {
    const { data } = await api.post('/auth/register/patient', payload);
    applySession(data);
    return data.user;
  };

  const registerDoctor = async (formData) => {
    const { data } = await api.post('/auth/register/doctor', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    applySession(data);
    return data.user;
  };

  const refreshMe = async () => {
    const { data } = await api.get('/auth/me');
    setUser(data.user);
    setDoctorProfile(data.doctorProfile || null);
  };

  const logout = () => {
    localStorage.removeItem('mb_token');
    localStorage.removeItem('mb_user');
    setUser(null);
    setDoctorProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, doctorProfile, loading, login, registerPatient, registerDoctor, logout, refreshMe, apiErrorMessage }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};
