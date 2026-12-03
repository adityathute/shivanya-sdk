
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  MonitorIcon,
  SettingsIcon,
  UserCheckIcon,
  LogoutIcon,
  LoginIcon,
  UserIcon,
  UserPlusIcon,
  Avatar,
} from "shivanya-ui";
import { capitalizeWords } from "shivanya-core";
import { useAuth } from "../../hooks/useAuth";

export type UserDropdownView =
  | "profile"
  | "sessions"
  | "settings";

export interface UserDropdownProps {
  onNavigate?: (view: UserDropdownView) => void;
  onLogin?: () => void;
  onRegister?: () => void;
}

export function UserDropdown({
  onNavigate,
  onLogin,
  onRegister,
}: UserDropdownProps) {
  const { user, loading, isAuthenticated, logout } = useAuth();

  const [open, setOpen] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const closeMenu = useCallback(() => {
    if (menuRef.current?.contains(document.activeElement)) {
      triggerRef.current?.focus();
    }

    setOpen(false);
  }, []);

  useEffect(() => {
    if (!open) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        closeMenu();
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (
        event.key === "Escape" &&
        dropdownRef.current?.contains(document.activeElement)
      ) {
        event.preventDefault();
        triggerRef.current?.focus();
        closeMenu();
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, closeMenu]);

  if (loading) {
    return null;
  }

  const firstName = capitalizeWords(user?.first_name ?? "");
  const lastName = capitalizeWords(user?.last_name ?? "");

  const fullName =
    `${firstName} ${lastName}`.trim() ||
    capitalizeWords(user?.username ?? "") ||
    user?.email?.trim() ||
    "User";

  const navigate = (view: UserDropdownView) => {
    closeMenu();
    onNavigate?.(view);
  };

  const handleLogin = () => {
    closeMenu();
    onLogin?.();
  };

  const handleRegister = () => {
    closeMenu();
    onRegister?.();
  };

  const handleLogout = async () => {
    closeMenu();
    await logout();
  };

  const handleToggle = () => {
    if (open) {
      closeMenu();
    } else {
      setOpen(true);
    }
  };

  return (
    <div
      ref={dropdownRef}
      className="shivanya-user-dropdown"
      onBlur={(event) => {
        if (
          open &&
          !event.currentTarget.contains(event.relatedTarget as Node | null)
        ) {
          setOpen(false);
        }
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        className={`shivanya-user-dropdown-trigger ${
          open ? "shivanya-user-dropdown-trigger-open" : ""
        }`}
        onClick={handleToggle}
        aria-expanded={open}
        aria-label={open ? "Close account menu" : "Open account menu"}
      >
        {isAuthenticated ? (
          <Avatar
            src={user?.avatar ?? undefined}
            name={fullName}
            size="sm"
          />
        ) : (
          <span className="shivanya-user-dropdown-trigger-guest">
            <UserIcon size="sm" />
          </span>
        )}
      </button>

      <div
        ref={menuRef}
        className={`shivanya-user-dropdown-menu ${
          open ? "shivanya-user-dropdown-menu-open" : ""
        }`}
        inert={!open}
        aria-hidden={!open}
      >
        <span
          className="shivanya-user-dropdown-arrow"
          aria-hidden="true"
        />

        {isAuthenticated ? (
          <>
            <button
              type="button"
              className="shivanya-user-dropdown-profile"
              onClick={() => navigate("profile")}
            >
              <Avatar
                src={user?.avatar ?? undefined}
                name={fullName}
                size="md"
              />

              <span className="shivanya-user-dropdown-profile-info">
                <span className="shivanya-user-dropdown-profile-name">
                  {fullName}
                </span>

                {user?.email && (
                  <span className="shivanya-user-dropdown-profile-email">
                    {user.email}
                  </span>
                )}
              </span>
            </button>

            <div className="shivanya-user-dropdown-divider" />

            <button
              type="button"
              className="shivanya-user-dropdown-item"
              onClick={() => navigate("profile")}
            >
              <span className="shivanya-user-dropdown-item-icon profile">
                <UserCheckIcon size="sm" />
              </span>

              <span>Profile</span>
            </button>

            <button
              type="button"
              className="shivanya-user-dropdown-item"
              onClick={() => navigate("sessions")}
            >
              <span className="shivanya-user-dropdown-item-icon sessions">
                <MonitorIcon size="sm" />
              </span>

              <span>Sessions</span>
            </button>

            <div className="shivanya-user-dropdown-divider" />

            <button
              type="button"
              className="shivanya-user-dropdown-item"
              onClick={() => navigate("settings")}
            >
              <span className="shivanya-user-dropdown-item-icon settings">
                <SettingsIcon size="sm" />
              </span>

              <span>Account Settings</span>
            </button>

            <div className="shivanya-user-dropdown-divider" />

            <button
              type="button"
              className="shivanya-user-dropdown-item shivanya-user-dropdown-logout"
              onClick={handleLogout}
            >
              <span className="shivanya-user-dropdown-item-icon logout">
                <LogoutIcon size="sm" />
              </span>

              <span>Logout</span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="shivanya-user-dropdown-item"
              onClick={handleLogin}
            >
              <span className="shivanya-user-dropdown-item-icon profile">
                <LoginIcon size="sm" />
              </span>

              <span>Login</span>
            </button>

            <button
              type="button"
              className="shivanya-user-dropdown-item"
              onClick={handleRegister}
            >
              <span className="shivanya-user-dropdown-item-icon settings">
                <UserPlusIcon size="sm" />
              </span>

              <span>Register</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
