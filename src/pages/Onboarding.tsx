import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Icon, type IconName } from "../components/icons";
import { Button } from "../components/ui";
import { AREAS, PROJECTS, type Area } from "../data/mock";
import { useApp } from "../state/AppState";

type Method = "gps" | "ward" | "pin" | "area";

const PIN_MAP: Record<string, string> = {
  "560001": "CBD (MG Road)", "560003": "Malleshwaram", "560008": "Indiranagar",
  "560010": "Rajajinagar", "560022": "Yeshwanthpur", "560024": "Hebbal",
  "560034": "Koramangala", "560037": "Marathahalli", "560038": "Indiranagar",
  "560040": "Vijayanagar", "560043": "Banaswadi", "560050": "Basavanagudi",
  "560058": "Peenya", "560064": "Yelahanka", "560066": "Whitefield",
  "560068": "Bommanahalli", "560070": "Jayanagar", "560071": "Domlur",
  "560072": "Nagarbhavi", "560076": "BTM Layout", "560078": "JP Nagar",
  "560085": "Banashankari", "560098": "RR Nagar", "560100": "Electronic City",
  "560102": "HSR Layout", "560103": "Bellandur",
};

const METHODS: { id: Method; icon: IconName; title: string; sub: string }[] = [
  { id: "gps", icon: "gps", title: "Use GPS", sub: "Detect automatically" },
  { id: "ward", icon: "hash", title: "Ward number", sub: "e.g. Ward 112" },
  { id: "pin", icon: "mapPin", title: "PIN code", sub: "e.g. 560066" },
  { id: "area", icon: "grid", title: "Area name", sub: "e.g. Indiranagar" },
];

export default function Onboarding() {
  const { setLocation, location } = useApp();
  const navigate = useNavigate();
  const [method, setMethod] = useState<Method>("gps");
  const [detecting, setDetecting] = useState(false);
  const [ward, setWard] = useState("");
  const [pin, setPin] = useState("");
  const [areaQuery, setAreaQuery] = useState("");
  const [picked, setPicked] = useState<Area | null>(location);
  const [error, setError] = useState<string | null>(null);

  const filteredAreas = useMemo(() => {
    const q = areaQuery.trim().toLowerCase();
    return q ? AREAS.filter((a) => a.name.toLowerCase().includes(q)) : AREAS;
  }, [areaQuery]);

  const projectsNear = picked
    ? PROJECTS.filter((p) => p.zone === picked.zone).length
    : 0;

  const detectGps = () => {
    setDetecting(true);
    setError(null);
    // Demo GPS: resolves to a central Bengaluru neighbourhood after a beat
    setTimeout(() => {
      const guess = AREAS.find((a) => a.name === "Indiranagar")!;
      setPicked(guess);
      setDetecting(false);
    }, 1400);
  };

  const findWard = () => {
    const n = parseInt(ward, 10);
    const hit = AREAS.find((a) => a.ward === n);
    if (hit) { setPicked(hit); setError(null); }
    else setError(`No mapped area for ward ${ward}. Try 4, 21, 84, 112, 148, 174…`);
  };

  const findPin = () => {
    const name = PIN_MAP[pin.trim()];
    const hit = AREAS.find((a) => a.name === name);
    if (hit) { setPicked(hit); setError(null); }
    else setError("PIN not recognised in the demo dataset. Try 560066, 560034, 560008…");
  };

  const confirm = () => {
    if (!picked) return;
    setLocation(picked);
    navigate("/feed");
  };

  return (
    <div className="hero-mesh min-h-[calc(100vh-4rem)]">
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="text-center animate-fade-up">
          <p className="label-caps">Step 1 of 1 · Personalise</p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-ink-900 dark:text-white sm:text-4xl">
            Where should we look for your money?
          </h1>
          <p className="mx-auto mt-3 max-w-md text-[15px] text-ink-500 dark:text-ink-400">
            JanKharch personalises your feed to the projects funded around you.
            Your location never leaves this device.
          </p>
        </div>

        {/* Method selector */}
        <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4 animate-fade-up" style={{ animationDelay: "120ms" }}>
          {METHODS.map((m) => (
            <button
              key={m.id}
              onClick={() => { setMethod(m.id); setError(null); }}
              aria-pressed={method === m.id}
              className={`card flex flex-col items-center gap-2 p-4 text-center transition-all duration-200 ${
                method === m.id
                  ? "!border-royal-500 ring-2 ring-royal-500/30 shadow-lift"
                  : "card-hover"
              }`}
            >
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                method === m.id ? "bg-royal-600 text-white" : "bg-ink-100 text-ink-500 dark:bg-ink-800 dark:text-ink-400"
              }`}>
                <Icon name={m.icon} size={18} />
              </span>
              <span className="text-[13.5px] font-bold text-ink-900 dark:text-white">{m.title}</span>
              <span className="text-[11.5px] text-ink-400 dark:text-ink-500">{m.sub}</span>
            </button>
          ))}
        </div>

        {/* Method body */}
        <div className="card mt-5 p-6 animate-fade-up" style={{ animationDelay: "200ms" }}>
          {method === "gps" && (
            <div className="flex flex-col items-center py-6 text-center">
              {detecting ? (
                <>
                  <span className="relative flex h-16 w-16 items-center justify-center">
                    <span className="absolute h-full w-full animate-ping rounded-full bg-royal-500/30" />
                    <span className="absolute h-10 w-10 animate-ping rounded-full bg-royal-500/40" style={{ animationDelay: "0.3s" }} />
                    <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-royal-600 text-white">
                      <Icon name="gps" size={22} />
                    </span>
                  </span>
                  <p className="mt-5 text-[15px] font-semibold text-ink-800 dark:text-ink-100">Triangulating your position…</p>
                  <p className="mt-1 text-[13px] text-ink-400">Matching to the nearest BBMP ward</p>
                </>
              ) : (
                <>
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-royal-50 text-royal-600 dark:bg-royal-950/60 dark:text-royal-400">
                    <Icon name="gps" size={24} />
                  </span>
                  <p className="mt-4 max-w-sm text-[14px] text-ink-500 dark:text-ink-400">
                    We'll match your coordinates to your ward. Works best outdoors — this demo resolves to a sample location.
                  </p>
                  <Button className="mt-5" icon="gps" onClick={detectGps}>
                    Detect my location
                  </Button>
                </>
              )}
            </div>
          )}

          {method === "ward" && (
            <div className="py-2">
              <label htmlFor="ward-in" className="label-caps">BBMP ward number</label>
              <div className="mt-2 flex gap-2">
                <input
                  id="ward-in"
                  className="input"
                  inputMode="numeric"
                  placeholder="e.g. 112"
                  value={ward}
                  onChange={(e) => setWard(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && findWard()}
                />
                <Button onClick={findWard}>Find</Button>
              </div>
              <p className="mt-3 text-[12.5px] text-ink-400">
                Bengaluru has 198 wards. Demo wards: 4 (Yelahanka), 84 (Whitefield), 112 (Domlur), 148 (Koramangala), 174 (HSR).
              </p>
            </div>
          )}

          {method === "pin" && (
            <div className="py-2">
              <label htmlFor="pin-in" className="label-caps">PIN code</label>
              <div className="mt-2 flex gap-2">
                <input
                  id="pin-in"
                  className="input"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="e.g. 560066"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && findPin()}
                />
                <Button onClick={findPin}>Find</Button>
              </div>
              <p className="mt-3 text-[12.5px] text-ink-400">
                26 Bengaluru PIN codes mapped in this demo — try 560008, 560034, 560066, 560102.
              </p>
            </div>
          )}

          {method === "area" && (
            <div className="py-1">
              <label htmlFor="area-in" className="label-caps">Search your area</label>
              <input
                id="area-in"
                className="input mt-2"
                placeholder="Start typing… Indiranagar, Whitefield, HSR"
                value={areaQuery}
                onChange={(e) => setAreaQuery(e.target.value)}
              />
              <div className="mt-4 grid max-h-56 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
                {filteredAreas.map((a) => (
                  <button
                    key={a.name}
                    onClick={() => setPicked(a)}
                    className={`rounded-xl border px-3 py-2.5 text-left text-[13px] font-medium transition-all ${
                      picked?.name === a.name
                        ? "border-royal-500 bg-royal-50 text-royal-700 dark:bg-royal-950/60 dark:text-royal-300"
                        : "border-ink-200 text-ink-600 hover:border-royal-300 dark:border-ink-700 dark:text-ink-300"
                    }`}
                  >
                    {a.name}
                    <span className="block text-[11px] font-normal text-ink-400">Ward {a.ward} · {a.zone}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {error && (
            <p className="mt-4 flex items-center gap-2 rounded-xl bg-red-50 px-3.5 py-2.5 text-[13px] font-medium text-red-700 dark:bg-red-950/50 dark:text-red-300">
              <Icon name="alert" size={14} /> {error}
            </p>
          )}
        </div>

        {/* Result */}
        {picked && (
          <div className="card mt-5 animate-scale-in border-civic-200 bg-civic-50/50 p-5 dark:border-civic-900 dark:bg-civic-950/30">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-civic-600 text-white">
                  <Icon name="mapPin" size={20} />
                </span>
                <div>
                  <p className="text-[16px] font-bold text-ink-900 dark:text-white">
                    {picked.name} · Ward {picked.ward}
                  </p>
                  <p className="text-[13px] text-ink-500 dark:text-ink-400">
                    {picked.zone} zone · {projectsNear} projects tracked in this zone
                  </p>
                </div>
              </div>
              <Button variant="green" icon="arrowRight" onClick={confirm}>
                Show my feed
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
