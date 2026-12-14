// 日記一覧・詳細
export type Diary = {
  id: number;
  plant_id: number;
  entry_date: string;
  memo: string;
  created_at: string;
  updated_at: string;

  // 関連する品目情報
  plant: {
    id: number;
    name: string;
  };
};

// 日記新規登録・更新用
export type DiaryInput = {
  plant_id: number;
  entry_date: string;
  memo: string;
};

// 日記登録・更新成功時のレスポンス
export type DiaryResponse = {
  message: string;
  id: number;
};