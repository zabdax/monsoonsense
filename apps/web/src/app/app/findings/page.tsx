import type { Metadata } from "next";
import { Findings } from "./Findings";

export const metadata: Metadata = { title: "Findings" };

export default function Page() {
  return <Findings />;
}
