"use client";

import React from "react";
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
  return (
    <div className={`overflow-x-auto ${className}`} role="region" aria-label="Scrollable table" tabIndex={0}>
      {children}
    </div>
  );
}