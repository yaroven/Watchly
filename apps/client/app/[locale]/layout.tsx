import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import { fontVariables } from "@shared/assets/fonts";
import { routing } from "@shared/i18n/routing";
import { APP_URL } from "@shared/lib/env";
import Providers from "@shared/providers";
import type { Metadata } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "pages.metadata" });

  return {
    metadataBase: new URL(APP_URL),
    title: "Watchly",
    description: t("description"),
  };
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  return (
    <html lang={locale} style={fontVariables}>
      <body>
        <AppRouterCacheProvider>
          <NextIntlClientProvider>
            <Providers>{children}</Providers>
          </NextIntlClientProvider>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
