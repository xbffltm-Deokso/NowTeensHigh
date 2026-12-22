"use client";

import { useState, type ReactNode } from "react";

/** 비슷한 유형과 다른 유형을 오가는 탭. 숨긴 쪽도 고른 조건은 그대로 남는다. */
export function TypeTabs({ similar, different }: { similar: ReactNode; different: ReactNode }) {
  const [tab, setTab] = useState<"similar" | "different">("similar");
  return (
    <>
      <div className="tabs" role="group" aria-label="보기">
        <button type="button" aria-pressed={tab === "similar"} onClick={() => setTab("similar")}>
          비슷한 유형
        </button>
        <button type="button" aria-pressed={tab === "different"} onClick={() => setTab("different")}>
          다른 유형
        </button>
      </div>
      <div className="tab-body" hidden={tab !== "similar"}>
        {similar}
      </div>
      <div className="tab-body" hidden={tab !== "different"}>
        {different}
      </div>
    </>
  );
}
