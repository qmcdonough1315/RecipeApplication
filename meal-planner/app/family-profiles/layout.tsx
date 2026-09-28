import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Family Profiles",
  description:
    "Family member profiles with dietary restrictions, likes, and dislikes so every recipe fits who's eating.",
};

export default function FamilyProfilesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
