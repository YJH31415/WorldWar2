import { useEffect, useMemo, useRef, useState } from "react";
import { Application, Container, Graphics, Text } from "pixi.js";
import { addGeographicMap } from "./mapData";
import { BUILDINGS, Building, BuildingType, canAfford, initialEconomy, payBuildingCost, simulateEconomyTick, EconomyState } from "./economy";

type Cell = { id: string; q: number; r: number; x: number; y: number; owner: string | null; };
type MapKey = "world" | "north-america" | "europe" | "asia";
type Era = "modern" | "1940s" | "1980s";
type SaveData = { version: 1; map: MapKey; era: Era; name: string; flag: string; country: string; cells: Cell[]; buildings: Building[]; economy: EconomyState };
const SAVE_KEY = "worldfront-save-v1";
function readSave(): SaveData | null {
  try { const raw = localStorage.getItem(SAVE_KEY); if (!raw) return null; const parsed = JSON.parse(raw) as SaveData; return parsed.version === 1 && Array.isArray(parsed.cells) && Array.isArray(parsed.buildings) ? parsed : null; } catch { return null; }
}

const MAPS: { id: MapKey; label: string }[] = [
  { id: "world", label: "전 세계" },
  { id: "north-america", label: "북아메리카" },
  { id: "europe", label: "유럽" },
  { id: "asia", label: "아시아" },
];
const ERAS: { id: Era; label: string }[] = [
  { id: "modern", label: "현대" }, { id: "1940s", label: "1940년대" }, { id: "1980s", label: "1980년대" },
];
const LAND: [number, number][][] = [
  [[.08,.22],[.13,.12],[.22,.10],[.28,.18],[.25,.28],[.20,.33],[.18,.44],[.13,.40],[.10,.32]],
  [[.22,.45],[.27,.48],[.30,.60],[.28,.76],[.24,.88],[.20,.78],[.19,.62]],
  [[.43,.18],[.49,.12],[.56,.16],[.59,.25],[.55,.31],[.50,.29],[.47,.36],[.43,.29]],
  [[.53,.17],[.65,.12],[.77,.17],[.86,.25],[.91,.34],[.86,.43],[.77,.40],[.70,.48],[.61,.39],[.56,.30]],
  [[.48,.42],[.54,.40],[.59,.49],[.57,.63],[.52,.73],[.48,.64],[.45,.52]],
  [[.73,.53],[.81,.51],[.88,.57],[.86,.69],[.80,.73],[.75,.66]],
  [[.88,.78],[.94,.77],[.96,.84],[.91,.88],[.87,.85]],
  [[.34,.35],[.37,.34],[.39,.38],[.37,.41],[.34,.39]],
];
const pointInPoly = (x: number, y: number, poly: [number, number][]) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};
const inRegion = (x: number, y: number, map: MapKey) => {
  if (map === "north-america") return x < .34 && y < .92;
  if (map === "europe") return x > .36 && x < .63 && y < .52;
  if (map === "asia") return x > .52 && y < .78;
  return true;
};
function buildCells(map: MapKey): Cell[] {
  const cells: Cell[] = [];
  const size = 23, w = 1000, h = 520, dx = size * 1.72, dy = size * 1.5;
  for (let r = 0; r < Math.ceil(h / dy); r++) {
    for (let q = 0; q < Math.ceil(w / dx); q++) {
      const x = (q * dx + (r % 2 ? dx / 2 : 0)) / w;
      const y = (r * dy) / h;
      if (x > .985 || y > .98 || !inRegion(x, y, map)) continue;
      if (LAND.some(poly => pointInPoly(x, y, poly))) cells.push({ id: `${q}:${r}`, q, r, x: x * w, y: y * h, owner: null });
    }
  }
  return cells;
}
const colorFor = (seed: string) => {
  let n = 0; for (const c of seed) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return [0x3d, 0x8b, 0xf7].map((v, i) => Math.min(245, Math.max(70, v + ((n >>> (i * 7)) & 63) - 25))).reduce((a, v) => (a << 8) + v, 0);
};

export default function App() {
  const hostRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<Application | null>(null);
  const layerRef = useRef<Container | null>(null);
  const resizeHandlerRef = useRef<(() => void) | null>(null);
  const firstMapEffect = useRef(true);
  const savedRef = useRef<SaveData | null>(readSave());
  const saved = savedRef.current;
  const [map, setMap] = useState<MapKey>(saved?.map ?? "world");
  const [era, setEra] = useState<Era>(saved?.era ?? "modern");
  const [name, setName] = useState(saved?.name ?? "");
  const [flag, setFlag] = useState(saved?.flag ?? "🏳️");
  const [country, setCountry] = useState(saved?.country ?? "");
  const [cells, setCells] = useState<Cell[]>(saved?.cells ?? buildCells(saved?.map ?? "world"));
  const [buildings, setBuildings] = useState<Building[]>(saved?.buildings ?? []);
  const [economy, setEconomy] = useState<EconomyState>(saved?.economy ?? initialEconomy());
  const [selectedBuilding, setSelectedBuilding] = useState<BuildingType | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [notice, setNotice] = useState("국가 이름을 정하고 지도에서 시작 지점을 선택하세요.");
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [mapStatus, setMapStatus] = useState("실제 국경 데이터 불러오는 중");

  const owned = useMemo(() => cells.filter(c => c.owner === country).length, [cells, country]);
  const byId = useMemo(() => new Map(cells.map(c => [c.id, c])), [cells]);

  useEffect(() => {
    if (!hostRef.current) return;
    const app = new Application();
    let destroyed = false;
    void app.init({ background: "#0b1422", antialias: true, resizeTo: hostRef.current, resolution: Math.min(window.devicePixelRatio || 1, 2), autoDensity: true }).then(() => {
      if (destroyed || !hostRef.current) { app.destroy(true); return; }
      hostRef.current.appendChild(app.canvas);
      app.canvas.style.width = "100%"; app.canvas.style.height = "100%"; app.canvas.style.touchAction = "none";
      appRef.current = app;
      const layer = new Container(); app.stage.addChild(layer); layerRef.current = layer;
      void addGeographicMap(layer, map).then(count => setMapStatus(`실제 국가 경계 ${count}개 로드 완료`)).catch(() => setMapStatus("실제 지도 데이터를 불러오지 못했습니다. 네트워크 연결을 확인하세요."));
      const title = new Text({ text: "WORLDFRONT  /  TERRITORY SIMULATION", style: { fill: "#8aa9bd", fontSize: 13, letterSpacing: 2 } });
      title.position.set(24, 18); layer.addChild(title);
      drawCells(layer, cells, country, selected, (cell) => handleCell(cell));
      const onResize = () => { if (layerRef.current) { layerRef.current.scale.set(Math.min(app.screen.width / 1000, app.screen.height / 520) * zoom); layerRef.current.position.set((app.screen.width - 1000 * layerRef.current.scale.x) / 2 + pan.x, (app.screen.height - 520 * layerRef.current.scale.y) / 2 + pan.y); } };
      resizeHandlerRef.current = onResize;
      window.addEventListener("resize", onResize);
      app.canvas.addEventListener("wheel", onWheel, { passive: false });
      let dragging = false, last = { x: 0, y: 0 };
      app.canvas.addEventListener("pointerdown", (e) => { dragging = true; last = { x: e.clientX, y: e.clientY }; });
      app.canvas.addEventListener("pointerup", () => { dragging = false; });
      app.canvas.addEventListener("pointerupoutside", () => { dragging = false; });
      app.canvas.addEventListener("pointermove", (e) => { if (dragging && e.buttons) setPan(p => ({ x: p.x + e.clientX - last.x, y: p.y + e.clientY - last.y })); last = { x: e.clientX, y: e.clientY }; });
      function onWheel(e: WheelEvent) { e.preventDefault(); setZoom(z => Math.max(.65, Math.min(2.4, z * (e.deltaY < 0 ? 1.08 : .92)))); }
      onResize();
    });
    return () => { destroyed = true; if (resizeHandlerRef.current) window.removeEventListener("resize", resizeHandlerRef.current); resizeHandlerRef.current = null; appRef.current?.destroy(true); appRef.current = null; layerRef.current = null; };
  // The renderer is initialized once; game state is redrawn in the effect below.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!country) return;
    const timer = window.setInterval(() => {
      setEconomy(current => simulateEconomyTick(current, buildings, owned));
    }, 5000);
    return () => window.clearInterval(timer);
  }, [country, buildings, owned]);

  useEffect(() => {
    if (!country) { localStorage.removeItem(SAVE_KEY); return; }
    const save: SaveData = { version: 1, map, era, name, flag, country, cells, buildings, economy };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { setNotice("저장 공간이 부족해 자동 저장에 실패했습니다."); }
  }, [map, era, name, flag, country, cells, buildings, economy]);

  useEffect(() => {
    const layer = layerRef.current; if (!layer) return;
    const old = layer.children.slice(1); old.forEach(c => layer.removeChild(c).destroy({ children: true }));
    drawCells(layer, cells, country, selected, handleCell);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cells, country, selected, selectedBuilding, buildings, economy]);

  useEffect(() => {
    if (firstMapEffect.current) { firstMapEffect.current = false; }
    else {
      setCells(buildCells(map)); setCountry(""); setSelected(null); setBuildings([]); setEconomy(initialEconomy()); setSelectedBuilding(null); setNotice("새 지도가 준비되었습니다. 국가를 생성하세요.");
    }
    const layer = layerRef.current;
    if (layer) {
      const oldMap = layer.children[0];
      if (oldMap) { layer.removeChild(oldMap); oldMap.destroy({ children: true }); }
      setMapStatus("실제 국경 데이터 불러오는 중");
      void addGeographicMap(layer, map).then(count => setMapStatus(`실제 국가 경계 ${count}개 로드 완료`)).catch(() => setMapStatus("실제 지도 데이터를 불러오지 못했습니다. 네트워크 연결을 확인하세요."));
    }
  }, [map]);

  function handleCell(cell: Cell) {
    if (!country) {
      setSelected(cell.id);
      setNotice("국가 이름을 입력하고 ‘이 위치에서 국가 창설’을 누르세요.");
      return;
    }
    const current = cells.find(c => c.id === cell.id);
    if (current?.owner === country && selectedBuilding) {
      if (buildings.some(building => building.cellId === cell.id)) { setNotice("이 영토에는 이미 시설이 있습니다."); return; }
      if (!canAfford(economy, selectedBuilding)) { setNotice("자원이 부족해 건설할 수 없습니다."); return; }
      setEconomy(value => payBuildingCost(value, selectedBuilding));
      setBuildings(value => [...value, { type: selectedBuilding, cellId: cell.id, level: 1 }]);
      setNotice(`${BUILDINGS[selectedBuilding].name} 건설 완료!`);
      setSelectedBuilding(null);
      return;
    }
    if (current?.owner) { setNotice("내 영토를 선택하거나 인접한 빈 영토를 확장하세요."); return; }
    setCells(prev => {
      const neighbors = [[1,0],[-1,0],[0,1],[0,-1],[1,-1],[-1,1]];
      const adjacent = neighbors.some(([dq,dr]) => prev.some(p => p.q === cell.q + dq && p.r === cell.r + dr && p.owner === country));
      if (!adjacent) { setNotice("인접한 빈 영토만 확장할 수 있습니다."); return prev; }
      setNotice("영토를 확장했습니다.");
      return prev.map(c => c.id === cell.id ? { ...c, owner: country } : c);
    });
  }
  function createCountry() {
    const trimmed = name.trim();
    if (trimmed.length < 2) { setNotice("국가 이름은 두 글자 이상 입력하세요."); return; }
    if (!selected) { setNotice("지도에서 시작 지점을 먼저 선택하세요."); return; }
    const target = byId.get(selected);
    if (!target || target.owner) { setNotice("선택한 위치는 시작할 수 없습니다."); return; }
    setCountry(trimmed);
    setEconomy(initialEconomy()); setBuildings([]);
    setCells(prev => prev.map(c => c.id === selected ? { ...c, owner: trimmed } : c));
    setNotice(`${trimmed} 국가가 창설되었습니다. 인접한 빈 땅을 클릭해 확장하세요.`);
  }
  function reset() { setCountry(""); setName(""); setSelected(null); setCells(buildCells(map)); setBuildings([]); setEconomy(initialEconomy()); setSelectedBuilding(null); localStorage.removeItem(SAVE_KEY); setNotice("초기화되었습니다. 새 국가를 창설하세요."); }

  return <main className="shell">
    <header className="topbar">
      <div className="brand"><span className="brand-mark">W</span><div><strong>WORLDFRONT</strong><small>ALPHA 0.2 · GEOGRAPHIC MAP</small></div></div>
      <div className="top-stats"><span><i className="dot green" /> LOCAL SANDBOX</span><span>시대 <b>{ERAS.find(e=>e.id===era)?.label}</b></span><span>영토 <b>{owned}</b></span></div>
    </header>
    <section className="workspace">
      <aside className="panel setup">
        <div className="eyebrow">01 / WORLD SETUP</div><h1>새로운 세계</h1><p className="muted">시대와 지도를 선택하고, 원하는 위치에서 국가를 시작하세요.</p>
        <label>시대</label><div className="choice-grid">{ERAS.map(e=><button key={e.id} className={era===e.id?"choice active":"choice"} onClick={()=>setEra(e.id)}>{e.label}</button>)}</div>
        <label>지도</label><div className="choice-grid map-grid">{MAPS.map(m=><button key={m.id} className={map===m.id?"choice active":"choice"} onClick={()=>setMap(m.id)}>{m.label}</button>)}</div>
        <div className="divider" />
        <div className="eyebrow">02 / FOUND A NATION</div><h2>국가 창설</h2>
        <label htmlFor="nation">국가 이름</label><input id="nation" value={name} onChange={e=>setName(e.target.value)} placeholder="예: New Korea" maxLength={28} />
        <label>국기 이모지</label><div className="flag-row">{["🏳️","🇰🇷","🇺🇸","🇯🇵","🇫🇷","🇧🇷","⭐","🦅"].map(f=><button key={f} className={flag===f?"flag active":"flag"} onClick={()=>setFlag(f)}>{f}</button>)}</div>
        <button className="primary" onClick={createCountry} disabled={!!country}>이 위치에서 국가 창설</button>
        {country && <button className="secondary" onClick={reset}>새 게임 / 초기화</button>}
        <div className="hint">{notice}</div>
      </aside>
      <section className="map-panel">
        <div className="map-toolbar"><div><span className="live-dot" /> LIVE MAP <span className="map-name">{MAPS.find(m=>m.id===map)?.label}</span></div><div className="zoom-controls"><button onClick={()=>setZoom(z=>Math.max(.65,z-.12))}>−</button><span>{Math.round(zoom*100)}%</span><button onClick={()=>setZoom(z=>Math.min(2.4,z+.12))}>＋</button><button onClick={()=>{setZoom(1);setPan({x:0,y:0});}}>초기화</button></div></div>
        <div className="map-canvas" ref={hostRef} />
        <div className="map-legend"><span>{mapStatus}</span><span><i className="legend-dot neutral" /> 미점령</span><span><i className="legend-dot owned" /> 내 영토</span><span>클릭: 선택·확장 / 드래그: 이동 / 휠: 확대</span></div>
      </section>
      <aside className="panel info">
        <div className="eyebrow">03 / NATION STATUS</div><h2>국가 현황</h2>
        {country ? <><div className="nation-card"><span className="big-flag">{flag}</span><div><strong>{country}</strong><small>신생 국가 · {ERAS.find(e=>e.id===era)?.label}</small></div></div>
          <div className="metric"><span>영토 타일</span><b>{owned}</b></div><div className="economy-grid">
            {([["돈", economy.money, "₩"], ["식량", economy.food, "🍞"], ["철강", economy.steel, "▰"], ["석유", economy.oil, "🛢️"], ["전력", economy.power, "⚡"]] as [string, number, string][]).map(([label, value, unit]) => <div className="resource-card" key={label}><span>{label}</span><b>{Math.floor(value).toLocaleString()} <small>{unit}</small></b></div>)}
          </div>
          <div className="metric"><span>인구</span><b>{Math.floor(economy.population).toLocaleString()}</b></div><div className="metric"><span>행복도</span><b>{Math.floor(economy.happiness)}%</b></div><div className="metric"><span>영토 타일</span><b>{owned}</b></div><div className="metric"><span>건설 시설</span><b>{buildings.length}</b></div>
          <div className="build-section"><strong>시설 건설</strong><p>시설을 선택한 뒤 내 빈 영토를 클릭하세요.</p><div className="building-grid">{(Object.keys(BUILDINGS) as BuildingType[]).map(type => <button key={type} className={selectedBuilding===type?"building-choice active":"building-choice"} onClick={()=>setSelectedBuilding(selectedBuilding===type?null:type)} disabled={!canAfford(economy,type)}><span>{BUILDINGS[type].icon}</span><b>{BUILDINGS[type].name}</b><small>{BUILDINGS[type].cost.money?.toLocaleString() ?? 0}₩</small></button>)}</div>{selectedBuilding && <div className="build-hint">{BUILDINGS[selectedBuilding].description} · 클릭하여 건설 위치 선택</div>}</div>
          <div className="metric"><span>경제 틱</span><b>{economy.tick}</b></div>
          <div className="callout">게임은 이 브라우저에 자동 저장됩니다. 온라인 동기화는 아직 지원하지 않습니다. 경제는 5초마다 갱신됩니다.</div>
        </> : <div className="empty-state"><span>◎</span><strong>국가가 없습니다</strong><p>왼쪽에서 이름을 입력한 뒤 지도 위의 육지를 선택하고 국가를 창설하세요.</p></div>}
        <div className="divider" /><div className="eyebrow">ALPHA ROADMAP</div><ul className="roadmap"><li className="done">지도·국가 창설</li><li className="done">기본 영토 확장</li><li className="done">경제·자원·시설</li><li>AI 국가와 전쟁</li><li>실시간 멀티플레이</li></ul>
      </aside>
    </section>
    <footer>WORLDFRONT · 독립 개발 프로젝트 · Alpha 0.3 · 경제 시뮬레이션 · 지도 데이터: 외부 GeoJSON</footer>
  </main>;
}

function drawCells(layer: Container, cells: Cell[], country: string, selected: string | null, onPick: (cell: Cell) => void) {
  const group = new Container(); layer.addChild(group);
  const radius = 10.5;
  for (const cell of cells) {
    const g = new Graphics();
    const fill = cell.owner ? colorFor(cell.owner) : 0x263e50;
    g.circle(cell.x, cell.y, radius).fill({ color: fill, alpha: cell.owner ? .95 : .48 }).stroke({ color: cell.id === selected ? 0xffd166 : 0x7893a5, width: cell.id === selected ? 3 : .65, alpha: cell.id === selected ? 1 : .45 });
    g.eventMode = "static"; g.cursor = "pointer"; g.hitArea = { contains: (x: number, y: number) => Math.hypot(x-cell.x,y-cell.y) < radius+3 };
    g.on("pointertap", () => onPick(cell));
    group.addChild(g);
  }
  const own = cells.filter(c => c.owner === country);
  if (own.length) {
    const center = own[Math.floor(own.length/2)];
    const label = new Text({ text: country, style: { fill: "#ffffff", fontSize: 15, fontWeight: "bold", stroke: { color: 0x101a2b, width: 4 } } });
    label.anchor.set(.5); label.position.set(center.x, center.y - 22); group.addChild(label);
  }
}