import type { Metadata } from "next";
import { DecisionLab } from "./DecisionLab";

export const metadata: Metadata = { title: "Decision Lab" };

export default function Page() {
  return <DecisionLab />;
}
