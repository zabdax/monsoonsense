import type { Metadata } from "next";
import { Validation } from "./Validation";

export const metadata: Metadata = { title: "Validation" };

export default function Page() {
  return <Validation />;
}
