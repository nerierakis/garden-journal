"use client";

import { useRouter } from "next/navigation";
import PlantForm from "@/components/plants/PlantForm";

export default function NewPlantPage() {
  const { bfcacheId } = useRouter();
  return <PlantForm key={bfcacheId} />;
}
