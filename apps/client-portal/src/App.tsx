import React, { useState, useEffect } from "react";
import type { BusinessClient, KnowledgeBase, Chatbot, PortalTab } from "@/types";
import { listTenants, listKnowledgeBases, listChatbots, listSupportThreads } from "@/lib/api";
import { LandingPage } from "@/components/home/LandingPage";
import { PortalHeader } from "@/components/layout/PortalHeader";
import { PortalSidebar } from "@/components/layout/PortalSidebar";
import { OverviewView } from "@/components/dashboard/OverviewView";
import { KnowledgeView } from "@/components/knowledge/KnowledgeView";
import { ChatbotConfigView } from "@/components/chatbot/ChatbotConfigView";
import { CredentialsView } from "@/components/credentials/CredentialsView";
import { BillingView } from "@/components/billing/BillingView";
import { SupportView } from "@/components/support/SupportView";
import { OnboardingModal } from "@/components/onboarding/OnboardingModal";
import { Loader2, Plus, Cpu } from "lucide-react";

export function App() {
  const [tenants, setTenants] = useState<BusinessClient[]>([]);
  const [activeTenant, setActiveTenant] = useState<BusinessClient | null>(null);
  const [activeTab, setActiveTab] = useState<PortalTab>("home");

  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBase[]>([]);
  const [chatbots, setChatbots] = useState<Chatbot[]>([]);
  const [openSupportCount, setOpenSupportCount] = useState(0);

  const [loading, setLoading] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);

  // 1. Initial Load: Fetch Tenants
  const loadTenants = async () => {
    try {
      setLoading(true);
      const data = await listTenants();
      setTenants(data);
      if (data.length > 0 && !activeTenant) {
        setActiveTenant(data[0]);
      }
    } catch (err) {
      console.error("Failed to load business clients:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTenants();
  }, []);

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

  if (loading && tenants.length === 0) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-[#09090b] text-zinc-400 gap-3">
        <div className="w-12 h-12 rounded-xl bg-blue-600/10 border border-blue-500/30 text-blue-400 flex items-center justify-center text-xl font-bold">
          <Cpu size={24} />
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-zinc-300">
          <Loader2 size={15} className="animate-spin text-blue-400" />
          <span>Connecting to PARS FORTUNA Cloud Gateway...</span>
        </div>
      </div>
    );
  }

  // If user is on the Homepage ("home")
  if (activeTab === "home") {
    return (
      <>
        <LandingPage
          activeTenant={activeTenant}
          onLaunchConsole={() => setActiveTab("overview")}
          onOpenOnboarding={() => setShowOnboarding(true)}
        />

        <OnboardingModal
          isOpen={showOnboarding}
          onClose={() => setShowOnboarding(false)}
          onClientCreated={(newClient) => {
            setTenants((prev) => [...prev, newClient]);
            setActiveTenant(newClient);
            setShowOnboarding(false);
            setActiveTab("overview");
          }}
        />
      </>
    );
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-[#09090b] text-[#fafafa]">
      {/* Top Header */}
      <PortalHeader
        activeTenant={activeTenant}
        tenants={tenants}
        onSelectTenant={(tenant) => setActiveTenant(tenant)}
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

      {/* Onboarding Modal */}
      <OnboardingModal
        isOpen={showOnboarding}
        onClose={() => setShowOnboarding(false)}
        onClientCreated={(newClient) => {
          setTenants((prev) => [...prev, newClient]);
          setActiveTenant(newClient);
          setShowOnboarding(false);
          refreshTenantResources();
        }}
      />
    </div>
  );
}

export default App;
