import { Shell } from "@/components/Shell";

// The tool lives under /app/; the landing page at / has no sheet frame.
export default function AppLayout({ children }: LayoutProps<"/app">) {
  return <Shell>{children}</Shell>;
}
