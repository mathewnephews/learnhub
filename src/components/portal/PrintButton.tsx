"use client";

export function PrintButton({ label }: { label: string }) {
  return (
    <button className="btn slim noprint" type="button" onClick={() => window.print()}>
      {label}
    </button>
  );
}
