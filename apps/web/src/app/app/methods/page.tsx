import type { Metadata } from "next";
import { Methods } from "./Methods";

export const metadata: Metadata = { title: "Methods & data" };

export default function Page() {
  return <Methods />;
}
