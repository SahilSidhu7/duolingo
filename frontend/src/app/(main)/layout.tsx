import { MobileNav, Sidebar } from "@/components/layout/Sidebar";
import { RightRail } from "@/components/layout/RightRail";
import { TopStats } from "@/components/layout/TopStats";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen justify-center">
      <Sidebar />
      <div className="flex min-w-0 flex-1 justify-center gap-12 lg:px-6">
        <main className="w-full min-w-0 max-w-[620px] overflow-x-clip pb-24 md:pb-10">
          {/* Stats bar for screens without the right rail */}
          <div className="sticky top-0 z-30 border-b-2 border-line bg-bg px-4 py-2 xl:hidden">
            <TopStats />
          </div>
          <div className="px-4 pt-6 md:px-0">{children}</div>
        </main>
        <RightRail />
      </div>
      <MobileNav />
    </div>
  );
}
