import { offline } from "@/lib/server";
import Admin from "./Admin";
import "./admin.css";
export const metadata = {
  title: "Venue administration",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ code?: string; error?: string }>;
}) {
  const params = await searchParams;
  return (
    <Admin
      offline={offline}
      recoveryCode={typeof params.code === "string" ? params.code : undefined}
      expired={!!params.error}
    />
  );
}
