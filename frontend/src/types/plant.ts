// 次の作業
export type NextTask = {
    id: number;
    title: string;
    scheduled_on: string;
};

// 植物一覧
export type Plant = {
    id: number;
    name: string;
    category: string | null;
    location: string | null;
    cultivation_method: string | null;
    planted_on: string | null;
    archived_at: string | null;
    updated_at?: string;
    harvest_months: number[];
    next_task: NextTask | null;
};

// 品目新規登録用
export type CreatePlantInput = Partial<PlantDetail> & {
  name: string;
  category: string | null;
  location: string | null;
  cultivation_method: string | null;
  planted_on: string | null;
  harvest_months: number[];
};

// 品目登録成功時のレスポンス
export type CreatePlantResponse = {
  message: string;
  id: number;
};
// 品目詳細情報
export type PlantDetail = {
  region: string | null;
  sunlight: string | null;
  flowering_period: string | null;
  fertilizer_notes: string | null;
  fertilizing_timing_notes: string | null;
  pruning_timing_notes: string | null;
  watering_timing_notes: string | null;
  soil_notes: string | null;
  pot_notes: string | null;
  disease_notes: string | null;
  pest_notes: string | null;
  pesticide_notes: string | null;
  care_notes: string | null;
};

// 作業予定
export type PlantTask = {
  photo_url?: string | null;
  repeat_every_days?: number | null;
  id: number;
  title: string;
  scheduled_on: string | null;
};

// 作業・日記の記録
export type PlantRecord = {
  photo_url?: string | null;
  created_at: string;
  repeat_every_days?: number | null;
  id: number;
  kind: "作業" | "日記";
  date: string;
  title: string;
  memo: string | null;
};

// 品目詳細APIのレスポンス
export type PlantDetailResponse = {
  plant: Omit<Plant, "harvest_months" | "next_task">;
  detail: PlantDetail | null;
  harvest_months: number[];
  tasks: PlantTask[];
  records: PlantRecord[];
};