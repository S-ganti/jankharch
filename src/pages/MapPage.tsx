import { Link, useSearchParams } from "react-router-dom";
import { AreaExplorer } from "../components/AreaExplorer";
import { Gate } from "../components/insight";
import { Folio } from "../components/ui";
import { useAreaMap, useAreas, useCity } from "../data/store";

export default function MapPage() {
  const areas = useAreas();
  const city = useCity();
  const map = useAreaMap();
  const [params, setParams] = useSearchParams();
  const all = areas.status !== "ready" ? areas : city.status !== "ready" ? city : map;
  return (
    <div className="mx-auto max-w-page px-5 py-12 sm:px-8">
      <Folio>Map · Bengaluru's 28 assembly constituencies</Folio>
      <h1 className="mt-4 text-[44px] font-normal leading-[1.02] tracking-[-0.025em] sm:text-[64px]">Where it was paid</h1>
      <p className="mt-5 max-w-measure text-[19px] text-ink2">
        Each shape is an assembly constituency, the area that elects one MLA. The thin lines inside are its wards on the 2023 map. Payments from all three ward maps the city has used are added up here, because every ward sits inside one constituency.{" "}
        <Link to="/area" className="link">What are wards and constituencies?</Link>
      </p>
      <div className="rule-double mt-8 pt-6">
        <Gate s={all} rows={8}>
          {areas.status === "ready" && city.status === "ready" && map.status === "ready" && (
            <AreaExplorer
              areas={areas.data}
              city={city.data}
              mapWards={map.data}
              mapClass="h-[480px] sm:h-[680px]"
              initialArea={params.get("a")}
              onArea={(id) => {
                const next = new URLSearchParams(params);
                if (id) next.set("a", id); else next.delete("a");
                setParams(next, { replace: true });
              }}
            />
          )}
        </Gate>
      </div>
      <p className="mt-6 text-[15px] italic text-ink3">
        Works paid through zone and head-office accounts are not filed under any ward, so they are not on the map. Population is the count published with the 2023 ward map, which matches the 2011 Census.
      </p>
    </div>
  );
}
