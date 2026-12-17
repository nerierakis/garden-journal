// 登録・編集・詳細で共有する育て方メモの項目
export const careFields = [
  { name: "fertilizer_notes", label: "肥料" },
  { name: "fertilizing_timing_notes", label: "施肥時期" },
  { name: "pruning_timing_notes", label: "剪定時期" },
  { name: "watering_timing_notes", label: "水やり" },
  { name: "soil_notes", label: "用土" },
  { name: "pot_notes", label: "鉢" },
  { name: "disease_notes", label: "病気" },
  { name: "pest_notes", label: "害虫" },
  { name: "pesticide_notes", label: "農薬" },
  { name: "care_notes", label: "その他のメモ" },
] as const;