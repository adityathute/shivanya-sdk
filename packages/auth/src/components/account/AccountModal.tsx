"use client";

import { useEffect, useState } from "react";
import {
  HomeIcon,
  UserIcon,
  HistoryIcon,
  ShieldCheckIcon,
  LinkIcon,
  SettingsIcon,
  Modal,
  Sidebar,
  SidebarItem,
  Dropdown,
  DropdownTrigger,
  DropdownContent,
  DropdownItem,
} from "shivanya-ui";
import { Profile } from "../profile/Profile";
import { Sessions } from "../sessions/Sessions";
import { Security } from "../security/Security";
import { Connections } from "../connections/Connections";
import { Settings } from "../settings/Settings";
import { AccountOverview } from "./AccountOverview";

export type AccountView =
  | "overview"
  | "profile"
  | "sessions"
  | "security"
  | "connections"
  | "settings";

export interface AccountModalProps {
  open: boolean;
  onClose: () => void;
  initialView?: AccountView;
  onThemeChange?: (theme: string) => void;
  showAppearance?: boolean;
}

export function AccountModal({
  open,
  onClose,
  initialView = "overview",
  onThemeChange,
  showAppearance = true,
}: AccountModalProps) {
  const [view, setView] = useState<AccountView>(initialView);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 701px)");
    const closeOnDesktop = () => { if (desktop.matches) setMenuOpen(false); };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  useEffect(() => {
    if (open) {
      setView(initialView);
    }
    setMenuOpen(false);
  }, [open, initialView]);

  const navigate = (next: AccountView) => {
    setView(next);
    setMenuOpen(false);
  };

  const navigation = [
    { view: "overview", label: "Overview", Icon: HomeIcon },
    { view: "profile", label: "Profile", Icon: UserIcon },
    { view: "sessions", label: "Sessions", Icon: HistoryIcon },
    { view: "security", label: "Security", Icon: ShieldCheckIcon },
    { view: "connections", label: "Connections", Icon: LinkIcon },
    { view: "settings", label: "Settings", Icon: SettingsIcon },
  ] as const;
  const current = navigation.find(item => item.view === view) ?? navigation[0];
  const CurrentIcon = current.Icon;
  const close = () => {
    setMenuOpen(false);
    onClose();
  };

  const content = {
    overview: <AccountOverview onNavigate={navigate} />,
    profile: <Profile />,
    sessions: <Sessions />,
    security: <Security />,
    connections: <Connections />,
    settings: <Settings onThemeChange={onThemeChange} showAppearance={showAppearance} />,
  }[view];

  return (
    <Modal
      open={open}
      onClose={close}
      closeOnEscape={!menuOpen}
      title="Account"
      aria-label="Account"
      headerContent={(
          <div className="shivanya-account-mobile-navigation">
            <Dropdown
              size="sm"
              placement="bottomStart"
              open={menuOpen}
              onOpenChange={setMenuOpen}
              closeOnSelect
              closeOnEscape
              closeOnOutsideClick
            >
              <DropdownTrigger aria-label={`Account section: ${current.label}`}>
                <span className="shivanya-account-current-view">
                  <CurrentIcon size="sm" />
                  {current.label}
                </span>
              </DropdownTrigger>
              <DropdownContent aria-label="Account sections">
                {navigation.map(({ view: target, label, Icon }) => (
                  <DropdownItem
                    key={target}
                    icon={<Icon size="sm" />}
                    active={view === target}
                    aria-current={view === target ? "page" : undefined}
                    onClick={() => navigate(target)}
                  >
                    {label}
                  </DropdownItem>
                ))}
              </DropdownContent>
            </Dropdown>
          </div>
      )}
      size="xl"
      radius="md"
      closeOnOverlayClick
      className="shivanya-account-modal"
    >
      <div className="shivanya-account-layout">
        <aside className="shivanya-account-sidebar">
          <Sidebar variant="default" size="md">
            {navigation.map(({ view: target, label, Icon }) => (
              <SidebarItem
                key={target}
                active={view === target}
                onClick={() => navigate(target)}
                icon={<Icon size="sm" />}
              >
                {label}
              </SidebarItem>
            ))}
          </Sidebar>
        </aside>

        <main className="shivanya-account-content">
          {content}
        </main>
      </div>
    </Modal>
  );
}