import type { Metadata } from "next";
import { Forecast } from "./Forecast";

export const metadata: Metadata = { title: "Onset Forecast" };

export default function Page() {
  return <Forecast />;
}
