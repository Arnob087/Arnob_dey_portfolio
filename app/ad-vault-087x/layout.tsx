import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Private Workspace",
  robots: {
    index: false,
    follow: false,
    noarchive: true,
    nosnippet: true,
    noimageindex: true,
  },
};

export default function PrivateAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="admin-surface min-h-screen py-6 px-2 sm:px-6 rounded-t-3xl">
      {children}
    </div>
  );
}
