"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { TestType } from "@/lib/tests/types";
import type { MapGroup, MapMode, MapPerson } from "@/lib/typemap";

/** id가 가리키는 사람과 닮은 정도, 닮은 점 */
export interface MapLink {
  id: number;
  score: number;
  shared: string[];
}

interface Props {
  people: MapPerson[];
  groups: Record<MapMode, MapGroup[]>;
  /** 사람마다 비슷한 사람들. 비슷한 순 */
  links: Record<number, MapLink[]>;
}

const MODES: [MapMode, string][] = [
  ["all", "세 검사 함께"],
  ["mbti", "MBTI 스타일"],
  ["disc", "DISC"],
  ["enneagram", "애니어그램"],
];
const TEST_NAMES: Record<TestType, string> = { mbti: "MBTI", disc: "DISC", enneagram: "애니어그램" };

const MBTI_PAIRS: Record<string, string> = {
  NF: "상상 · 공감",
  NT: "상상 · 논리",
  SF: "현실 · 공감",
  ST: "현실 · 논리",
};
const MAX_LINKS = 6;
const COLORS = ["#ffd83d", "#ff9ccc", "#d4f53c", "#8fd0ff", "#ff8a70", "#ffffff"];

type Vec = [number, number, number];

interface Branch {
  key: string;
  label: string;
  members: number[];
  /** 이 가지를 나눈 검사 */
  by?: TestType;
  /** 한 화면에 함께 보여 줄 다음 단계 가지 */
  children?: Branch[];
}

interface Scene {
  by?: TestType;
  branches: Branch[];
  /** 이름과 가지의 자리. 반지름 1쯤 되는 공간 */
  spots: Map<string, Vec>;
  colors: Map<string, string>;
  /** 선: 시작, 끝, 굵기 */
  edges: [string, string, number][];
}

const nameKey = (id: number) => `p${id}`;

/** 공 겉면에 고르게 퍼진 점 n개 */
function spherePoints(n: number): Vec[] {
  if (n === 1) return [[0, 1, 0]];
  return Array.from({ length: n }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / n;
    const r = Math.sqrt(1 - y * y);
    const t = i * Math.PI * (3 - Math.sqrt(5));
    return [r * Math.cos(t), y, r * Math.sin(t)];
  });
}

function buildScene(branches: Branch[], loose: number[], by?: TestType): Scene {
  const spots = new Map<string, Vec>([["root", [0, 0, 0]]]);
  const colors = new Map<string, string>();
  const edges: Scene["edges"] = [];
  spherePoints(branches.length).forEach((hub, i) => {
    const { key, members } = branches[i];
    const color = COLORS[i % COLORS.length];
    spots.set(key, hub);
    colors.set(key, color);
    edges.push(["root", key, 2 + Math.sqrt(members.length)]);
    const reach = (branches.length <= 4 ? 0.42 : 0.32) + 0.022 * members.length;
    spherePoints(members.length).forEach(([x, y, z], m) => {
      const id = nameKey(members[m]);
      spots.set(id, [hub[0] * 1.12 + x * reach, hub[1] * 1.12 + y * reach, hub[2] * 1.12 + z * reach]);
      colors.set(id, color);
      edges.push([key, id, 1.2]);
    });
  });
  spherePoints(loose.length).forEach((p, i) => {
    const id = nameKey(loose[i]);
    spots.set(id, p.map((v) => v * 0.85) as Vec);
    colors.set(id, COLORS[i % COLORS.length]);
    edges.push(["root", id, 2]);
  });
  return { by, branches, spots, colors, edges };
}

/** 아직 쓰지 않은 검사 가운데 가장 고르게 나뉘는 것으로 가지를 낸다. 모두 같은 유형이면 나누지 않는다. */
function split(root: Branch, path: Branch[], mode: MapMode, byId: Map<number, MapPerson>, groups: Props["groups"]) {
  const used = [mode, ...path.map((b) => b.by)];
  let best: { test: TestType; branches: Branch[]; evenness: number } | undefined;
  for (const test of (Object.keys(TEST_NAMES) as TestType[]).filter((t) => !used.includes(t))) {
    const branches = new Map<string, Branch>();
    for (const id of root.members) {
      const code = byId.get(id)?.codes[test];
      const key = !code ? "none" : test === "mbti" ? code[1] + code[2] : code[0];
      const label = !code
        ? `${TEST_NAMES[test]} 하기 전`
        : test === "mbti"
          ? MBTI_PAIRS[key]
          : (groups[test].find((g) => g.key === key)?.label ?? key);
      const branch = branches.get(key) ?? { key: `${root.key}/${test}-${key}`, label, members: [], by: test };
      branch.members.push(id);
      branches.set(key, branch);
    }
    if (branches.size < 2) continue;
    // 가지가 네다섯 개를 넘으면 한 명씩 흩어지므로 덜 좋게 본다.
    const list = [...branches.values()].sort((a, b) => b.members.length - a.members.length);
    const biggest = list[0].members.length / root.members.length;
    const alone = list.filter((b) => b.members.length === 1).length / root.members.length;
    const evenness = 1 - biggest - alone;
    if (!best || evenness > best.evenness) best = { test, branches: list, evenness };
  }
  return best;
}

const LETTERS: Record<string, string> = {
  E: "외향 E",
  I: "내향 I",
  S: "현실 S",
  N: "상상 N",
  T: "논리 T",
  F: "공감 F",
  J: "계획 J",
  P: "즉흥 P",
};
const AXES = ["EI", "SN", "TF", "JP"];

/** MBTI를 order 순서대로 나눈다. S/N이 먼저면 S → SE, SI로. 네 글자가 차면 유형 이름을 쓴다. */
function splitLetters(
  members: number[],
  prefix: string,
  order: string[],
  byId: Map<number, MapPerson>,
  types: MapGroup[],
  levels = 2,
): Branch[] {
  if (levels === 0 || prefix.length === 4) return [];
  return [...order[prefix.length]].flatMap((letter) => {
    const code = prefix + letter;
    const inside = members.filter((id) => byId.get(id)?.codes.mbti?.includes(letter));
    if (inside.length === 0) return [];
    const type = AXES.map((axis) => [...axis].find((l) => code.includes(l))).join("");
    const label = code.length === 4 ? (types.find((g) => g.key === type)?.label ?? type) : LETTERS[letter];
    return [{ key: `mbti/${code}`, label, members: inside, children: splitLetters(inside, code, order, byId, types, levels - 1) }];
  });
}

const PAIR_COLORS = [
  ["#ffd83d", "#ff8a70"],
  ["#8fd0ff", "#d4f53c"],
];

/** 큰 가지 둘을 양쪽에 두고, 그 끝에서 작은 가지와 이름이 한 번 더 갈라진다. */
function buildTwoStepScene(branches: Branch[]): Scene {
  const spots = new Map<string, Vec>([["root", [0, 0, 0]]]);
  const colors = new Map<string, string>();
  const edges: Scene["edges"] = [];
  branches.forEach((big, i) => {
    const side = i === 0 ? -1 : 1;
    spots.set(big.key, [side * 0.55, 0, 0.05 * side]);
    colors.set(big.key, PAIR_COLORS[i][0]);
    edges.push(["root", big.key, 3 + Math.sqrt(big.members.length)]);
    const small = big.children ?? [];
    small.forEach((branch, j) => {
      const up = small.length === 1 ? 0 : j === 0 ? -1 : 1;
      const hub: Vec = [side * 1.02, up * 0.66, 0.12 * up * side];
      const color = PAIR_COLORS[i][j];
      spots.set(branch.key, hub);
      colors.set(branch.key, color);
      edges.push([big.key, branch.key, 2 + Math.sqrt(branch.members.length)]);
      const reach = 0.36 + 0.018 * branch.members.length;
      spherePoints(branch.members.length).forEach(([x, y, z], m) => {
        const id = nameKey(branch.members[m]);
        spots.set(id, [hub[0] * 1.08 + x * reach, hub[1] * 1.08 + y * reach, hub[2] + z * reach]);
        colors.set(id, color);
        edges.push([branch.key, id, 1.2]);
      });
    });
  });
  return { branches, spots, colors, edges };
}

interface Body {
  pos: Vec;
  alpha: number;
}

export function TypeMap({ people, groups, links }: Props) {
  const [mode, setMode] = useState<MapMode>("all");
  /** 지금까지 눌러 들어온 가지. 마지막이 가운데 놓인다. */
  const [path, setPath] = useState<Branch[]>([]);
  const [person, setPerson] = useState<number>();
  /** MBTI를 가르는 순서 */
  const [order, setOrder] = useState(AXES);
  const [hideNames, setHideNames] = useState(false);

  const byId = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);
  const root = path.at(-1);

  const scene = useMemo(() => {
    const letters = root ? root.key.slice(5) : "";
    if (mode === "mbti" && letters.length < 4 && (!root || root.members.length > 3)) {
      const branches = splitLetters(root?.members ?? people.map((p) => p.id), letters, order, byId, groups.mbti);
      // 마지막 J/P는 더 갈라질 글자가 없어 바로 이름이 붙는다.
      return letters.length === 3 ? buildScene(branches, []) : buildTwoStepScene(branches);
    }
    if (!root) return buildScene(groups[mode], []);
    // 서너 명이면 더 나누지 않고 이름을 바로 잇는다.
    const best = root.members.length > 3 ? split(root, path, mode, byId, groups) : undefined;
    return best ? buildScene(best.branches, [], best.test) : buildScene([], root.members);
  }, [root, path, mode, groups, byId, people, order]);

  const chosen = person === undefined ? undefined : byId.get(person);
  const near = useMemo(
    () =>
      person === undefined
        ? []
        : (links[person] ?? []).filter((l) => scene.spots.has(nameKey(l.id))).slice(0, MAX_LINKS),
    [links, person, scene],
  );

  /* ---------- 3D 그리기 ---------- */

  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const labels = useRef(new Map<string, HTMLButtonElement>());
  const bodies = useRef(new Map<string, Body>());
  const view = useRef({ yaw: 0.25, pitch: 0.2, zoom: 1, wantZoom: 1, aim: undefined as string | undefined, drag: false });
  // 매 프레임 읽는 값. 그림을 다시 시작하지 않으려고 ref에 둔다.
  const live = useRef({ scene, near, person, changedAt: -9 });

  useEffect(() => {
    live.current.near = near;
    live.current.person = person;
    view.current.aim = person === undefined ? undefined : nameKey(person);
  }, [near, person]);

  useEffect(() => {
    live.current.scene = scene;
    live.current.changedAt = performance.now() / 1000;
    // 새 가지는 가운데에서 돋아난다.
    for (const b of scene.branches.flatMap((big) => [big, ...(big.children ?? [])])) bodies.current.set(b.key, { pos: [0, 0, 0], alpha: 0 });
  }, [scene]);

  useEffect(() => {
    const el = box.current;
    const ctx = canvas.current?.getContext("2d");
    if (!el || !ctx) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stars = spherePoints(140).map(([x, y, z], i) => {
      const r = 1.5 + ((i * 37) % 100) / 70;
      return [x * r, y * r, z * r] as Vec;
    });
    let frame = 0;
    let last = performance.now() / 1000;

    const draw = () => {
      const now = performance.now() / 1000;
      const dt = Math.min(0.05, now - last);
      last = now;
      const { scene: s, near: friends, person: picked, changedAt } = live.current;
      const v = view.current;
      const w = el.clientWidth;
      const h = el.clientHeight;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      if (ctx.canvas.width !== Math.round(w * ratio) || ctx.canvas.height !== Math.round(h * ratio)) {
        ctx.canvas.width = Math.round(w * ratio);
        ctx.canvas.height = Math.round(h * ratio);
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const ease = calm.matches ? 1 : 1 - Math.exp(-dt * 5);
      const aim = v.aim ? s.spots.get(v.aim) : undefined;
      if (aim && !v.drag) {
        // 고른 사람이 앞으로 오게 돌린다.
        const yaw = Math.atan2(-aim[0], aim[2]);
        const turn = Math.atan2(Math.sin(yaw - v.yaw), Math.cos(yaw - v.yaw));
        const pitch = Math.max(-1.1, Math.min(1.1, Math.atan2(aim[1], Math.hypot(aim[0], aim[2]))));
        v.yaw += turn * ease;
        v.pitch += (pitch - v.pitch) * ease;
      }
      v.zoom += (v.wantZoom - v.zoom) * ease;

      const [cy, sy, cp, sp] = [Math.cos(v.yaw), Math.sin(v.yaw), Math.cos(v.pitch), Math.sin(v.pitch)];
      const unit = (Math.min(w, h) / 2 / 1.6) * v.zoom;
      const stretch = Math.min(1.45, Math.max(1, (w / h) * 0.95));
      const tall = Math.min(1.35, Math.max(1, (h / w) * 0.9));
      const project = ([x, y, z]: Vec) => {
        const x1 = x * cy + z * sy;
        const z1 = z * cy - x * sy;
        const y1 = y * cp - z1 * sp;
        const z2 = z1 * cp + y * sp;
        const k = 3.1 / (3.1 - z2);
        return { x: w / 2 + x1 * unit * k * stretch, y: h / 2 + y1 * unit * k * tall, z: z2, k };
      };

      ctx.fillStyle = "#fff";
      for (const star of stars) {
        const p = project(star);
        if (p.z > 1.5) continue;
        ctx.globalAlpha = Math.max(0.08, Math.min(0.6, 0.3 + p.z * 0.16));
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.5, 1.1 * p.k), 0, 7);
        ctx.fill();
      }

      const lit = picked === undefined ? undefined : new Set([nameKey(picked), ...friends.map((l) => nameKey(l.id))]);
      const gathering = !calm.matches && now - changedAt < 0.6;
      const seen = new Map<string, ReturnType<typeof project> & { alpha: number }>();
      let index = 0;
      for (const [key, label] of labels.current) {
        index++;
        const spot = s.spots.get(key);
        let body = bodies.current.get(key);
        if (!body) bodies.current.set(key, (body = { pos: [0, 0, 0], alpha: 0 }));
        // 남는 이름은 가운데로 모였다가 새 자리로 뻗고, 빠지는 이름은 바깥으로 흩어진다.
        const goal: Vec = spot ? (gathering ? [0, 0, 0] : spot) : (body.pos.map((n) => n * 1.12) as Vec);
        const wantAlpha = !spot || (gathering && !key.startsWith("p") && key !== "root") ? 0 : 1;
        for (const i of [0, 1, 2]) body.pos[i] += (goal[i] - body.pos[i]) * ease;
        body.alpha += (wantAlpha - body.alpha) * ease;

        const float = calm.matches || key === "root" ? 0 : 0.035;
        const p = project([
          body.pos[0] + Math.sin(now * 0.7 + index * 1.9) * float,
          body.pos[1] + Math.sin(now * 0.9 + index * 2.7) * float,
          body.pos[2] + Math.cos(now * 0.6 + index * 1.3) * float,
        ]);
        // 확대하지 않았을 때는 이름이 가장자리에서 잘리지 않게 붙잡는다.
        if (spot && v.zoom < 1.05) {
          const edge = Math.min(w / 2, label.offsetWidth * p.k * 0.5 + 6);
          p.x = Math.max(edge, Math.min(w - edge, p.x));
          p.y = Math.max(24, Math.min(h - 24, p.y));
        }
        const depth = Math.max(0.38, Math.min(1, 0.72 + p.z * 0.34));
        const dim = lit && key !== "root" ? (lit.has(key) ? 1 : 0.22) : 1;
        const alpha = body.alpha * (lit?.has(key) || key === "root" ? 1 : depth) * dim;
        seen.set(key, { ...p, alpha });
        const size = p.k * Math.min(1.5, 0.75 + v.zoom * 0.25) * (w < 500 ? 0.82 : 1);
        label.style.transform = `translate(-50%, -50%) translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) scale(${size.toFixed(3)})`;
        label.style.opacity = alpha.toFixed(3);
        label.style.zIndex = String(Math.round((p.z + 3) * 100) + (lit?.has(key) ? 1000 : 0));
        label.style.visibility = body.alpha < 0.05 ? "hidden" : "visible";
        label.style.pointerEvents = spot ? "auto" : "none";
      }

      ctx.lineCap = "round";
      for (const [from, to, width] of s.edges) {
        const a = seen.get(from);
        const b = seen.get(to);
        if (!a || !b) continue;
        ctx.globalAlpha = Math.min(a.alpha, b.alpha) * 0.6;
        ctx.strokeStyle = s.colors.get(to) ?? "#fff";
        ctx.lineWidth = (width * (a.k + b.k)) / 2;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      const me = picked === undefined ? undefined : seen.get(nameKey(picked));
      if (me) {
        ctx.strokeStyle = "#fff";
        for (const l of friends) {
          const b = seen.get(nameKey(l.id));
          if (!b) continue;
          ctx.globalAlpha = 0.95 * b.alpha;
          ctx.lineWidth = 1 + l.score * 6;
          ctx.beginPath();
          ctx.moveTo(me.x, me.y);
          ctx.quadraticCurveTo((me.x + b.x) / 2, (me.y + b.y) / 2 - Math.abs(me.x - b.x) * 0.18 - 14, b.x, b.y);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, []);

  // 끌면 돌아간다. 조금만 움직였으면 누른 것으로 본다.
  const start = useRef<{ x: number; y: number; id: number }>(undefined);
  const endDrag = () => {
    start.current = undefined;
    view.current.drag = false;
  };

  const zoomBy = (f: number) => {
    view.current.wantZoom = Math.min(3, Math.max(0.7, view.current.wantZoom * f));
  };
  const go = (next: Branch[]) => {
    setPath(next);
    setPerson(undefined);
    view.current.wantZoom = 1;
  };
  const refFor = useCallback(
    (key: string) => (el: HTMLButtonElement | null) => {
      if (el) labels.current.set(key, el);
      else labels.current.delete(key);
    },
    [],
  );

  const nameOf = (p: MapPerson) =>
    hideNames ? (p.codes[mode === "all" ? "mbti" : mode] ?? Object.values(p.codes)[0] ?? "") : p.name;
  const total = root ? root.members.length : groups[mode].reduce((sum, g) => sum + g.members.length, 0);
  const members = (root?.members ?? []).map((id) => byId.get(id)!);
  const traits = root && !chosen ? (groups[mode].find((g) => g.key === root.key)?.traits ?? []) : [];

  return (
    <>
      <div className="tabs sub" role="group" aria-label="묶는 기준">
        {MODES.map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={mode === key}
            onClick={() => {
              setMode(key);
              go([]);
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === "mbti" && (
        <div className="map-order" role="group" aria-label="MBTI를 가르는 순서">
          <strong>가르는 순서</strong>
          {order.map((axis, i) => (
            <button
              key={axis}
              type="button"
              className="chip"
              aria-pressed={i === 0}
              onClick={() => {
                setOrder([axis, ...order.filter((a) => a !== axis)]);
                go([]);
              }}
            >
              {i + 1}. {axis[0]} / {axis[1]}
            </button>
          ))}
          <span className="muted">누르면 맨 앞으로 와요.</span>
        </div>
      )}

      <div className="map-bar">
        <nav className="chips" aria-label="지금 보는 가지">
          <button type="button" className="chip" aria-current={root ? undefined : "true"} onClick={() => go([])}>
            전체
          </button>
          {path.map((b, i) => (
            <button
              key={b.key}
              type="button"
              className="chip"
              aria-current={b === root ? "true" : undefined}
              onClick={() => go(path.slice(0, i + 1))}
            >
              {b.label}
            </button>
          ))}
        </nav>
        <div className="map-tools">
          <button type="button" className="chip" aria-pressed={hideNames} onClick={() => setHideNames(!hideNames)}>
            이름 가리기
          </button>
          <button type="button" className="chip" aria-label="축소" onClick={() => zoomBy(1 / 1.3)}>
            −
          </button>
          <button type="button" className="chip" aria-label="확대" onClick={() => zoomBy(1.3)}>
            +
          </button>
        </div>
      </div>

      <div className="map-layout">
        <div
          className="map-box"
          ref={box}
          onPointerDown={(e) => {
            start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
          }}
          onPointerMove={(e) => {
            const from = start.current;
            if (!from || from.id !== e.pointerId) return;
            const [dx, dy] = [e.clientX - from.x, e.clientY - from.y];
            const v = view.current;
            if (!v.drag) {
              if (Math.hypot(dx, dy) < 6) return;
              v.drag = true;
              v.aim = undefined;
              e.currentTarget.setPointerCapture(e.pointerId);
            }
            v.yaw += dx * 0.007;
            v.pitch = Math.max(-1.1, Math.min(1.1, v.pitch - dy * 0.006));
            from.x = e.clientX;
            from.y = e.clientY;
          }}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          <canvas ref={canvas} aria-hidden="true" />
          {total === 0 && <p className="map-empty">아직 지도에 놓을 사람이 없어요.</p>}
          <button type="button" className="map-root" ref={refFor("root")} onClick={() => go(path.slice(0, -1))}>
            {root?.label ?? "나우틴즈"}
            <span>{total}명</span>
          </button>
          {scene.branches
            .flatMap((big) => [[big], ...(big.children ?? []).map((small) => [big, small])])
            .map((steps) => {
              const b = steps[steps.length - 1];
              return (
                <button
                  key={b.key}
                  type="button"
                  className={b.children?.length ? "map-hub big" : "map-hub"}
                  ref={refFor(b.key)}
                  style={{ background: scene.colors.get(b.key) }}
                  onClick={() => go([...path, ...steps])}
                >
                  {b.label} <span>{b.members.length}</span>
                </button>
              );
            })}
          {people.map((p) => (
            <button
              key={p.id}
              type="button"
              className="map-name"
              ref={refFor(nameKey(p.id))}
              style={{ color: scene.colors.get(nameKey(p.id)) }}
              aria-pressed={p.id === person}
              onClick={() => setPerson(p.id === person ? undefined : p.id)}
            >
              {nameOf(p)}
            </button>
          ))}
        </div>

        <aside className="card map-panel" aria-live="polite">
          {chosen ? (
            <>
              <h2>{hideNames ? "고른 사람" : chosen.name}</h2>
              <div className="chips">
                {(Object.keys(TEST_NAMES) as TestType[]).map((t) => (
                  <span key={t} className={chosen.codes[t] ? "chip" : "chip empty"}>
                    {TEST_NAMES[t]} <strong>{chosen.codes[t] ?? "미완료"}</strong>
                  </span>
                ))}
              </div>
              <p className="map-sub">{root ? "이 안에서 많이 닮은 사람" : "가장 많이 닮은 사람"}</p>
              <ul className="plain">
                {near.map((l) => (
                  <li key={l.id}>
                    <button type="button" className="map-person" onClick={() => setPerson(l.id)}>
                      <strong>{nameOf(byId.get(l.id)!)}</strong>
                      <span className="muted">{l.shared.join(", ")}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : root ? (
            <>
              <h2>{root.label}</h2>
              {traits.length > 0 && (
                <div className="bars">
                  {traits.slice(0, 5).map((t) => (
                    <div key={t.name}>
                      <div className="bar-label">
                        <span>{t.name}</span>
                        <span className="muted">
                          {root.members.length}명 중 {t.count}명
                        </span>
                      </div>
                      <div className="track" aria-hidden="true">
                        <div className="fill" style={{ width: `${(t.count / root.members.length) * 100}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {!hideNames && <p>{members.map((m) => m.name).join(", ")}</p>}
              {scene.branches.length > 0 && (
                <p className="muted">
                  {scene.by ? `${TEST_NAMES[scene.by]} 기준으로` : "MBTI 다음 글자로"} 다시 가지를 냈어요. 가지를 누르면 더 들어가고, 가운데를
                  누르면 한 단계 돌아가요.
                </p>
              )}
            </>
          ) : (
            <>
              <h2>{mode === "all" ? "세 검사가 비슷한 사람끼리" : mode === "mbti" ? "글자 하나씩 따라가기" : "같은 유형끼리"}</h2>
              <p>
                {mode === "all"
                  ? "MBTI 스타일, DISC, 애니어그램을 똑같은 비중으로 견주어 많이 닮은 사람끼리 모았어요. 가지 이름은 그 모임에 많은 성향이에요."
                  : mode === "mbti"
                    ? `${order[0][0]}와 ${order[0][1]}로 먼저 나누고, 그 안에서 ${order[1][0]}와 ${order[1][1]}로 나눴어요. 누르고 들어가면 16유형까지 나와요.`
                    : "주유형이 같은 사람끼리 모았어요."}
              </p>
              <p>지도를 끌면 돌려 볼 수 있어요. 가지를 누르면 그 사람들만 가운데로 모였다가 다시 뻗어 나가고, 이름을 누르면 닮은 친구와 이어져요.</p>
              <p className="muted">재미로 보는 지도예요. 모임은 나누는 선이 아니라 말을 걸어 볼 실마리예요.</p>
            </>
          )}
        </aside>
      </div>
    </>
  );
}
