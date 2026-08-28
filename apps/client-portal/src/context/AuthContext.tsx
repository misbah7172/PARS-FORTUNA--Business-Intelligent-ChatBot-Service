import React, { createContext, useContext, useEffect, useState } from "react";
import {
  auth,
  googleProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  type FirebaseUser,
} from "@/lib/firebase";
import { updateProfile } from "firebase/auth";
import type { BusinessClient } from "@/types";
import { listTenants } from "@/lib/api";

export type UserRole = "owner" | "admin" | "developer" | "viewer";

interface AuthContextType {
  user: FirebaseUser | null;
  role: UserRole;
  userTenant: BusinessClient | null;
  loading: boolean;
  signInWithEmail: (email: string, pass: string) => Promise<void>;
  signUpWithEmail: (email: string, pass: string, displayName?: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  setUserTenant: (tenant: BusinessClient | null) => void;
  refreshUserTenant: () => Promise<BusinessClient | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [role, setRole] = useState<UserRole>("owner");
  const [userTenant, setUserTenantState] = useState<BusinessClient | null>(null);
  const [loading, setLoading] = useState(true);

  // Match tenant for this user
  const findMatchingTenant = async (currentUser: FirebaseUser | null): Promise<BusinessClient | null> => {
    if (!currentUser?.email) return null;
    try {
      const allTenants = await listTenants();
      // Match by contact email or saved mapping
      const savedTenantId = localStorage.getItem(`pf_tenant_${currentUser.uid}`);
      if (savedTenantId) {
        const found = allTenants.find((t) => t.id === savedTenantId);
        if (found) return found;
      }

      const matched = allTenants.find(
        (t) => t.contactEmail?.toLowerCase() === currentUser.email?.toLowerCase()
      );
      if (matched) {
        localStorage.setItem(`pf_tenant_${currentUser.uid}`, matched.id);
        return matched;
      }
      return null;
    } catch (err) {
      console.error("Failed to find matching tenant:", err);
      return null;
    }
  };

  const refreshUserTenant = async (): Promise<BusinessClient | null> => {
    if (!user) return null;
    const t = await findMatchingTenant(user);
    setUserTenantState(t);
    return t;
  };

  const setUserTenant = (tenant: BusinessClient | null) => {
    setUserTenantState(tenant);
    if (user && tenant) {
      localStorage.setItem(`pf_tenant_${user.uid}`, tenant.id);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const matched = await findMatchingTenant(currentUser);
        setUserTenantState(matched);
        setRole("owner");
      } else {
        setUserTenantState(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signInWithEmail = async (email: string, pass: string) => {
    const res = await signInWithEmailAndPassword(auth, email, pass);
    setUser(res.user);
    const matched = await findMatchingTenant(res.user);
    setUserTenantState(matched);
  };

  const signUpWithEmail = async (email: string, pass: string, displayName?: string) => {
    const res = await createUserWithEmailAndPassword(auth, email, pass);
    if (displayName && res.user) {
      await updateProfile(res.user, { displayName });
    }
    setUser(res.user);
  };

  const signInWithGoogle = async () => {
    const res = await signInWithPopup(auth, googleProvider);
    setUser(res.user);
    const matched = await findMatchingTenant(res.user);
    setUserTenantState(matched);
  };

  const logout = async () => {
    await signOut(auth);
    setUser(null);
    setUserTenantState(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        userTenant,
        loading,
        signInWithEmail,
        signUpWithEmail,
        signInWithGoogle,
        logout,
        setUserTenant,
        refreshUserTenant,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
