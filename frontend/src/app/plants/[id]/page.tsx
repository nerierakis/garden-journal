import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";

const plant = {
    id: 1,
    name: "ラズベリー（赤）",
    status: "栽培中",
};

const plantInfo = [
    { label: "植付日", value: "2025/04/12" },
    { label: "分類", value: "果樹" },
    { label: "地域", value: "千葉県" },
    { label: "栽培形態", value: "鉢植え" },
    { label: "栽培場所", value: "庭" },
    { label: "日当たり", value: "日向" },
    { label: "収穫の目安", value: "6月・7月" },
    { label: "開花時期", value: "春ごろ" },
];

const tasks = [
    { id: 1, date: "11/21", title: "発根を確認する" },
    { id: 2, date: "未定", title: "支柱を用意する" },
];

const records = [
    {
        id: 1,
        kind: "日記",
        date: "2026/11/18",
        title: "",
        memo: "新しい芽の様子を観察。次の確認日も決めておく。",
    },
    {
        id: 2,
        kind: "作業",
        date: "2026/11/07",
        title: "大きな鉢に植え替えた",
        memo: "使用した鉢をメモした。",
    },
    {
        id: 3,
        kind: "日記",
        date: "2026/11/01",
        title: "",
        memo: "前回の手入れを見返し、次に試したいことを残した。",
    },
];

export default function PlantDetailPage() {
    return (
        <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-8">
            {/* パンくず・品目名・編集ボタン */}
            <header className="space-y-3">
                <nav
                    aria-label="パンくず"
                    className="flex flex-wrap gap-2 text-sm text-muted-foreground"
                >
                    <Link href="/">ホーム</Link>
                    <span aria-hidden="true">/</span>
                    <Link href="/plants">品目一覧</Link>
                    <span aria-hidden="true">/</span>
                    <span aria-current="page">{plant.name}</span>
                </nav>

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                        <h1 className="text-2xl font-bold">{plant.name}</h1>
                        <Badge variant="secondary">{plant.status}</Badge>
                    </div>

                    <Link
                        href={`/plants/${plant.id}/edit`}
                        className={buttonVariants({ variant: "outline" })}
                    >
                        品目を編集
                    </Link>
                </div>
            </header>

            {/* ここから左1：右2 */}
            <div className="grid items-start gap-6 lg:grid-cols-3">
                <aside>
                    <Card>
                        <CardContent className="space-y-6">
                            <section>
                                <h2 className="mb-4 text-xl font-semibold">
                                    栽培情報
                                </h2>

                                <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm">
                                    {plantInfo.map(({ label, value }) => (
                                        <div key={label} className="contents">
                                            <dt className="text-muted-foreground">
                                                {label}
                                            </dt>
                                            <dd>{value}</dd>
                                        </div>
                                    ))}
                                </dl>
                            </section>

                            <section className="space-y-3 border-t pt-5">
                                <h2 className="text-xl font-semibold">
                                    育て方メモ
                                </h2>
                                <dl className="flex gap-6 text-sm">
                                    <dt className="text-muted-foreground">水やり</dt>
                                    <dd>一日一回</dd>
                                </dl>
                            </section>
                        </CardContent>
                    </Card>
                </aside>

                {/* 右側は、この中で上から順に並べる */}
                <div className="min-w-0 space-y-6 lg:col-span-2">
                    <Card>
                        <CardContent>
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                <h2 className="text-xl font-semibold">
                                    これからの作業
                                </h2>
                                <Link
                                    href="/tasks/new"
                                    className={buttonVariants({ variant: "outline" })}
                                >
                                    ＋ 作業
                                </Link>
                            </div>

                            <ul className="divide-y">
                                {tasks.map((task) => (
                                    <li
                                        key={task.id}
                                        className="grid grid-cols-[auto_auto_1fr_auto] items-center gap-3 py-3 text-sm"
                                    >
                                        <Checkbox
                                            id={`task-${task.id}`}
                                            aria-label={`${task.title}を完了にする`}
                                        />
                                        <span className="text-muted-foreground">
                                            {task.date}
                                        </span>
                                        <label htmlFor={`task-${task.id}`}>
                                            {task.title}
                                        </label>
                                        <Link
                                            href={`/tasks/${task.id}/edit`}
                                            className="underline underline-offset-4"
                                        >
                                            編集
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </CardContent>
                    </Card>

                    <section className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <h2 className="text-xl font-semibold">
                                作業・日記の記録
                            </h2>
                            <div className="flex gap-2">
                                <Button variant="outline" size="sm">すべて</Button>
                                <Button size="sm">＋ 日記</Button>
                            </div>
                        </div>

                        {/* 左の縦線と、各記録の丸印 */}
                        <ol className="ml-2 space-y-4 border-l pl-5">
                            {records.map((record) => (
                                <li key={record.id} className="relative">
                                    <span
                                        aria-hidden="true"
                                        className="absolute -left-[1.625rem] top-5 size-3 rounded-full border bg-background"
                                    />
                                    <Card>
                                        <CardContent className="space-y-2">
                                            <div className="flex flex-wrap items-center gap-3">
                                                <Badge variant="outline">
                                                    {record.kind}
                                                </Badge>
                                                <span className="text-sm text-muted-foreground">
                                                    {record.date}
                                                </span>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="ml-auto"
                                                >
                                                    編集
                                                </Button>
                                            </div>
                                            {record.title && (
                                                <h3 className="font-semibold">
                                                    {record.title}
                                                </h3>
                                            )}
                                            <p className="text-sm">{record.memo}</p>
                                        </CardContent>
                                    </Card>
                                </li>
                            ))}
                        </ol>
                    </section>
                </div>
            </div>
        </main>
    );
}