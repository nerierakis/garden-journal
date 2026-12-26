



// 作業一覧・詳細
export type Task = {
  id: number;
  plant_id: number;
  title: string;
  scheduled_on: string | null;
  completed_on: string | null;
  repeat_every_days?: number | null;
  repeat_generated_at?: string | null;
  photo_url?: string | null;
  memo: string | null;
  created_at: string;
  updated_at: string;

  // 関連する品目情報
  plant: {
    id: number;
    name: string;
  };
};

// 作業新規登録・更新用
export type TaskInput = {
  plant_id: number;
  title: string;
  scheduled_on: string | null;
  completed_on: string | null;
  repeat_every_days?: number | null;
  // 省略すると既存の写真を保持。null で削除、JPEG のデータ URL で追加・差し替え。
  photo?: string | null;
  memo: string | null;
};

// 作業登録・更新成功時のレスポンス
export type TaskResponse = {
  message: string;
  id: number;
};

// 作業完了・未完了切り替え用
export type TaskCompletionInput = {
  completed: boolean;
};

// 作業完了・未完了切り替え成功時のレスポンス
export type TaskCompletionResponse = {
  message: string;
  id: number;
  completed_on: string | null;
  repeat_generated_at?: string | null;
};
