import type { Metadata } from "next";
import RootDocument from "@/components/RootDocument";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({ title: "Daiki Tanaka", description: "CV of Daiki Tanaka" });

export default function HomeLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <RootDocument lang="en">{children}</RootDocument>;
}
