import Link from "next/link";
import { locales, type Locale } from "@/i18n/locales";
import { localePath } from "@/lib/site";

export default function LanguageSwitcher({ locale }: { locale: Locale }) {
  return (
    <div className="flex items-center gap-2 font-mono text-[13px]">
      {locales.map((code, i) => {
        const label = code.toUpperCase();
        return (
          <span key={code} className="flex items-center gap-2">
            {i > 0 && <span className="text-rule">/</span>}
            {code === locale ? (
              <span className="text-strong" aria-current="true">
                {label}
              </span>
            ) : (
              <Link href={localePath(code)} className="text-muted no-underline hover:text-fg">
                {label}
              </Link>
            )}
          </span>
        );
      })}
    </div>
  );
}
