"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { locales, localeNames, type Locale } from "@/i18n/config";

export function LangSwitch({ current, label }: { current: Locale; label: string }) {
  const path = usePathname();
  const qs = useSearchParams().toString();
  const rest = path.split("/").slice(2).join("/");
  return (
    <div className="langs" role="group" aria-label={label}>
      {locales.map((l) => (
        <Link
          key={l}
          href={`/${l}${rest ? `/${rest}` : ""}${qs ? `?${qs}` : ""}`}
          hrefLang={l}
          lang={l}
          title={localeNames[l]}
          aria-current={l === current}
          onClick={() => {
            document.cookie = `lang=${l}; path=/; max-age=31536000; samesite=lax`;
          }}
        >
          {l}
        </Link>
      ))}
    </div>
  );
}
