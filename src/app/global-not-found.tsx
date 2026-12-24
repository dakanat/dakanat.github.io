import type { Metadata } from "next";
import RootDocument from "@/components/RootDocument";

export const metadata: Metadata = {
  title: "404: This page could not be found.",
};

/**
 * 404.html. With a root layout per language there is no single layout for Next.js to put its
 * default 404 page in, so this draws the same page (it follows the OS colour scheme) in a full document.
 */
export default function GlobalNotFound() {
  return (
    <RootDocument lang="en" colors="bg-white text-black dark:bg-black dark:text-white">
      <main className="flex h-screen items-center justify-center font-[system-ui] leading-[49px]">
        <h1 className="mr-5 border-r border-black/30 pr-[23px] text-[24px] font-medium dark:border-white/30">404</h1>
        <h2 className="text-[14px]">This page could not be found.</h2>
      </main>
    </RootDocument>
  );
}
