import React, { useState, useEffect } from "react";
import type { BusinessClient, KnowledgeBase, Chatbot, PortalTab } from "@/types";
import { listTenants, listKnowledgeBases, listChatbots, listSupportThreads } from "@/lib/api";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { LandingPage } from "@/components/home/LandingPage";
import { AuthModal } from "@/components/auth/AuthModal";
import { BusinessSetupModal } from "@/components/auth/BusinessSetupModal";
import { PortalHeader } from "@/components/layout/PortalHeader";
import { PortalSidebar } from "@/components/layout/PortalSidebar";
import { OverviewView } from "@/components/dashboard/OverviewView";
import { KnowledgeView } from "@/components/knowledge/KnowledgeView";
import { ChatbotConfigView } from "@/components/chatbot/ChatbotConfigView";
import { CredentialsView } from "@/components/credentials/CredentialsView";
import { BillingView } from "@/components/billing/BillingView";
import { SupportView } from "@/components/support/SupportView";
import { OnboardingModal } from "@/components/onboarding/OnboardingModal";
import { Loader2, Cpu } from "lucide-react";

function PortalContent() {
  const { user, userTenant, loading: authLoading, setUserTenant } = useAuth();

  const [tenants, setTenants] = useState<BusinessClient[]>([]);
  const [activeTenant, setActiveTenant] = useState<BusinessClient | null>(null);
  const [activeTab, setActiveTab] = useState<PortalTab>("home");

  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBase[]>([]);
  const [chatbots, setChatbots] = useState<Chatbot[]>([]);
  const [openSupportCount, setOpenSupportCount] = useState(0);

  const [loading, setLoading] = useState(true);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [showOnboarding, setShowOnboarding] = useState(false);

  // 1. Initial Load: Fetch Tenants for Authenticated User Only
  const loadTenants = async () => {
    if (!user?.email) {
      setTenants([]);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const data = await listTenants(user.email);
      setTenants(data);
      if (data.length > 0) {
        if (userTenant && data.some((t) => t.id === userTenant.id)) {
          setActiveTenant(userTenant);
        } else if (!activeTenant || !data.some((t) => t.id === activeTenant.id)) {
          setActiveTenant(data[0]);
        }
      } else {
        setActiveTenant(null);
      }
    } catch (err) {
      console.error("Failed to load business clients:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTenants();
  }, [user?.email]);

  useEffect(() => {
    if (userTenant) {
      setActiveTenant(userTenant);
    }
  }, [userTenant]);

  // 2. Fetch Active Tenant Resources (KBs, Chatbots, Support Threads)
  const refreshTenantResources = async () => {
    if (!activeTenant) return;
    try {
      const [kbs, bots, threads] = await Promise.all([
        listKnowledgeBases(activeTenant.id),
        listChatbots(activeTenant.id),
        listSupportThreads(activeTenant.id),
      ]);
      setKnowledgeBases(kbs);
      setChatbots(bots);
      setOpenSupportCount(threads.filter((t) => t.status === "open").length);
    } catch (err) {
      console.error("Failed to load tenant resources:", err);
    }
  };

  useEffect(() => {
    refreshTenantResources();
  }, [activeTenant?.id]);

  // Handle Launch Console Click
  const handleLaunchConsole = () => {
    if (!user) {
      setAuthMode("signin");
      setShowAuthModal(true);
      return;
    }

    // If logged in but no tenant assigned, user will be prompted by BusinessSetupModal
    setActiveTab("overview");
  };

  if (authLoading || (loading && tenants.length === 0)) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-[#09090b] text-zinc-400 gap-3">
        <div className="w-12 h-12 rounded-xl bg-blue-600/10 border border-blue-500/30 text-blue-400 flex items-center justify-center text-xl font-bold">
          <Cpu size={24} />
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-zinc-300">
          <Loader2 size={15} className="animate-spin text-blue-400" />
          <span>Authenticating with PARS FORTUNA Enterprise Cloud...</span>
        </div>
      </div>
    );
  }

  // If user is on Homepage
  if (activeTab === "home") {
    return (
      <>
        <LandingPage
          activeTenant={activeTenant}
          onLaunchConsole={handleLaunchConsole}
          onOpenAuth={(mode = "signup") => {
            setAuthMode(mode);
            setShowAuthModal(true);
          }}
        />

        {/* Auth Modal */}
        <AuthModal
          isOpen={showAuthModal}
          initialMode={authMode}
          onClose={() => setShowAuthModal(false)}
          onAuthSuccess={() => {
            setShowAuthModal(false);
            setActiveTab("overview");
          }}
        />

        {/* First-time Business Setup Modal for logged in users without a tenant */}
        {user && !userTenant && (
          <BusinessSetupModal
            isOpen={true}
            onSetupComplete={(newClient) => {
              setTenants((prev) => [...prev, newClient]);
              setActiveTenant(newClient);
              setActiveTab("overview");
            }}
          />
        )}
      </>
    );
  }

  // If user is accessing Console but not logged in:
  if (!user) {
    return (
      <>
        <LandingPage
          activeTenant={activeTenant}
          onLaunchConsole={handleLaunchConsole}
          onOpenAuth={(mode = "signin") => {
            setAuthMode(mode);
            setShowAuthModal(true);
          }}
        />
        <AuthModal
          isOpen={true}
          initialMode="signin"
          onClose={() => setActiveTab("home")}
          onAuthSuccess={() => setActiveTab("overview")}
        />
      </>
    );
  }

  // If user is logged in, but has NO business configured yet:
  if (user && !activeTenant) {
    return (
      <div className="h-screen w-screen bg-[#09090b] flex items-center justify-center">
        <BusinessSetupModal
          isOpen={true}
          onSetupComplete={(newClient) => {
            setTenants((prev) => [...prev, newClient]);
            setActiveTenant(newClient);
            setActiveTab("overview");
          }}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-[#09090b] text-[#fafafa]">
      {/* Top Header */}
      <PortalHeader
        activeTenant={activeTenant}
        tenants={tenants}
        onSelectTenant={(tenant) => {
          setActiveTenant(tenant);
          setUserTenant(tenant);
        }}
        onOpenOnboarding={() => setShowOnboarding(true)}
        onOpenBilling={() => setActiveTab("billing")}
        onToggleSupport={() => setActiveTab("support")}
        onGoHome={() => setActiveTab("home")}
        supportOpenCount={openSupportCount}
      />

      {/* Body: Sidebar + Main Content View */}
      <div className="flex flex-1 overflow-hidden">
        <PortalSidebar
          activeTab={activeTab}
          onSelectTab={(tab) => setActiveTab(tab)}
        />

        <main className="flex-1 overflow-y-auto bg-[#09090b]">
          {activeTenant && activeTab === "overview" && (
            <OverviewView
              activeTenant={activeTenant}
              chatbots={chatbots}
              knowledgeBases={knowledgeBases}
              onNavigate={(tab) => setActiveTab(tab)}
            />
          )}

          {activeTenant && activeTab === "knowledge" && (
            <KnowledgeView
              activeTenant={activeTenant}
              knowledgeBases={knowledgeBases}
              onRefreshKBs={refreshTenantResources}
            />
          )}

          {activeTenant && activeTab === "chatbot" && (
            <ChatbotConfigView
              activeTenant={activeTenant}
              chatbots={chatbots}
              knowledgeBases={knowledgeBases}
              onRefreshBots={refreshTenantResources}
            />
          )}

          {activeTenant && activeTab === "credentials" && (
            <CredentialsView
              activeTenant={activeTenant}
              chatbots={chatbots}
            />
          )}

          {activeTenant && activeTab === "billing" && (
            <BillingView
              activeTenant={activeTenant}
              onRefreshTenant={loadTenants}
            />
          )}

          {activeTenant && activeTab === "support" && (
            <SupportView activeTenant={activeTenant} />
          )}
        </main>
      </div>

      {/* Onboarding Modal for Creating Additional Businesses */}
      <OnboardingModal
        isOpen={showOnboarding}
        onClose={() => setShowOnboarding(false)}
        onClientCreated={(newClient) => {
          setTenants((prev) => [...prev, newClient]);
          setActiveTenant(newClient);
          setUserTenant(newClient);
          setShowOnboarding(false);
          refreshTenantResources();
        }}
      />
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <PortalContent />
    </AuthProvider>
  );
}

export default App;
