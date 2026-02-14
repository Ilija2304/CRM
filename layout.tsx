import "./globals.css";
import { Providers } from "./providers";

export const metadata = {
  title: "CRM Starter",
  description: "A Pipedrive-like CRM starter (Next.js + Prisma + Postgres)",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-zinc-50 text-zinc-900">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
