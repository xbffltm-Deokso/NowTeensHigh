import Link from "next/link";
import { Mascot } from "@/components/Mascot";

export default function NotFound() {
  return (
    <main className="page">
      <section className="card center">
        <Mascot type="mbti" code="" hidden />
        <h1>없는 페이지예요</h1>
        <Link className="button" href="/">
          처음으로
        </Link>
      </section>
    </main>
  );
}
