import type { Metadata } from "next";
import { Farmer } from "./Farmer";

export const metadata: Metadata = { title: "Farmer Portal" };

export default function Page() {
  return <Farmer />;
}
