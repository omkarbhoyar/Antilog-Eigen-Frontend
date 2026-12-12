"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { CircleDollarSign, KeyRound, Moon, Package, Sun } from "lucide-react";
import { BrandMark } from "./BrandMark";

interface AuthShellProps {
  mode: "login" | "signup";
  children: ReactNode;
}

type Theme = "ivory" | "obsidian";

const themeKey = "eigen:auth-theme";

const workspaceAreas = [
  { label: "Sales", Icon: KeyRound },
  { label: "Inventory", Icon: Package },
  { label: "Accounting", Icon: CircleDollarSign },
];

export function AuthShell({ mode, children }: AuthShellProps) {
  const [theme, setTheme] = useState<Theme>("ivory");

  useEffect(() => {
    try {
      if (localStorage.getItem(themeKey) === "obsidian") {
        setTheme("obsidian");
      }
    } catch {
      // Appearance still works when browser storage is unavailable.
    }
  }, []);

  function changeTheme(value: Theme) {
    setTheme(value);
    try {
      localStorage.setItem(themeKey, value);
    } catch {
      // Keep the selection for the current page.
    }
  }

  return (
    <div className="auth-shell" data-theme={theme}>
      <aside className="auth-mission" aria-label="About Eigen">
        <Link href="/" className="auth-brand" aria-label="Eigen home">
          <BrandMark />
        </Link>

        <div className="auth-mission-content">
          <p className="auth-kicker">Dealership operations</p>
          <h2 className="auth-mission-title">
            Precision control for modern dealership operations.
          </h2>
          <p className="auth-mission-description">
            Give your sales, inventory, and accounting teams one place to work.
          </p>

          <section className="auth-workspace" aria-label="Dealership workspace areas">
            <p className="auth-workspace-label">Eigen workspace</p>
            <ul className="auth-workspace-areas">
              {workspaceAreas.map(({ label, Icon }) => (
                <li key={label}>
                  <Icon aria-hidden="true" />
                  {label}
                </li>
              ))}
            </ul>
            <svg className="auth-vehicle" viewBox="0 0 260 80" fill="none" aria-hidden="true">
              <path d="M18 65v-5c0-6 2-10 8-10h13l14-23c4-7 10-11 19-11h89c12 0 21 5 28 15l13 19h19c7 0 12 5 12 12v3h-36m-22 0H74m-22 0H18Z" />
              <path d="m62 28-11 18h54V23H72c-4 0-7 2-10 5Zm50-5v23h71l-11-16c-4-5-9-7-17-7h-43Z" />
              <circle cx="63" cy="64" r="11" />
              <circle cx="186" cy="64" r="11" />
              <circle cx="63" cy="64" r="4" />
              <circle cx="186" cy="64" r="4" />
            </svg>
          </section>
        </div>

        <footer className="auth-mission-footer">Dealer management system</footer>
      </aside>

      <main className="auth-panel">
        <header className="auth-topbar">
          <nav className="auth-segmented" aria-label="Account access">
            <Link href="/login" aria-current={mode === "login" ? "page" : undefined}>
              Sign in
            </Link>
            <Link href="/signup" aria-current={mode === "signup" ? "page" : undefined}>
              Sign up
            </Link>
          </nav>

          <div className="auth-segmented" role="group" aria-label="Appearance">
            <button type="button" aria-pressed={theme === "ivory"} onClick={() => changeTheme("ivory")}>
              <Sun aria-hidden="true" /> Light
            </button>
            <button type="button" aria-pressed={theme === "obsidian"} onClick={() => changeTheme("obsidian")}>
              <Moon aria-hidden="true" /> Obsidian
            </button>
          </div>
        </header>

        <div className="auth-content" data-mode={mode}>
          {children}
        </div>

        <footer className="auth-footer">&copy; {new Date().getFullYear()} AntiLog</footer>
      </main>
    </div>
  );
}
