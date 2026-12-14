"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { getPlants } from "@/lib/api/plants";
import { createTask } from "@/lib/api/tasks";
import type { Plant } from "@/types/plant";
import type { TaskInput } from "@/types/task";
import Breadcrumbs from "@/components/breadcrumbs";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";

const listUrl = "/plants/plants?tab=plants";

export default function NewTaskPage() {
  const router = useRouter();
  const [plants, setPlants] = useState<Plant[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);
  const [completedDate, setCompletedDate] = useState("");

  // 初期表示時に栽培中の品目を取得
  useEffect(() => {
    let ignore = false;
    async function fetchPlants() {
      try {
        const result = await getPlants(false);
        if (!ignore) setPlants(result);
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : "品目一覧の取得に失敗しました");
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    fetchPlants();
    return () => { ignore = true; };
  }, []);

  // フォームの入力値をLaravelの登録APIに渡す
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || loading) return;

    const form = new FormData(event.currentTarget);
    const data: TaskInput = {
      plant_id: Number(form.get("plant_id")),
      title: String(form.get("title") ?? "").trim(),
      scheduled_on: String(form.get("scheduled_on") ?? "") || null,
      completed_on: completed ? completedDate : null,
      memo: String(form.get("memo") ?? "").trim() || null,
    };

    if (!data.title) {
      setError("作業名を入力してください");
      return;
    }
    if (!plants.some(plant => plant.id === data.plant_id)) {
      setError("品目を選択してください");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await createTask(data);
      router.replace("/plants/" + data.plant_id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "作業の登録に失敗しました");
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <form onSubmit={handleSubmit}>
        <fieldset disabled={saving} className="grid grid-cols-1 gap-4 border border-gray-800 p-6 sm:grid-cols-2">
          <div className="col-span-full">
            <h1>作業を登録する</h1>
            <Breadcrumbs label="品目一覧" href={listUrl} currentLabel="作業登録" />
          </div>
          <div className="col-span-full space-y-2">
            <Label htmlFor="title">作業名 *</Label>
            <Input id="title" name="title" placeholder="例：発根を確認する" maxLength={255} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="plant_id">品目 *</Label>
            <NativeSelect id="plant_id" name="plant_id" className="w-full" required disabled={loading}>
              <NativeSelectOption value="">{loading ? "読み込み中..." : "選択してください"}</NativeSelectOption>
              {plants.map(plant => (
                <NativeSelectOption key={plant.id} value={plant.id}>{plant.name}</NativeSelectOption>
              ))}
            </NativeSelect>
            {!loading && !error && !plants.length && <p>先に栽培中の品目を登録してください。</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="scheduled_on">予定日</Label>
            <Input id="scheduled_on" name="scheduled_on" type="date" min="2020-01-01" max="2030-12-31" />
          </div>
          <div className="flex items-center gap-2">
            <Checkbox id="completed" checked={completed} onCheckedChange={(checked) => {
              setCompleted(checked);
              if (checked && !completedDate) {
                setCompletedDate(new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tokyo" }));
              }
            }} />
            <Label htmlFor="completed">完了した作業として記録する</Label>
          </div>
          <div className="space-y-2">
            <Label htmlFor="completed_on">完了日{completed && " *"}</Label>
            <Input id="completed_on" type="date" value={completedDate} required={completed}
              disabled={!completed} min="2020-01-01" max="2030-12-31"
              onChange={event => setCompletedDate(event.target.value)} />
          </div>
          <div className="col-span-full space-y-2">
            <Label htmlFor="memo">メモ</Label>
            <Textarea id="memo" name="memo" maxLength={10000} placeholder="実施した内容や、確認したいことを記録します。" />
          </div>
          {error && <p role="alert" className="col-span-full text-sm text-red-600">{error}</p>}
        </fieldset>
        <div className="flex justify-end gap-2 border border-t-0 border-gray-800 p-6">
          <Button type="button" variant="outline" disabled={saving} onClick={() => router.push(listUrl)}>キャンセル</Button>
          <Button type="submit" disabled={saving || loading || !plants.length}>{saving ? "登録中..." : "登録"}</Button>
        </div>
      </form>
    </main>
  );
}
