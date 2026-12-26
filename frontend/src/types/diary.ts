// 日記一覧・詳細
export type Diary = {
  id: number;
  plant_id: number;
  entry_date: string;
  photo_url?: string | null;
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
  // 省略すると既存の写真を保持。null で削除、JPEG のデータ URL で追加・差し替え。
  photo?: string | null;
  plant_id: number;
  entry_date: string;
  memo: string;
};

// 日記登録・更新成功時のレスポンス
export type DiaryResponse = {
  message: string;
  id: number;
};
