"use client";

import { useState } from "react";
import { MateLists, type Mates } from "@/components/MateLists";

/** 관리자가 한 사람을 골라, 그 사람이 접속했을 때 보는 목록을 본다. */
export function MatePicker({ people }: { people: { id: number; name: string; mates: Mates }[] }) {
  const [id, setId] = useState(people[0].id);
  const person = people.find((p) => p.id === id) ?? people[0];
  return (
    <>
      <label className="picker">
        누구를 기준으로 볼까요?
        <select value={person.id} onChange={(e) => setId(Number(e.target.value))}>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <MateLists {...person.mates} />
    </>
  );
}
