import React, { useState, useEffect } from "react";
import type { BusinessClient, KnowledgeBase, Chatbot, PortalTab } from "@/types";
import { listTenants, listKnowledgeBases, listChatbots, listSupportThreads } from "@/lib/api";
import { PortalHeader } from "@/components/layout/PortalHeader";
import { PortalSidebar } from "@/components/layout/PortalSidebar";
import { OverviewView } from "@/components/dashboard/OverviewView";
import { KnowledgeView } from "@/components/knowledge/KnowledgeView";
import { ChatbotConfigView } from "@/components/chatbot/ChatbotConfigView";
import { CredentialsView } from "@/components/credentials/CredentialsView";
import { BillingView } from "@/components/billing/BillingView";
import { SupportView } from "@/components/support/SupportView";
import { OnboardingModal } from "@/components/onboarding/OnboardingModal";
import { Loader2, Plus, Sparkles } from "lucide-react";

export function App() {
  const [tenants, setTenants] = useState<BusinessClient[]>([]);
  const [activeTenant, setActiveTenant] = useState<BusinessClient | null>(null);
  const [activeTab, setActiveTab] = useState<PortalTab>("overview");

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
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-[#0b0f17] text-slate-400 gap-3">
        <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center text-2xl font-bold animate-pulse-slow">
          ⚡
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
          <Loader2 size={15} className="animate-spin text-emerald-400" />
          <span>Connecting to PARS FORTUNA Cloud Console...</span>
        </div>
      </div>
    );
  }

  // If no tenants exist, show welcoming empty state prompting onboarding
  if (!activeTenant && tenants.length === 0) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-[#0b0f17] p-6 text-center">
        <div className="max-w-md w-full p-8 rounded-3xl border border-emerald-500/20 bg-slate-900 shadow-2xl space-y-6">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center text-3xl font-bold mx-auto">
            ⚡
          </div>
          <div className="space-y-1.5">
            <h2 className="text-xl font-extrabold text-white">Welcome to PARS FORTUNA</h2>
            <p className="text-xs text-slate-400">
              No business client workspaces found. Provision your first client instance to access the agent studio, upload knowledge bases, and receive API credentials.
            </p>
          </div>
          <button
            onClick={() => setShowOnboarding(true)}
            className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-all shadow-lg cursor-pointer flex items-center justify-center gap-2"
          >
            <Plus size={16} />
            <span>Onboard Business Client</span>
          </button>
        </div>

        <OnboardingModal
          isOpen={showOnboarding}
          onClose={() => setShowOnboarding(false)}
          onClientCreated={(newClient) => {
            setTenants([newClient]);
            setActiveTenant(newClient);
            setShowOnboarding(false);
          }}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-[#0b0f17] text-slate-100 selection:bg-emerald-500/20 selection:text-emerald-300">
      {/* Top Header */}
      <PortalHeader
        activeTenant={activeTenant}
        tenants={tenants}
        onSelectTenant={(tenant) => setActiveTenant(tenant)}
        onOpenOnboarding={() => setShowOnboarding(true)}
        onOpenBilling={() => setActiveTab("billing")}
        onToggleSupport={() => setActiveTab("support")}
        supportOpenCount={openSupportCount}
      />

      {/* Body: Sidebar + Main Content View */}
      <div className="flex flex-1 overflow-hidden">
        <PortalSidebar
          activeTab={activeTab}
          onSelectTab={(tab) => setActiveTab(tab)}
        />

        <main className="flex-1 overflow-y-auto bg-gradient-to-b from-[#0c121e] to-[#070a10]">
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
