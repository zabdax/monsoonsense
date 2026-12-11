import type { Metadata } from "next";
import { Observatory } from "./Observatory";

export const metadata: Metadata = { title: "Monsoon Observatory" };

export default function Page() {
  return <Observatory />;
}
