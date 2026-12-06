"use client";

import React from "react";
import { useTranslation } from "@/i18n";
interface ResponsiveTableProps {
  children: React.ReactNode;
  minWidth?: string;
  className?: string;
}

export function ResponsiveTable({ children, minWidth = "980px", className = "" }: ResponsiveTableProps) {
  return (
    <div className={`overflow-x-auto ${className}`}>
      <div className="overflow-x-auto" style={{ WebkitOverflowScrolling: "touch" }}>
        <table className="w-full text-sm" style={{ minWidth }}>
          {children}
        </table>
      </div>
    </div>
  );
}

export function SimpleResponsiveTable({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const { t } = useTranslation();

  return (
    <div className={`overflow-x-auto ${className}`} role="region" aria-label={t("table.scrollableRegion")} tabIndex={0}>
      {children}
    </div>
  );
}