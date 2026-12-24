import { locales } from "@/i18n/locales";
import SetLang from "@/components/SetLang";

/** Only the locales below exist; anything else is a 404. */
export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  return (
    <>
      <SetLang locale={locale} />
      {children}
    </>
  );
}
