import type { ReactNode } from "react";
import { ChevronUp, Info, MessageSquare, X } from "lucide-react";
import type { SidebarTab } from "@/types/dashboard";

interface DashboardSidebarProps {
  isOpen: boolean;
  tab: SidebarTab;
  onOpen: () => void;
  onClose: () => void;
  onTabChange: (tab: SidebarTab) => void;
  detailsPanel: ReactNode;
  assistantPanel: ReactNode;
}

export function DashboardSidebar({
  isOpen,
  tab,
  onOpen,
  onClose,
  onTabChange,
  detailsPanel,
  assistantPanel,
}: DashboardSidebarProps) {
  const tabClass = (active: boolean): string =>
    `flex flex-1 items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold transition-all duration-300 ${
      active
        ? "bg-[#0F5C4E] text-white shadow-md"
        : "bg-[#F7F8FA] text-gray-500 hover:bg-gray-50"
    }`;

  return (
    <>
      <button
        type="button"
        onClick={onOpen}
        className="flex shrink-0 items-center justify-between rounded-full bg-[#0F5C4E] px-6 py-4 text-base font-bold text-white shadow-lg shadow-[#0F5C4E]/20 transition-colors hover:bg-[#0B443A] lg:hidden"
      >
        <span>Szczegóły sali i asystent</span>
        <ChevronUp className="h-5 w-5" />
      </button>

      {isOpen && (
        <button
          type="button"
          aria-label="Zamknij panel"
          onClick={onClose}
          className="fixed inset-0 z-30 bg-gray-900/40 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-x-0 bottom-0 z-40 flex h-[85dvh] flex-col overflow-hidden rounded-t-[2rem] bg-white shadow-[0_-8px_30px_rgb(0,0,0,0.08)] transition-transform duration-300 ${
          isOpen ? "visible translate-y-0" : "invisible translate-y-full"
        } lg:visible lg:static lg:z-auto lg:h-auto lg:w-[420px] lg:shrink-0 lg:translate-y-0 lg:rounded-[2rem] lg:shadow-[0_8px_30px_rgb(0,0,0,0.04)]`}
      >
        <div className="flex items-center justify-between px-6 pt-4 lg:hidden">
          <div className="h-1.5 w-12 rounded-full bg-gray-200"></div>
          <button
            type="button"
            aria-label="Zamknij panel"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F7F8FA] text-gray-400 hover:text-gray-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex gap-2 bg-white p-4">
          <button
            type="button"
            onClick={() => onTabChange("details")}
            className={tabClass(tab === "details")}
          >
            <Info className="h-4 w-4" /> Sala
          </button>
          <button
            type="button"
            onClick={() => onTabChange("ai")}
            className={tabClass(tab === "ai")}
          >
            <MessageSquare className="h-4 w-4" /> Asystent
          </button>
        </div>

        <div
          className={
            tab === "details" ? "flex min-h-0 flex-1 flex-col" : "hidden"
          }
        >
          {detailsPanel}
        </div>
        <div
          className={tab === "ai" ? "flex min-h-0 flex-1 flex-col" : "hidden"}
        >
          {assistantPanel}
        </div>
      </aside>
    </>
  );
}
