//日記編集画面
'use client';
import { useState } from "react";

//ぱんくずリスト 「例：品目詳細/作業登録」
import Breadcrumbs from "@/components/breadcrumbs";

export default function editDiaryPage() {
    //完了日
    const [registerDate, setRegisterDate] = useState("");

    return(
        <main className="mx-auto max-w-3xl px-4 py-8">
            <form>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border border-gray-800 p-6">
                    <div className="col-span-full">
                        <div>
                            <h1>日記を編集する</h1>
                            <Breadcrumbs
                                label="品目詳細"
                                href="/plants/1" 
                                currentLabel="日記編集"
                            />
                            {/* todo あとでここは実際のIDにする */}
                        </div>
                    </div>
                    <div>
                        <div>
                            <label>
                                予定日
                                <input
                                type="date"
                                value={registerDate}
                                className="border block mt-1 w-full"
                                min="2020-01-01"
                                max="2030-12-31"
                                onChange={(e) => setRegisterDate(e.target.value)}
                                />
                            </label>
                        </div>
                    </div>
                    <div>
                        <label>
                            品目 {/* TODO 選択肢はDBから取る */}
                            <select name="plandId" className="border block mt-1 w-full">
                                <option value="">選択してください</option>
                                <option value="1">ラズベリー</option>
                            </select>
                        </label>
                    </div>
                    <div className="col-span-full">
                        <label>
                            メモ
                            <textarea name="memo" placeholder="植物の様子、収穫の感想、次に試したいことなどを記入します。" className="border block mt-1 w-full"></textarea>
                        </label>
                    </div>
                </div>
                <div className="flex justify-end gap-2 border border-gray-800 p-6"> {/* justify-end 2つまとめて右に寄せる */}
                    <button className="border mr-auto">削除</button> {/* margin-right:auto */}
                    <button className="border">キャンセル</button>
                    <button className="border">登録</button>
                </div>
            </form>
        </main>
    );
}

