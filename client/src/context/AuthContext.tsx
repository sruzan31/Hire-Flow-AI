import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from '../services/api';
import { User, Workspace } from '../types';

export interface MembershipInfo {
  membershipId: string;
  role: 'owner' | 'admin' | 'recruiter' | 'viewer';
  workspace: Workspace;
}

interface AuthContextType {
  user: User | null;
  workspace: Workspace | null;
  memberships: MembershipInfo[];
  loading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  loginWithDemo: () => Promise<void>;
  register: (data: {
    name: string;
    email: string;
    password: string;
    role: 'recruiter' | 'applicant';
    companyName?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  switchWorkspace: (workspaceId: string) => Promise<void>;
  refreshSession: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [memberships, setMemberships] = useState<MembershipInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshSession = useCallback(async () => {
    try {
      const res = await api.get('/auth/me');
      if (res.data.success) {
        setUser(res.data.data.user);
        setWorkspace(res.data.data.workspace);
        setMemberships(res.data.data.memberships || []);
      }
    } catch {
      setUser(null);
      setWorkspace(null);
      setMemberships([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const login = async (email: string, password: string) => {
    setError(null);
    try {
      const res = await api.post('/auth/login', { email, password });
      if (res.data.success) {
        setUser(res.data.data.user);
        setWorkspace(res.data.data.workspace);
        // Refresh full memberships list
        await refreshSession();
      }
    } catch (err) {
      const message = (err as Error).message;
      setError(message);
      throw err;
    }
  };

  const loginWithDemo = async () => {
    setError(null);
    try {
      const res = await api.post('/auth/demo-login');
      if (res.data.success) {
        setUser(res.data.data.user);
        setWorkspace(res.data.data.workspace);
        await refreshSession();
      }
    } catch (err) {
      const message = (err as Error).message;
      setError(message);
      throw err;
    }
  };

  const register = async (data: {
    name: string;
    email: string;
    password: string;
    role: 'recruiter' | 'applicant';
    companyName?: string;
  }) => {
    setError(null);
    try {
      const res = await api.post('/auth/register', data);
      if (res.data.success) {
        setUser(res.data.data.user);
        setWorkspace(res.data.data.workspace);
        await refreshSession();
      }
    } catch (err) {
      const message = (err as Error).message;
      setError(message);
      throw err;
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (err) {
      console.warn('Logout error', err);
    } finally {
      setUser(null);
      setWorkspace(null);
      setMemberships([]);
    }
  };

  const switchWorkspace = async (workspaceId: string) => {
    try {
      const res = await api.post(`/workspaces/switch/${workspaceId}`);
      if (res.data.success) {
        setWorkspace(res.data.data.workspace);
        await refreshSession();
      }
    } catch (err) {
      setError((err as Error).message);
      throw err;
    }
  };

  const clearError = () => setError(null);

  return (
    <AuthContext.Provider
      value={{
        user,
        workspace,
        memberships,
        loading,
        error,
        login,
        loginWithDemo,
        register,
        logout,
        switchWorkspace,
        refreshSession,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
