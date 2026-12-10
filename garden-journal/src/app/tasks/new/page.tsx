//作業登録画面
'use client';
import { useState } from "react";

//ぱんくずリスト 「例：品目詳細/作業登録」
import Breadcrumbs from "@/components/breadcrumbs";

//shadCN
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";


// 新規と編集でコンポーネント名を分ける
export default function NewTaskPage() {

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
                    <div className="col-span-full"> {/* グリッドの列を端から端まで使う */}
                        <Label>
                            作業名 * <Input type="text" name="title" placeholder="例：発根を確認する" className="border block mt-1 w-full" required />
                        </Label>
                    </div>
                    <div>
                        <Label>
                            品目 {/* TODO 選択肢はDBから取る */}
                            <NativeSelect name="plandId" className="border block mt-1 w-full">
                                <NativeSelectOption value="">選択してください</NativeSelectOption>
                                <NativeSelectOption value="1">ラズベリー</NativeSelectOption>
                            </NativeSelect>
                        </Label>
                    </div>

                    <div>
                        <div>
                            <Label>
                                予定日
                                <Input
                                type="date"
                                value={scheduledDate}
                                className="border block mt-1 w-full"
                                min="2020-01-01"
                                max="2030-12-31"
                                onChange={(e) => setScheduledDate(e.target.value)}
                                />
                            </Label>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Checkbox id="completed" name="completed" />
                        <Label htmlFor="completed">
                            完了した作業として記録する
                        </Label>
                    </div>
                    <div>
                        <div>
                            <Label>
                                完了日
                                <Input
                                type="date"
                                value={completedDate}
                                className="border block mt-1 w-full"
                                min="2020-01-01"
                                max="2030-12-31"
                                onChange={(e) => setCompletedDate(e.target.value)}
                                />
                            </Label>
                        </div>
                    </div>

                    <div className="col-span-full">
                        <Label>
                            メモ
                            <Textarea name="memo" placeholder="実施した内容や、確認したいことを記録します。" className="border block mt-1 w-full"></Textarea>
                        </Label>
                    </div>
                </div>
                <div className="flex justify-end gap-2 border border-gray-800 p-6"> {/* justify-end 2つまとめて右に寄せる */}
                    <Button className="border">キャンセル</Button>
                    <Button className="border">登録</Button>
                </div>
            </form>
        </main>
    );
}