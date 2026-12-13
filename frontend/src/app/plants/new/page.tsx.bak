//品目登録画面
'use client';
import { useState } from "react";

//ぱんくずリスト 「例：品目詳細/作業登録」
import Breadcrumbs from "@/components/breadcrumbs";

// 新規と編集でコンポーネント名を分ける
export default function NewPlantPage() {

    //予定日
    const [scheduledDate, setScheduledDate] = useState("2026-11-26");
    //完了日
    const [completedDate, setCompletedDate] = useState("");

    return(
        <main className="mx-auto max-w-3xl px-4 py-8"> 
            <form>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border border-gray-800 p-6">
                    <div className="col-span-full">
                        <h1>作業を登録する</h1>
                        <Breadcrumbs
                            label="品目詳細"
                            href="/plants/1" 
                            currentLabel="作業登録"
                        />
                        {/* todo あとでここは実際のIDにする */}
                    </div>
                    <section className="border border-gray-800 p-4"> {/* 左側：基本情報 */}
                        <div className="col-span-full">
                            <label>
                                品目 {/* TODO 選択肢はDBから取る */}
                                <select name="plandId" className="border block mt-1 w-full">
                                    <option value="">選択してください</option>
                                    <option value="1">ラズベリー</option>
                                </select>
                            </label>
                        </div>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                                <label>
                                    植付日（不明の場合は空欄）
                                    <input
                                    type="date"
                                    value={scheduledDate}
                                    className="border block mt-1 w-full"
                                    min="2020-01-01"
                                    max="2030-12-31"
                                    onChange={(e) => setScheduledDate(e.target.value)}
                                    />
                                </label>
                            </div>
                            <label>
                                分類（ジャンル） {/* TODO 選択肢はDBから取る */}
                                <select name="plandId" className="border block mt-1 w-full">
                                    <option value="">選択してください</option>
                                    <option value="1">野菜</option>
                                </select>
                            </label>
                        </div>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <label>
                                地域 {/* TODO 選択肢はDBから取る */}
                                <select name="plandId" className="border block mt-1 w-full">
                                    <option value="">選択してください</option>
                                    <option value="1">千葉</option>
                                </select>
                            </label>
                            <label>
                                栽培形態 {/* TODO 選択肢はDBから取る */}
                                <select name="plandId" className="border block mt-1 w-full">
                                    <option value="">選択してください</option>
                                    <option value="1">地植え</option>
                                </select>
                            </label>
                        </div>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <label>
                                栽培場所 {/* TODO 選択肢はDBから取る */}
                                <select name="plandId" className="border block mt-1 w-full">
                                    <option value="">選択してください</option>
                                    <option value="1">千葉</option>
                                </select>
                            </label>
                            <label>
                                日当たり {/* TODO 選択肢はDBから取る */}
                                <select name="plandId" className="border block mt-1 w-full">
                                    <option value="">選択してください</option>
                                    <option value="1">日なた</option>
                                </select>
                            </label>
                        </div>
                        <div>
                            <fieldset className="col-span-full">
                                <legend className="mb-2 font-medium">収穫の目安月（複数選択）</legend>

                                <div className="grid grid-cols-6 gap-1">
                                    {Array.from({ length: 12 }, (_, index) => index + 1).map((month) => (
                                        <label key={month} className="cursor-pointer">
                                            <input
                                                type="checkbox"
                                                name="harvestMonths"
                                                value={month}
                                                className="peer sr-only"
                                            />
                                            <span className="grid min-h-9 place-items-center rounded border text-xs
                                                peer-checked:border-green-700 peer-checked:bg-green-100
                                                peer-checked:font-bold peer-focus-visible:ring-2">
                                                {month}月
                                            </span>
                                        </label>
                                    ))}
                                </div>
                            </fieldset>
                            <fieldset className="col-span-full">
                                <legend className="mb-2 font-medium">開花時期（複数選択）</legend>

                                <div className="grid grid-cols-6 gap-1">
                                    {Array.from({ length: 12 }, (_, index) => index + 1).map((month) => (
                                        <label key={month} className="cursor-pointer">
                                            <input
                                                type="checkbox"
                                                name="harvestMonths"
                                                value={month}
                                                className="peer sr-only"
                                            />
                                            <span className="grid min-h-9 place-items-center rounded border text-xs
                                                peer-checked:border-green-700 peer-checked:bg-green-100
                                                peer-checked:font-bold peer-focus-visible:ring-2">
                                                {month}月
                                            </span>
                                        </label>
                                    ))}
                                </div>
                            </fieldset>
                        </div>
                    </section>

                    <section className="border border-gray-800 p-4"> {/* 右側：詳細情報 */}
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <label>
                                肥料 <input type="text" name="title" placeholder=""　className="border block mt-1 w-full" />
                            </label>
                            <label>
                                施肥のタイミング <input type="text" name="title" placeholder="" className="border block mt-1 w-full"/>
                            </label>
                        </div>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <label>
                                剪定時期 <input type="text" name="title" placeholder="" className="border block mt-1 w-full"/>
                            </label>
                            <label>
                                水やりのタイミング <input type="text" name="title" placeholder="" className="border block mt-1 w-full"/>
                            </label>
                        </div>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <label>
                                用土 <input type="text" name="title" placeholder="" className="border block mt-1 w-full"/>
                            </label>
                            <label>
                                鉢 <input type="text" name="title" placeholder="" className="border block mt-1 w-full"/>
                            </label>
                        </div>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <label>
                                病気 <input type="text" name="title" placeholder="" className="border block mt-1 w-full"/>
                            </label>
                            <label>
                                害虫 <input type="text" name="title" placeholder="" className="border block mt-1  w-full"/>
                            </label>
                        </div>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <label>
                                農薬 <input type="text" name="title" placeholder="" className="border block mt-1 w-full"/>
                            </label>
                            <label>
                                その他、育て方メモ
                                <textarea name="memo" placeholder="" className="border block mt-1 w-full"></textarea>
                            </label>
                        </div>
                    </section>

                </div>
                <div className="flex justify-end gap-2 border border-gray-800 p-6"> {/* justify-end 2つまとめて右に寄せる */}
                    <button className="border">キャンセル</button>
                    <button className="border">登録</button>
                </div>
            </form>
        </main>
    );
}