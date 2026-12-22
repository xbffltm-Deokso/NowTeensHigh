import { notFound, redirect } from "next/navigation";
import { QuizRunner } from "@/components/QuizRunner";
import { SetupError } from "@/components/SetupError";
import { getCurrentStudent } from "@/lib/auth";
import { hasDatabaseUrl } from "@/lib/db";
import { TESTS, isTestType } from "@/lib/tests";

export default async function TestPage({ params }: { params: Promise<{ type: string }> }) {
  const { type } = await params;
  if (!isTestType(type)) notFound();
  if (!hasDatabaseUrl()) return <SetupError name="DATABASE_URL" />;
  if (!(await getCurrentStudent())) redirect("/");

  const { title, guide, items } = TESTS[type];
  return <QuizRunner type={type} title={title} guide={guide} items={items} />;
}
