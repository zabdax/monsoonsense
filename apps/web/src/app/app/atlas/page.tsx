import type { Metadata } from "next";
import { Atlas } from "./Atlas";

export const metadata: Metadata = { title: "Onset Atlas" };

export default function Page() {
  return <Atlas />;
}
